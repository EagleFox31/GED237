"""SMTP delivery helper for public landing-page demo requests."""

import asyncio
import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings
from app.core.errors.domain import ExternalServiceError

logger = logging.getLogger(__name__)


def _sanitize_header(value: str) -> str:
    """Strip CR/LF characters to prevent SMTP header injection."""
    return " ".join(value.replace("\r", " ").replace("\n", " ").split())


def _deliver_smtp(msg: EmailMessage) -> None:
    """Blocking SMTP send executed in a worker thread."""
    if settings.SMTP_USE_SSL:
        with smtplib.SMTP_SSL(
            settings.SMTP_HOST, settings.SMTP_PORT, timeout=10
        ) as client:
            if settings.SMTP_USERNAME:
                client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            client.send_message(msg)
        return

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as client:
        if settings.SMTP_USE_TLS:
            client.starttls()
        if settings.SMTP_USERNAME:
            client.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        client.send_message(msg)


async def send_demo_request_email(
    *,
    name_role: str,
    organization: str,
    contact: str,
    target_unit: str | None = None,
) -> None:
    """Send a ministry demonstration request to the configured inbox."""
    if not settings.SMTP_HOST.strip():
        raise ExternalServiceError(
            "L'envoi automatique par email n'est pas configuré sur ce serveur."
        )

    safe_org = _sanitize_header(organization)
    safe_name = _sanitize_header(name_role)
    safe_contact = _sanitize_header(contact)
    safe_unit = _sanitize_header(target_unit) if target_unit else "Non précisée"

    msg = EmailMessage()
    msg["Subject"] = f"[E-Dossier] Demande de présentation — {safe_org}"
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = settings.DEMO_REQUEST_TO
    if "@" in safe_contact and " " not in safe_contact:
        msg["Reply-To"] = safe_contact

    msg.set_content(
        "Nouvelle demande de présentation reçue depuis la page d'accueil E-Dossier :\n\n"
        f"- Nom et fonction : {safe_name}\n"
        f"- Ministère / Organisme : {safe_org}\n"
        f"- Contact : {safe_contact}\n"
        f"- Direction envisagée : {safe_unit}\n"
    )

    try:
        await asyncio.to_thread(_deliver_smtp, msg)
    except Exception as exc:
        logger.warning("SMTP delivery failed for demo request (%s): %s", safe_org, exc)
        raise ExternalServiceError(
            "L'envoi automatique a échoué. Utilisez le bouton pour copier ou ouvrir votre messagerie."
        ) from exc
