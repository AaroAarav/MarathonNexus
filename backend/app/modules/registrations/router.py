from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models import User, Registration, StatusHistory, StatusEnum
from app.modules.auth.dependencies import get_current_user
from app.modules.registrations.schemas import RegistrationCreate, RegistrationResponse
from app.modules.websockets.manager import manager
from app.modules.notifications.tasks import send_lifecycle_email
import logging

router = APIRouter(prefix="/registrations", tags=["registrations"])
logger = logging.getLogger(__name__)

@router.post("", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
async def create_registration(reg_in: RegistrationCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.user_id == current_user.id, Registration.event_id == reg_in.event_id))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Already registered for this event")
        
    registration = Registration(
        user_id=current_user.id,
        event_id=reg_in.event_id,
        distance=reg_in.distance,
        tshirt_size=reg_in.tshirt_size,
        emergency_contact=reg_in.emergency_contact,
        status=StatusEnum.registered
    )
    db.add(registration)
    await db.commit()
    await db.refresh(registration)
    
    # Log Stage 1 in status history
    history = StatusHistory(
        registration_id=registration.id,
        from_status=None,
        to_status=StatusEnum.registered,
        actor_id=current_user.id
    )
    db.add(history)
    await db.commit()
    
    # Trigger Celery Task — Stage 1: Registered
    send_lifecycle_email.delay(current_user.email, 'registered', {
        'name': current_user.name,
        'distance': registration.distance,
        'tshirt_size': registration.tshirt_size,
    })
    
    # Broadcast to dashboard
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "registered"})
    
    return registration

@router.get("/me", response_model=RegistrationResponse)
async def get_my_registration(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Assuming one event for MVP, so we just return the first registration for the user
    result = await db.execute(select(Registration).where(Registration.user_id == current_user.id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.post("/me/confirm", response_model=RegistrationResponse)
async def confirm_registration(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.user_id == current_user.id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.approved:
        raise HTTPException(status_code=400, detail="Cannot confirm unless approved")
        
    registration.status = StatusEnum.confirmed
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.approved,
        to_status=StatusEnum.confirmed,
        actor_id=current_user.id
    )
    db.add(history)
    await db.commit()
    await db.refresh(registration)
    
    # Trigger Celery Task — Stage 3: Confirmed
    send_lifecycle_email.delay(current_user.email, 'confirmed', {
        'name': current_user.name,
    })
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "confirmed"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "confirmed"})
    
    return registration
