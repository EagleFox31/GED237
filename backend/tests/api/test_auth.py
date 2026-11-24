# backend/tests/api/test_auth.py
import logging

from httpx import AsyncClient
import pytest


@pytest.mark.asyncio
async def test_login_invalid_credentials(async_client: AsyncClient, db_seed):
    """Test that invalid login credentials return 401."""
    response = await async_client.post(
        "/api/v1/auth/login",
        json={
            "institution": "TESTMIN",
            "matricule": "wrong_matricule",
            "password": "wrongpassword",
        },
    )
    # Auth service raises AuthenticationError → endpoint returns 401
    assert response.status_code == 401
    data = response.json()
    assert "detail" in data


@pytest.mark.asyncio
async def test_protected_route_without_token(async_client: AsyncClient):
    """Test accessing a protected route without a JWT token returns 403."""
    response = await async_client.get("/api/v1/users/me")
    # HTTPBearer returns 403 when no credentials are provided
    assert response.status_code == 403


async def _full_login(client: AsyncClient, db_seed) -> dict:
    """Helper: complete the 2FA flow (login → verify-otp) and return token response."""
    # Step 1 — credentials
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={
            "institution": "TESTMIN",
            "matricule": "TEST001",
            "password": "testpassword123",
        },
    )
    assert login_resp.status_code == 200, f"Login step 1 failed: {login_resp.text}"
    step1 = login_resp.json()
    assert "session_token" in step1
    # In development mode the OTP is returned in the response
    assert "otp" in step1, "OTP not returned (check ENVIRONMENT=development)"

    # Step 2 — OTP verification
    otp_resp = await client.post(
        "/api/v1/auth/verify-otp",
        json={"session_token": step1["session_token"], "otp": step1["otp"]},
    )
    assert otp_resp.status_code == 200, f"OTP verify failed: {otp_resp.text}"
    return otp_resp.json()


@pytest.mark.asyncio
async def test_login_success_and_me(async_client: AsyncClient, db_seed):
    """Full 2FA login returns expected tokens and grants access to /users/me."""
    tokens = await _full_login(async_client, db_seed)

    assert "access_token" in tokens
    assert "refresh_token" in tokens
    assert tokens["token_type"] == "bearer"
    assert "user" in tokens
    assert tokens["user"]["matricule"] == "TEST001"

    # Verify protected route works with the newly acquired token
    me_response = await async_client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["matricule"] == "TEST001"


@pytest.mark.asyncio
async def test_refresh_token(async_client: AsyncClient, db_seed):
    """Test refreshing an access token returns a new valid pair."""
    tokens = await _full_login(async_client, db_seed)
    refresh_token = tokens["refresh_token"]

    refresh_response = await async_client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_token},
    )

    assert refresh_response.status_code == 200
    data = refresh_response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_login_without_demo_hints_keeps_the_code_out_of_the_response(
    async_client: AsyncClient, db_seed, monkeypatch, caplog
):
    """LOGIN_DEMO_HINTS=false: the code is in the API log, not in the response."""
    import logging

    from app.core.config import settings

    monkeypatch.setattr(settings, "LOGIN_DEMO_HINTS", False)
    with caplog.at_level(logging.WARNING, logger="app.services.auth_service"):
        response = await async_client.post(
            "/api/v1/auth/login",
            json={
                "institution": "TESTMIN",
                "matricule": "TEST001",
                "password": "testpassword123",
            },
        )

    assert response.status_code == 200, response.text
    step1 = response.json()
    # LoginResponse always serializes the field: null here.
    assert step1.get("otp") is None
    logged = [r.getMessage() for r in caplog.records if "Code OTP" in r.getMessage()]
    assert len(logged) == 1 and "TEST001" in logged[0]
    code = logged[0].split(" : ")[1].split(" ")[0]
    otp_resp = await async_client.post(
        "/api/v1/auth/verify-otp",
        json={"session_token": step1["session_token"], "otp": code},
    )
    assert otp_resp.status_code == 200, otp_resp.text


@pytest.mark.asyncio
async def test_refresh_token_is_refused_on_protected_routes(
    async_client: AsyncClient, db_seed
):
    """Only an access token opens an HTTP route; the refresh token keeps its own use."""
    tokens = await _full_login(async_client, db_seed)

    refused = await async_client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {tokens['refresh_token']}"},
    )
    assert refused.status_code == 401

    refreshed = await async_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert refreshed.status_code == 200

    for access in (tokens["access_token"], refreshed.json()["access_token"]):
        me = await async_client.get(
            "/api/v1/users/me", headers={"Authorization": f"Bearer {access}"}
        )
        assert me.status_code == 200
        assert me.json()["matricule"] == "TEST001"


@pytest.mark.asyncio
async def test_websocket_auth_refuses_refresh_and_revoked_tokens(
    async_client: AsyncClient, db_seed
):
    """The WebSocket follows the HTTP rules: no refresh token, no token revoked by a logout."""
    from app.core.dependencies import get_current_user_ws

    tokens = await _full_login(async_client, db_seed)
    assert await get_current_user_ws(tokens["refresh_token"]) is None

    logout = await async_client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert logout.status_code == 200
    assert await get_current_user_ws(tokens["access_token"]) is None


@pytest.fixture
def ws_sessions(test_engine, monkeypatch):
    """get_current_user_ws opens its own session: bind it to this test's NullPool engine.

    The global pooled engine would hand back a connection from an earlier test's event loop.
    """
    from sqlalchemy.ext.asyncio import async_sessionmaker

    import app.core.dependencies as deps

    monkeypatch.setattr(
        deps,
        "AsyncSessionLocal",
        async_sessionmaker(test_engine, expire_on_commit=False),
    )


async def _ws_handshake(
    subprotocols: list[str], query: str = "", origin: str | None = None
) -> dict:
    """Drive one WebSocket handshake through the real ASGI app, in the test's event loop.

    Returns the first message the app sends: websocket.accept or websocket.close.
    """
    from app.main import app

    scope = {
        "type": "websocket",
        "asgi": {"version": "3.0"},
        "scheme": "ws",
        "path": "/api/v1/notifications/ws",
        "raw_path": b"/api/v1/notifications/ws",
        "query_string": query.encode(),
        "root_path": "",
        "headers": [(b"host", b"test")]
        + (
            [(b"sec-websocket-protocol", ", ".join(subprotocols).encode())]
            if subprotocols
            else []
        )
        + ([(b"origin", origin.encode())] if origin is not None else []),
        "subprotocols": subprotocols,
        "client": ("127.0.0.1", 1),
        "server": ("test", 80),
    }
    incoming = [
        {"type": "websocket.connect"},
        {"type": "websocket.disconnect", "code": 1000},
    ]
    sent: list[dict] = []

    async def receive():
        return incoming.pop(0)

    async def send(message):
        sent.append(message)

    await app(scope, receive, send)
    return sent[0]


@pytest.mark.asyncio
async def test_websocket_accepts_the_bearer_subprotocol_and_echoes_only_its_name(
    async_client: AsyncClient, db_seed, ws_sessions
):
    tokens = await _full_login(async_client, db_seed)
    first = await _ws_handshake(["ged.bearer", tokens["access_token"]])
    assert first["type"] == "websocket.accept"
    assert first["subprotocol"] == "ged.bearer"
    assert tokens["access_token"] not in repr(first)


@pytest.mark.asyncio
async def test_websocket_refuses_missing_subprotocol_and_token_in_url(
    async_client: AsyncClient, db_seed, ws_sessions
):
    tokens = await _full_login(async_client, db_seed)
    access = tokens["access_token"]
    for subprotocols, query in (
        ([], ""),
        ([], f"token={access}"),
        (["ged.bearer", access], f"token={access}"),
        ([access], ""),
        (["other", access], ""),
        (["ged.bearer", access, "extra"], ""),
        # An empty or blank token is refused before any lookup.
        (["ged.bearer", ""], ""),
        (["ged.bearer", " "], ""),
    ):
        first = await _ws_handshake(subprotocols, query)
        assert (first["type"], first.get("code")) == ("websocket.close", 1008), (
            subprotocols[:1],
            bool(query),
        )


@pytest.mark.asyncio
async def test_websocket_checks_origin_against_allowed_origins(
    async_client: AsyncClient, db_seed, ws_sessions
):
    """Allowed Origin accepted; foreign Origin refused; absent Origin (non-browser) accepted."""
    from app.core.config import settings

    tokens = await _full_login(async_client, db_seed)
    offer = ["ged.bearer", tokens["access_token"]]
    allowed = settings.ALLOWED_ORIGINS[0]

    for origin in (allowed, allowed.upper() + "/", None):
        first = await _ws_handshake(offer, origin=origin)
        assert first["type"] == "websocket.accept", origin

    for origin in ("https://evil.example", "null", allowed + ".evil.example"):
        first = await _ws_handshake(offer, origin=origin)
        assert first["type"] == "websocket.close" and first["code"] == 1008, origin


@pytest.mark.asyncio
async def test_a_refused_origin_is_logged_for_the_operator_without_the_token(
    async_client: AsyncClient, db_seed, ws_sessions, caplog
):
    tokens = await _full_login(async_client, db_seed)
    offer = ["ged.bearer", tokens["access_token"]]
    with caplog.at_level(logging.WARNING, logger="app.api.v1.endpoints.notifications"):
        first = await _ws_handshake(offer, origin="http://192.168.1.20:8080")

    assert first["type"] == "websocket.close" and first["code"] == 1008
    logged = " ".join(r.getMessage() for r in caplog.records)
    assert "'http://192.168.1.20:8080' is not in ALLOWED_ORIGINS" in logged
    assert tokens["access_token"] not in logged


@pytest.mark.asyncio
async def test_websocket_refuses_refresh_and_revoked_tokens_in_subprotocol(
    async_client: AsyncClient, db_seed, ws_sessions
):
    tokens = await _full_login(async_client, db_seed)
    refused = await _ws_handshake(["ged.bearer", tokens["refresh_token"]])
    assert refused["type"] == "websocket.close" and refused["code"] == 1008

    logout = await async_client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert logout.status_code == 200
    revoked = await _ws_handshake(["ged.bearer", tokens["access_token"]])
    assert revoked["type"] == "websocket.close" and revoked["code"] == 1008


def _bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_logout_revokes_the_whole_login_session(
    async_client: AsyncClient, db_seed
):
    """After logout, neither the refresh token nor an access token it issued still works."""
    tokens = await _full_login(async_client, db_seed)
    refreshed = await async_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert refreshed.status_code == 200
    sibling = refreshed.json()["access_token"]
    assert (
        await async_client.get("/api/v1/users/me", headers=_bearer(sibling))
    ).status_code == 200

    logout = await async_client.post(
        "/api/v1/auth/logout", headers=_bearer(tokens["access_token"])
    )
    assert logout.status_code == 200

    for refresh in (tokens["refresh_token"], refreshed.json()["refresh_token"]):
        again = await async_client.post(
            "/api/v1/auth/refresh", json={"refresh_token": refresh}
        )
        assert again.status_code == 401
    assert (
        await async_client.get("/api/v1/users/me", headers=_bearer(sibling))
    ).status_code == 401


@pytest.mark.asyncio
async def test_logout_leaves_other_sessions_open(async_client: AsyncClient, db_seed):
    first = await _full_login(async_client, db_seed)
    second = await _full_login(async_client, db_seed)
    await async_client.post(
        "/api/v1/auth/logout", headers=_bearer(first["access_token"])
    )

    assert (
        await async_client.get(
            "/api/v1/users/me", headers=_bearer(second["access_token"])
        )
    ).status_code == 200
    refreshed = await async_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": second["refresh_token"]}
    )
    assert refreshed.status_code == 200


@pytest.mark.asyncio
async def test_token_issued_before_sessions_gets_one_at_refresh(
    async_client: AsyncClient, db_seed
):
    """Retroactive: a refresh token without ``sid`` still works, and is revocable afterwards."""
    from app.core.security import create_refresh_token, decode_token

    legacy = create_refresh_token(
        {
            "sub": str(db_seed["user_id"]),
            "tenant_id": str(db_seed["tenant_id"]),
            "role": "collaborator",
            "matricule": "TEST001",
        }
    )
    refreshed = await async_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": legacy}
    )
    assert refreshed.status_code == 200
    body = refreshed.json()
    assert decode_token(body["access_token"])["sid"]
    assert (
        decode_token(body["refresh_token"])["sid"]
        == decode_token(body["access_token"])["sid"]
    )

    await async_client.post(
        "/api/v1/auth/logout", headers=_bearer(body["access_token"])
    )
    again = await async_client.post(
        "/api/v1/auth/refresh", json={"refresh_token": body["refresh_token"]}
    )
    assert again.status_code == 401


@pytest.mark.asyncio
async def test_tenant_dependency_applies_the_same_checks(
    async_client: AsyncClient, db_seed
):
    """get_current_tenant_id refuses refresh and revoked tokens like get_current_user_id."""
    from fastapi import HTTPException
    from fastapi.security import HTTPAuthorizationCredentials

    from app.core.dependencies import get_current_tenant_id

    def creds(token: str) -> HTTPAuthorizationCredentials:
        return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    tokens = await _full_login(async_client, db_seed)
    assert await get_current_tenant_id(creds(tokens["access_token"])) == str(
        db_seed["tenant_id"]
    )

    for token in (tokens["refresh_token"], "not-a-token"):
        with pytest.raises(HTTPException) as refused:
            await get_current_tenant_id(creds(token))
        assert refused.value.status_code == 401

    await async_client.post(
        "/api/v1/auth/logout", headers=_bearer(tokens["access_token"])
    )
    with pytest.raises(HTTPException) as revoked:
        await get_current_tenant_id(creds(tokens["access_token"]))
    assert revoked.value.status_code == 401
