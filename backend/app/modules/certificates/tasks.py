from celery import shared_task
import logging
import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from app.celery_worker import celery_app

logger = logging.getLogger(__name__)

@celery_app.task
def generate_certificate_task(registration_id: int, name: str, bib: str, distance: str, finish_time: str):
    logger.info(f"Generating PDF Certificate for Registration ID {registration_id}")
    
    cert_dir = "/app/certificates"
    os.makedirs(cert_dir, exist_ok=True)
    file_path = os.path.join(cert_dir, f"{registration_id}.pdf")
    
    c = canvas.Canvas(file_path, pagesize=letter)
    width, height = letter
    
    # Draw simple certificate
    c.setFont("Helvetica-Bold", 36)
    c.drawCentredString(width / 2.0, height - 150, "Certificate of Completion")
    
    c.setFont("Helvetica", 20)
    c.drawCentredString(width / 2.0, height - 250, "This is to certify that")
    
    c.setFont("Helvetica-Bold", 28)
    c.drawCentredString(width / 2.0, height - 320, name)
    
    c.setFont("Helvetica", 18)
    c.drawCentredString(width / 2.0, height - 400, f"successfully completed the {distance} marathon.")
    
    c.setFont("Helvetica", 16)
    c.drawCentredString(width / 2.0, height - 450, f"BIB Number: {bib}  |  Finish Time: {finish_time}")
    
    c.setFont("Helvetica-Oblique", 14)
    c.drawCentredString(width / 2.0, height - 550, "Marathon Management Platform")
    
    c.showPage()
    c.save()
    
    logger.info(f"PDF generated successfully at {file_path}")
    return {"status": "success", "file": file_path}
