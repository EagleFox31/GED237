"""GET /documents/tree is deprecated in favour of GET /spaces/tree (#279).

Clients learn it from the RFC 9745 Deprecation header, the successor link and the
OpenAPI schema; the answer itself does not change until the route is removed.
"""

import logging
from email.utils import parsedate_to_datetime

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_the_old_tree_announces_its_removal_date(auth_client: AsyncClient):
    """RFC 8594: the Sunset date is an HTTP-date, later than the deprecation date."""
    old = await auth_client.get("/api/v1/documents/tree")
    successor = await auth_client.get("/api/v1/spaces/tree")
    assert old.headers["Sunset"] == "Wed, 31 Mar 2027 00:00:00 GMT"
    sunset = parsedate_to_datetime(old.headers["Sunset"])
    assert sunset.timestamp() > int(old.headers["Deprecation"].lstrip("@"))
    assert "Sunset" not in successor.headers


@pytest.mark.asyncio
async def test_each_call_to_the_old_tree_is_logged(
    auth_client: AsyncClient, caplog: pytest.LogCaptureFixture
):
    """Ops find the remaining clients in the logs before the Sunset date."""
    caplog.set_level(logging.WARNING, logger="app.api.v1.endpoints.documents")
    await auth_client.get("/api/v1/documents/tree")
    await auth_client.get("/api/v1/documents/tree")
    await auth_client.get("/api/v1/spaces/tree")
    lines = [
        r.getMessage()
        for r in caplog.records
        if r.name == "app.api.v1.endpoints.documents"
        and "Deprecated route GET /documents/tree" in r.getMessage()
    ]
    assert len(lines) == 2
    assert all("/spaces/tree" in ln and "Wed, 31 Mar 2027" in ln for ln in lines)


@pytest.mark.asyncio
async def test_the_old_tree_announces_its_deprecation_and_its_successor(
    auth_client: AsyncClient,
):
    old = await auth_client.get("/api/v1/documents/tree")
    successor = await auth_client.get("/api/v1/spaces/tree")
    assert old.status_code == 200, old.text
    assert old.headers["Deprecation"] == "@1794873600"
    assert old.headers["Link"] == '</api/v1/spaces/tree>; rel="successor-version"'
    assert old.json() == successor.json()
    assert "Deprecation" not in successor.headers


@pytest.mark.asyncio
async def test_the_api_schema_marks_only_the_old_tree_deprecated(
    auth_client: AsyncClient,
):
    paths = (await auth_client.get("/api/openapi.json")).json()["paths"]
    assert paths["/api/v1/documents/tree"]["get"]["deprecated"] is True
    assert "deprecated" not in paths["/api/v1/spaces/tree"]["get"]
