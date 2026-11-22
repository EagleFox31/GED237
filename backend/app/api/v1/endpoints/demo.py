"""Public endpoints (no authentication required), strictly rate-limited."""

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.rate_limit import limiter
from app.services.email_service import send_demo_request_email

router = APIRouter()


class DemoRequestIn(BaseModel):
    name_role: str = Field(..., min_length=2, max_length=120)
    organization: str = Field(..., min_length=2, max_length=120)
    contact: str = Field(..., min_length=4, max_length=160)
    target_unit: str | None = Field(default=None, max_length=120)
    website: str | None = Field(default=None, max_length=120)


class DemoRequestOut(BaseModel):
    status: str
    message: str


@router.post("/demo-requests", response_model=DemoRequestOut)
@limiter.limit(lambda: settings.DEMO_REQUEST_RATE_LIMIT)
async def submit_demo_request(request: Request, payload: DemoRequestIn):
    """Receive a ministry demonstration request and forward it to the team inbox."""
    if payload.website and payload.website.strip():
        return DemoRequestOut(
            status="sent",
            message="Votre demande a bien été transmise à notre équipe.",
        )

    await send_demo_request_email(
        name_role=payload.name_role.strip(),
        organization=payload.organization.strip(),
        contact=payload.contact.strip(),
        target_unit=payload.target_unit.strip() if payload.target_unit else None,
    )
    return DemoRequestOut(
        status="sent",
        message="Votre demande a bien été envoyée à ged237@trigenys.com. Notre équipe vous recontactera rapidement.",
    )
