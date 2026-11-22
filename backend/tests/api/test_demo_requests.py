"""Tests for the public landing-page demo request endpoint and SMTP delivery."""

import smtplib

import pytest
from httpx import AsyncClient

from app.core.config import settings


@pytest.mark.asyncio
async def test_demo_request_returns_502_when_smtp_not_configured(
    async_client: AsyncClient, monkeypatch
):
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    resp = await async_client.post(
        "/api/v1/public/demo-requests",
        json={
            "name_role": "Directeur DAF",
            "organization": "Ministère des Finances",
            "contact": "daf@minfi.cm",
            "target_unit": "DAF",
        },
    )
    assert resp.status_code == 502
    assert resp.json()["error_code"] == "EXTERNAL_SERVICE_ERROR"


@pytest.mark.asyncio
async def test_demo_request_sends_email_via_smtp_ssl_and_sanitizes_headers(
    async_client: AsyncClient, monkeypatch
):
    sent_messages = []

    class FakeSMTPSSL:
        def __init__(self, host, port, timeout=10):
            self.host = host
            self.port = port
            self.logged_in = None

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def login(self, user, password):
            self.logged_in = (user, password)

        def send_message(self, msg):
            sent_messages.append((self.host, self.port, self.logged_in, msg))

    monkeypatch.setattr(settings, "SMTP_HOST", "mail.spacemail.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 465)
    monkeypatch.setattr(settings, "SMTP_USE_SSL", True)
    monkeypatch.setattr(settings, "SMTP_USERNAME", "demo-sender@example.org")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "secret-pass")
    monkeypatch.setattr(settings, "SMTP_FROM_EMAIL", "ged237@trigenys.com")
    monkeypatch.setattr(settings, "DEMO_REQUEST_TO", "ged237@trigenys.com")
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTPSSL)

    resp = await async_client.post(
        "/api/v1/public/demo-requests",
        json={
            "name_role": "SG\r\nBcc: evil@attacker.com",
            "organization": "MINFI\nInjected",
            "contact": "sg@minfi.cm",
            "target_unit": "DAF",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "sent"
    assert len(sent_messages) == 1

    host, port, creds, msg = sent_messages[0]
    assert host == "mail.spacemail.com"
    assert port == 465
    assert creds == ("demo-sender@example.org", "secret-pass")
    assert msg["To"] == "ged237@trigenys.com"
    assert msg["Reply-To"] == "sg@minfi.cm"
    assert "\r" not in msg["Subject"] and "\n" not in msg["Subject"]


@pytest.mark.asyncio
async def test_demo_request_honeypot_silently_skips_smtp(
    async_client: AsyncClient, monkeypatch
):
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    resp = await async_client.post(
        "/api/v1/public/demo-requests",
        json={
            "name_role": "Bot",
            "organization": "Spam Org",
            "contact": "bot@spam.test",
            "website": "https://spam.example",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "sent"


@pytest.mark.asyncio
async def test_demo_request_validates_short_inputs(async_client: AsyncClient):
    resp = await async_client.post(
        "/api/v1/public/demo-requests",
        json={
            "name_role": "A",
            "organization": "B",
            "contact": "12",
        },
    )
    assert resp.status_code == 422
