import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models import User, Registration, StatusEnum
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

router = APIRouter(prefix="/certificates", tags=["certificates"])

CERT_DIR = "/app/certificates"
os.makedirs(CERT_DIR, exist_ok=True)

@router.get("/{registration_id}/download")
async def get_certificate(registration_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == registration_id))
    registration = result.scalars().first()
    
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.certified:
        raise HTTPException(status_code=400, detail="Certificate not yet available")
        
    file_path = os.path.join(CERT_DIR, f"{registration.id}.pdf")
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Certificate file not found on disk yet. Try again shortly.")
        
    return FileResponse(file_path, media_type="application/pdf", filename=f"certificate_{registration.id}.pdf")
