from celery import shared_task
import logging
import os
import csv
import io
import asyncio
from datetime import timedelta
from weasyprint import HTML
from app.celery_worker import celery_app
from app.database import AsyncSessionLocal
from app.models import Registration, User, StatusHistory, StatusEnum
from app.modules.websockets.manager import manager
from app.modules.notifications.tasks import send_email_task, send_lifecycle_email

logger = logging.getLogger(__name__)

def parse_duration(val: str) -> timedelta:
    if not val:
        return timedelta()
    parts = val.strip().split(':')
    if len(parts) == 3:
        return timedelta(hours=int(parts[0]), minutes=int(parts[1]), seconds=int(parts[2]))
    elif len(parts) == 2:
        return timedelta(minutes=int(parts[0]), seconds=int(parts[1]))
    try:
        return timedelta(seconds=int(val))
    except ValueError:
        return timedelta()

def format_duration(td: timedelta) -> str:
    if not td:
        return "00:00:00"
    total_seconds = int(td.total_seconds())
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    seconds = total_seconds % 60
    return f"{hours:02d}:{minutes:02d}:{seconds:02d}"

@celery_app.task
def generate_certificate_task(registration_id: int, name: str, bib: str, distance: str, finish_time: str):
    from jinja2 import Environment, FileSystemLoader
    import qrcode as qrcode_lib

    logger.info(f"Generating Premium PDF Certificate for Registration ID {registration_id}")

    cert_dir = "/app/certificates"
    os.makedirs(cert_dir, exist_ok=True)
    file_path = os.path.join(cert_dir, f"{registration_id}.pdf")

    # 1. Generate Verification QR Code — points to certificate verify URL
    from app.config import settings
    verify_url = f"{settings.app_base_url}/api/v1/certificates/{registration_id}/download"
    qr = qrcode_lib.QRCode(version=1, box_size=5, border=2)
    qr.add_data(verify_url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="#1D1D1F", back_color="white")

    qr_path = os.path.join(cert_dir, f"{registration_id}_qr.png")
    qr_img.save(qr_path)

    try:
        # 2. Render HTML template with Jinja2
        template_dir = os.path.join(os.path.dirname(__file__), "..", "..", "templates")
        template_dir = os.path.abspath(template_dir)
        env = Environment(loader=FileSystemLoader(template_dir))
        template = env.get_template("certificate_template.html")

        html_out = template.render(
            registration_id=registration_id,
            runner_name=name.upper(),
            distance=distance.upper(),
            finish_time=finish_time,
            bib_number=bib,
            qr_code_path=f"file://{qr_path}",  # WeasyPrint needs absolute file:// paths
        )

        # 3. Convert HTML → PDF via WeasyPrint
        HTML(string=html_out, base_url="/").write_pdf(file_path)

        logger.info(f"Premium PDF generated via WeasyPrint at {file_path}")
        return {"status": "success", "file": file_path}

    finally:
        # 4. Clean up temp QR image
        if os.path.exists(qr_path):
            os.remove(qr_path)

@celery_app.task
def generate_volunteer_certificate_task(user_id: int, name: str):
    from jinja2 import Environment, FileSystemLoader
    
    logger.info(f"Generating Volunteer PDF Certificate for User ID {user_id}")
    
    cert_dir = "/app/certificates"
    os.makedirs(cert_dir, exist_ok=True)
    file_path = os.path.join(cert_dir, f"volunteer_{user_id}.pdf")
    
    template_dir = os.path.join(os.path.dirname(__file__), "..", "..", "templates")
    template_dir = os.path.abspath(template_dir)
    env = Environment(loader=FileSystemLoader(template_dir))
    template = env.get_template("volunteer_certificate_template.html")
    
    html_out = template.render(
        user_id=user_id,
        volunteer_name=name.upper(),
    )
    
    HTML(string=html_out, base_url="/").write_pdf(file_path)
    logger.info(f"Volunteer PDF generated via WeasyPrint at {file_path}")
    return {"status": "success", "file": file_path}

@celery_app.task
def process_csv_task(csv_content: str, actor_id: int):
    logger.info("Starting background Celery CSV processing task...")
    
    async def run():
        async with AsyncSessionLocal() as db:
            decoded = csv_content.splitlines()
            reader = csv.DictReader(decoded)
            
            updated = 0
            from sqlalchemy.future import select
            from sqlalchemy.orm import selectinload
            
            for row in reader:
                bib = row.get("bib_number")
                time_str = row.get("finish_time")
                if not bib or not time_str:
                    continue
                
                # Fetch registration
                result = await db.execute(
                    select(Registration)
                    .options(selectinload(Registration.user))
                    .where(Registration.bib_number == bib)
                )
                reg = result.scalars().first()
                
                if reg and reg.status == StatusEnum.bib_collected:
                    # Update status and finish_time interval
                    reg.finish_time = parse_duration(time_str)
                    reg.status = StatusEnum.certified
                    
                    history = StatusHistory(
                        registration_id=reg.id,
                        from_status=StatusEnum.bib_collected,
                        to_status=StatusEnum.certified,
                        actor_id=actor_id
                    )
                    db.add(history)
                    db.add(reg)
                    updated += 1
                    
                    # Generate certificate and send notification email
                    user = reg.user
                    duration_str = format_duration(reg.finish_time)
                    generate_certificate_task.delay(reg.id, user.name, reg.bib_number, reg.distance, duration_str)
                    send_lifecycle_email.delay(user.email, 'certified', {
                        'name': user.name,
                        'registration_id': reg.id,
                        'finish_time': duration_str,
                        'distance': reg.distance,
                    })
                    
                    # Broadcast to status page and dashboard
                    await manager.broadcast_status(reg.id, {"status": "certified"})
                    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": reg.id, "status": "certified"})
            
            await db.commit()
            logger.info(f"Background CSV processing finished. Updated {updated} registrations.")
            return {"status": "success", "updated": updated}
            
    # Run the async loop inside the sync celery thread
    loop = asyncio.get_event_loop()
    if loop.is_running():
        # In some celery environments an event loop might be active
        future = asyncio.run_coroutine_threadsafe(run(), loop)
        return future.result()
    else:
        return asyncio.run(run())
