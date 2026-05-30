import qrcode
import io
import base64
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models import User, Registration, StatusHistory, StatusEnum, RoleEnum, Task
from app.modules.auth.dependencies import require_role
from app.modules.registrations.schemas import RegistrationResponse
from app.modules.organizer.schemas import AssignBibRequest, FinishTimeRequest, TaskCreate, TaskUpdate, TaskResponse
from app.modules.websockets.manager import manager
from app.modules.notifications.tasks import send_email_task
from app.modules.certificates.tasks import generate_certificate_task
import logging

router = APIRouter(prefix="/organizer", tags=["organizer"])
logger = logging.getLogger(__name__)

@router.get("/registrations", response_model=list[RegistrationResponse])
async def get_all_registrations(status: StatusEnum = None, distance: str = None, name: str = None, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    query = select(Registration)
    if status:
        query = query.where(Registration.status == status)
    if distance:
        query = query.where(Registration.distance == distance)
        
    result = await db.execute(query)
    registrations = result.scalars().all()
    # In a real app we would join User table to filter by name
    return registrations

@router.patch("/registrations/{id}/bib", response_model=RegistrationResponse)
async def assign_bib(id: int, req: AssignBibRequest, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.registered:
        raise HTTPException(status_code=400, detail="Can only assign BIB to registered participants")
        
    registration.bib_number = req.bib_number
    registration.status = StatusEnum.approved
    
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.registered,
        to_status=StatusEnum.approved,
        actor_id=current_user.id
    )
    db.add(history)
    
    # Generate QR Code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(req.bib_number)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    qr_base64 = base64.b64encode(buffer.getvalue()).decode("utf-8")
    
    await db.commit()
    await db.refresh(registration)
    
    user_res = await db.execute(select(User).where(User.id == registration.user_id))
    user = user_res.scalars().first()
    
    # Trigger Celery Task
    send_email_task.delay(user.email, "BIB Assigned", f"Hi {user.name}, your BIB is {req.bib_number}. Collect it on race day.")
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "approved"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "approved"})
    
    # For MVP we can just store the qr code base64 or return it or drop it, usually frontend can re-generate it
    # We will just return the registration
    return registration

@router.patch("/registrations/{id}/finish-time", response_model=RegistrationResponse)
async def enter_finish_time(id: int, req: FinishTimeRequest, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.bib_collected:
        raise HTTPException(status_code=400, detail="Can only enter finish time after bib is collected")
        
    registration.finish_time = req.finish_time
    registration.status = StatusEnum.certified
    
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.bib_collected,
        to_status=StatusEnum.certified,
        actor_id=current_user.id
    )
    db.add(history)
    await db.commit()
    await db.refresh(registration)
    
    user_res = await db.execute(select(User).where(User.id == registration.user_id))
    user = user_res.scalars().first()
    
    # Trigger Celery Task
    generate_certificate_task.delay(registration.id, user.name, registration.bib_number, registration.distance, req.finish_time)
    send_email_task.delay(user.email, "Certificate Ready", f"Hi {user.name}, your certificate is ready. Download: /api/v1/certificates/{registration.id}/download")
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "certified"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "certified"})
    
    return registration

@router.get("/tasks", response_model=list[TaskResponse])
async def get_tasks(current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Task))
    return result.scalars().all()

from app.modules.auth.schemas import UserResponse

@router.get("/volunteers", response_model=list[UserResponse])
async def get_volunteers(current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.role == RoleEnum.volunteer))
    return result.scalars().all()

@router.post("/tasks", response_model=TaskResponse)
async def create_task(req: TaskCreate, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    task = Task(title=req.title, category=req.category, assignee=req.assignee, deadline=req.deadline)
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task

@router.patch("/tasks/{id}", response_model=TaskResponse)
async def update_task(id: int, req: TaskUpdate, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Task).where(Task.id == id))
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = req.status
    await db.commit()
    await db.refresh(task)
    return task

from fastapi import UploadFile, File
import csv

@router.post("/registrations/csv")
async def upload_csv(file: UploadFile = File(...), current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    content = await file.read()
    decoded = content.decode('utf-8').splitlines()
    reader = csv.DictReader(decoded)
    
    updated = 0
    for row in reader:
        bib = row.get("bib_number")
        finish_time = row.get("finish_time")
        if not bib or not finish_time:
            continue
            
        result = await db.execute(select(Registration).where(Registration.bib_number == bib))
        reg = result.scalars().first()
        if reg and reg.status == StatusEnum.bib_collected:
            reg.finish_time = finish_time
            reg.status = StatusEnum.certified
            db.add(reg)
            updated += 1
            
            # Fire celery task
            user_res = await db.execute(select(User).where(User.id == reg.user_id))
            user = user_res.scalars().first()
            generate_certificate_task.delay(reg.id, user.name, reg.bib_number, reg.distance, finish_time)
            
    await db.commit()
    
    # Broadcast a single generic update so dashboard refreshes
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": 0, "status": "certified"})
    
    return {"message": f"Successfully updated {updated} records."}

from app.modules.organizer.schemas import BroadcastRequest
from app.modules.notifications.tasks import send_sms_task

@router.post("/broadcast")
async def send_broadcast(req: BroadcastRequest, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    query = select(Registration).join(User)
    if req.audience_status:
        query = query.where(Registration.status == req.audience_status)
        
    result = await db.execute(query)
    registrations = result.scalars().all()
    
    sent = 0
    for reg in registrations:
        user_res = await db.execute(select(User).where(User.id == reg.user_id))
        user = user_res.scalars().first()
        
        if req.channel == "email" and user.email:
            send_email_task.delay(user.email, req.subject, req.message)
            sent += 1
        elif req.channel == "sms" and user.phone:
            send_sms_task.delay(user.phone, req.message)
            sent += 1
            
    return {"message": f"Broadcast dispatched to {sent} recipients."}
