"""Public endpoints (no authentication required), strictly rate-limited."""

import re

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field, field_validator

from app.core.config import settings
from app.core.rate_limit import limiter
from app.services.email_service import send_demo_request_email

router = APIRouter()

# Plausibility checks only (not deliverability): one "@" with a dotted domain,
# or a phone number made of 8 to 15 digits with usual separators.
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_CHARS_RE = re.compile(r"^\+?[0-9 ().\-]+$")
_PHONE_MIN_DIGITS = 8
_PHONE_MAX_DIGITS = 15


def _is_plausible_contact(value: str) -> bool:
    if _EMAIL_RE.match(value):
        return True
    if _PHONE_CHARS_RE.match(value):
        digits = sum(ch.isdigit() for ch in value)
        return _PHONE_MIN_DIGITS <= digits <= _PHONE_MAX_DIGITS
    return False


class DemoRequestIn(BaseModel):
    name_role: str = Field(..., min_length=2, max_length=120)
    organization: str = Field(..., min_length=2, max_length=120)
    contact: str = Field(..., min_length=4, max_length=160)
    target_unit: str | None = Field(default=None, max_length=120)
    website: str | None = Field(default=None, max_length=120)

    @field_validator("contact")
    @classmethod
    def _contact_is_email_or_phone(cls, value: str) -> str:
        cleaned = value.strip()
        if not _is_plausible_contact(cleaned):
            raise ValueError("Indiquez une adresse email ou un numéro de téléphone.")
        return cleaned


class DemoRequestOut(BaseModel):
    status: str
    message: str


@router.post("/demo-requests", response_model=DemoRequestOut)
@limiter.limit(lambda: settings.DEMO_REQUEST_RATE_LIMIT)
async def submit_demo_request(request: Request, payload: DemoRequestIn):
    """Receive a demonstration request and forward it to DEMO_REQUEST_TO."""
    if payload.website and payload.website.strip():
        return DemoRequestOut(
            status="sent",
            message="Votre demande a bien été transmise à notre équipe.",
        )

    await send_demo_request_email(
        name_role=payload.name_role.strip(),
        organization=payload.organization.strip(),
        contact=payload.contact,
        target_unit=payload.target_unit.strip() if payload.target_unit else None,
    )
    return DemoRequestOut(
        status="sent",
        message=(
            f"Votre demande a bien été envoyée à {settings.DEMO_REQUEST_TO}. "
            "Notre équipe vous recontactera rapidement."
        ),
    )
