"""Email sending via Resend.

Set RESEND_API_KEY, RESEND_FROM and EMAIL_ENABLED=true in .env to activate.
When disabled, send_* helpers log the payload and return False without raising.
"""

import asyncio
import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import settings
from app.core.errors.domain import ExternalServiceError

logger = logging.getLogger(__name__)

try:
    import resend  # type: ignore

    _RESEND_AVAILABLE = True
except ImportError:
    _RESEND_AVAILABLE = False
    resend = None  # type: ignore


def _is_active() -> bool:
    return bool(
        settings.EMAIL_ENABLED and settings.RESEND_API_KEY and _RESEND_AVAILABLE
    )


def send_email(to: str, subject: str, html: str) -> bool:
    """Send an HTML email via Resend.

    Returns True on success, False otherwise (never raises — email failure
    must not block user-creation flows).
    """
    if not _is_active():
        logger.info(
            "Email skipped (disabled or not configured) to=%s subject=%s", to, subject
        )
        return False

    try:
        resend.api_key = settings.RESEND_API_KEY  # type: ignore[attr-defined]
        resend.Emails.send(
            {  # type: ignore[attr-defined]
                "from": settings.RESEND_FROM,
                "to": to,
                "subject": subject,
                "html": html,
            }
        )
        logger.info("Email sent to=%s subject=%s", to, subject)
        return True
    except Exception:
        logger.exception("Failed to send email to=%s", to)
        return False


def send_account_created(
    *,
    to: str,
    full_name: Optional[str],
    matricule: str,
    temporary_password: str,
    institution_name: Optional[str] = None,
) -> bool:
    """Send credentials for a freshly created account."""
    greeting = f"Bonjour {full_name}," if full_name else "Bonjour,"
    institution = institution_name or "votre institution"
    html = f"""
    <div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
      <h1 style="font-size: 22px; font-weight: 900; text-transform: uppercase; letter-spacing: -0.5px;">
        Votre compte E-Dossier est prêt
      </h1>
      <p>{greeting}</p>
      <p>Un compte a été créé pour vous sur la plateforme <strong>E-Dossier Cameroun</strong> ({institution}).</p>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #64748b;">Matricule</p>
        <p style="margin: 0 0 16px; font-family: ui-monospace, Consolas, monospace; font-weight: 700;">{matricule}</p>

        <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #64748b;">Mot de passe temporaire</p>
        <p style="margin: 0; font-family: ui-monospace, Consolas, monospace; font-weight: 700; background: #0f172a; color: #fbbf24; padding: 10px 14px; border-radius: 8px; display: inline-block; letter-spacing: 1px;">{temporary_password}</p>
      </div>

      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 12px 16px; color: #92400e; font-size: 13px;">
        <strong>⚠ Sécurité :</strong> ce mot de passe est à usage unique. Vous devrez le changer à votre première connexion.
      </div>

      <p style="margin-top: 24px; font-size: 12px; color: #94a3b8;">
        Si vous n'attendiez pas ce message, ignorez-le ou contactez votre administrateur.
      </p>
    </div>
    """
    return send_email(
        to=to, subject="Votre compte E-Dossier — Identifiants de connexion", html=html
    )


# ---------------------------------------------------------------------------
# Public landing page: demonstration requests delivered over SMTP.
# Independent from the transactional channel above (SMTP_* settings).
# ---------------------------------------------------------------------------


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
    """Send a demonstration request to the configured inbox (DEMO_REQUEST_TO).

    Raises ExternalServiceError when SMTP is not configured or delivery fails,
    so the landing page can offer its mailto / copy fallback.
    """
    if not settings.SMTP_HOST.strip() or not settings.DEMO_REQUEST_TO.strip():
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
        # Error type only: never log the requester's contact details.
        logger.warning("SMTP delivery failed for demo request (%s)", type(exc).__name__)
        raise ExternalServiceError(
            "L'envoi automatique n'a pas abouti. Écrivez-nous directement par email."
        ) from exc
