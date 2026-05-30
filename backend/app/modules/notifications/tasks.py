from app.celery_worker import celery_app
import logging

logger = logging.getLogger(__name__)

@celery_app.task
def send_email_task(email: str, subject: str, message: str):
    # Simulate sending email
    logger.info(f"Mock Celery Email sent to {email}: {subject} | {message}")
    return {"status": "success", "email": email}

@celery_app.task
def send_sms_task(phone: str, message: str):
    # Simulate sending SMS
    logger.info(f"Mock Celery SMS sent to {phone}: {message}")
    return {"status": "success", "phone": phone}
