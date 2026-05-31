import smtplib
import logging
import os
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from jinja2 import Environment, FileSystemLoader, select_autoescape
from app.celery_worker import celery_app
from app.config import settings

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────
# Jinja2 environment — loads from app/templates/emails/
# ─────────────────────────────────────────────
_TEMPLATE_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "templates", "emails")
_TEMPLATE_DIR = os.path.abspath(_TEMPLATE_DIR)

_jinja_env = Environment(
    loader=FileSystemLoader(_TEMPLATE_DIR),
    autoescape=select_autoescape(["html"]),
)

# ─────────────────────────────────────────────
# Stage → (template_file, subject)
# ─────────────────────────────────────────────
_STAGE_CONFIG = {
    "registered": (
        "stage_1_registered.html",
        "🎉 Welcome to Nexus Marathon — You're Registered!",
    ),
    "approved": (
        "stage_2_approved.html",
        "✅ Registration Approved — You're Officially In!",
    ),
    "confirmed": (
        "stage_3_confirmed.html",
        "🏃 Participation Confirmed — Join Our Community!",
    ),
    "bib_collected": (
        "stage_4_bib_collected.html",
        "👊 BIB Collected — Good Luck on Race Day!",
    ),
    "certified": (
        "stage_5_certified.html",
        "🏅 Congratulations — Your Finisher Certificate is Ready!",
    ),
}


def _render_template(template_file: str, context: dict) -> str:
    """Render a Jinja2 HTML email template with the given context."""
    template = _jinja_env.get_template(template_file)
    return template.render(**context)


def _send_smtp(to_email: str, subject: str, html_content: str, plain_text: str = ""):
    """Send an email via SMTP (Mailhog in dev, real SMTP in prod)."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to_email

    fallback = plain_text or f"{subject}\n\nVisit {settings.app_base_url}/status to track your progress."
    msg.attach(MIMEText(fallback, "plain"))
    msg.attach(MIMEText(html_content, "html"))

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
        if settings.smtp_user and settings.smtp_pass:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_pass)
        server.sendmail(settings.smtp_from, [to_email], msg.as_string())


# ─────────────────────────────────────────────
# Main task — send lifecycle HTML email
# ─────────────────────────────────────────────
@celery_app.task(bind=True, max_retries=3, default_retry_delay=30)
def send_lifecycle_email(self, email: str, stage: str, context: dict):
    """
    Send a branded HTML lifecycle email via Jinja2 template.

    Args:
        email:   Recipient email address
        stage:   One of: registered | approved | confirmed | bib_collected | certified
        context: Template variables dict (name, bib_number, distance, etc.)
    """
    config = _STAGE_CONFIG.get(stage)
    if not config:
        logger.warning(f"[EMAIL] Unknown stage: {stage!r}")
        return {"status": "skipped", "reason": f"Unknown stage: {stage}"}

    template_file, subject_template = config

    # Inject globals into context
    context.setdefault("app_base_url", settings.app_base_url)
    context.setdefault("whatsapp_link", settings.whatsapp_channel_link)

    # Build subject (some subjects embed context variables like bib_number)
    subject = subject_template.format(**context)

    # Compute download URL for certified stage
    if stage == "certified" and "download_url" not in context:
        reg_id = context.get("registration_id", "")
        context["download_url"] = f"{settings.app_base_url}/api/v1/certificates/{reg_id}/download"

    try:
        html_content = _render_template(template_file, context)
        _send_smtp(email, subject, html_content)
        logger.info(f"[EMAIL SENT] stage={stage!r} to={email!r} subject={subject!r}")
        return {"status": "sent", "email": email, "stage": stage}

    except Exception as exc:
        logger.error(f"[EMAIL FAILED] stage={stage!r} to={email!r} error={exc}")
        raise self.retry(exc=exc)


# ─────────────────────────────────────────────
# Legacy shim — plain-text broadcast emails
# ─────────────────────────────────────────────
@celery_app.task
def send_email_task(email: str, subject: str, message: str):
    """Plain-text fallback. Used by the broadcast endpoint."""
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from
        msg["To"] = email
        msg.attach(MIMEText(message, "plain"))

        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            if settings.smtp_user and settings.smtp_pass:
                server.starttls()
                server.login(settings.smtp_user, settings.smtp_pass)
            server.sendmail(settings.smtp_from, [email], msg.as_string())

        logger.info(f"[EMAIL SENT] broadcast to={email!r} subject={subject!r}")
    except Exception as exc:
        logger.error(f"[EMAIL FAILED] to={email!r} error={exc}")


@celery_app.task
def send_sms_task(phone: str, message: str):
    logger.info(f"[SMS MOCK] to={phone}: {message}")
    return {"status": "mock", "phone": phone}
