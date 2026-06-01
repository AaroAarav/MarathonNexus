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
        # Fetch user details
        user_res = await db.execute(select(User).where(User.id == registration.user_id))
        user = user_res.scalars().first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
            
        # Dynamically generate certificate on-the-fly to avoid 404s
        from app.modules.certificates.tasks import generate_certificate_task, format_duration
        duration_str = format_duration(registration.finish_time)
        try:
            generate_certificate_task(
                registration.id,
                user.name,
                registration.bib_number,
                registration.distance,
                duration_str
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to generate certificate: {str(e)}")
        
    return FileResponse(file_path, media_type="application/pdf", filename=f"certificate_{registration.id}.pdf")

@router.get("/volunteer/{user_id}/download")
async def get_volunteer_certificate(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id, User.role == 'volunteer'))
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Volunteer not found")
        
    if not user.is_certified:
        raise HTTPException(status_code=400, detail="Certificate not yet available")
        
    file_path = os.path.join(CERT_DIR, f"volunteer_{user.id}.pdf")
    
    if not os.path.exists(file_path):
        from app.modules.certificates.tasks import generate_volunteer_certificate_task
        try:
            generate_volunteer_certificate_task(user.id, user.name)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to generate certificate: {str(e)}")
        
    return FileResponse(file_path, media_type="application/pdf", filename=f"volunteer_certificate_{user.id}.pdf")
