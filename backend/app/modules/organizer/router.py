import qrcode
import io
import base64
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from datetime import datetime, timezone
from app.models import User, Registration, StatusHistory, StatusEnum, RoleEnum, Task, Event
from app.modules.auth.dependencies import require_role
from app.modules.registrations.schemas import RegistrationResponse
from app.modules.organizer.schemas import AssignBibRequest, FinishTimeRequest, TaskCreate, TaskUpdate, TaskResponse, RegistrationResponseWithUser, StatusHistoryResponse, FinishBibRequest, EventStatusResponse
from app.modules.websockets.manager import manager
from app.modules.notifications.tasks import send_lifecycle_email
from app.modules.certificates.tasks import generate_certificate_task, process_csv_task, parse_duration, format_duration
from sqlalchemy.orm import selectinload
import logging

router = APIRouter(prefix="/organizer", tags=["organizer"])
logger = logging.getLogger(__name__)

@router.get("/registrations", response_model=list[RegistrationResponseWithUser])
async def get_all_registrations(status: StatusEnum = None, distance: str = None, name: str = None, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    query = select(Registration).options(selectinload(Registration.user))
    if status:
        query = query.where(Registration.status == status)
    if distance:
        query = query.where(Registration.distance == distance)
    if name:
        query = query.join(User).where(User.name.ilike(f"%{name}%"))
        
    result = await db.execute(query)
    registrations = result.scalars().all()
    
    response = []
    for r in registrations:
        response.append(RegistrationResponseWithUser(
            id=r.id,
            user_id=r.user_id,
            event_id=r.event_id,
            distance=r.distance,
            tshirt_size=r.tshirt_size,
            emergency_contact=r.emergency_contact,
            status=r.status,
            bib_number=r.bib_number,
            finish_time=format_duration(r.finish_time) if r.finish_time else None,
            created_at=r.created_at,
            user_name=r.user.name if r.user else None,
            user_email=r.user.email if r.user else None
        ))
    return response


@router.patch("/registrations/{id}/approve", response_model=RegistrationResponse)
async def approve_registration(id: int, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.registered:
        raise HTTPException(status_code=400, detail="Can only approve registered participants")
        
    registration.status = StatusEnum.approved
    
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.registered,
        to_status=StatusEnum.approved,
        actor_id=current_user.id
    )
    db.add(history)
    await db.commit()
    await db.refresh(registration)
    
    user_res = await db.execute(select(User).where(User.id == registration.user_id))
    user = user_res.scalars().first()
    
    # Trigger Celery Task — Stage 2: Approved
    send_lifecycle_email.delay(user.email, 'approved', {
        'name': user.name,
    })
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "approved"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "approved"})
    
    return registration


@router.patch("/registrations/{id}/bib", response_model=RegistrationResponse)
async def assign_bib(id: int, req: AssignBibRequest, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.confirmed:
        raise HTTPException(status_code=400, detail="Can only assign BIB to confirmed participants")
        
    bib_to_assign = req.bib_number
    if not bib_to_assign or not bib_to_assign.strip():
        import random
        while True:
            candidate = str(random.randint(1000, 9999))
            res = await db.execute(select(Registration).where(Registration.bib_number == candidate))
            if not res.scalars().first():
                bib_to_assign = candidate
                break
    else:
        bib_to_assign = bib_to_assign.strip()

    registration.bib_number = bib_to_assign
    registration.status = StatusEnum.bib_collected
    
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.confirmed,
        to_status=StatusEnum.bib_collected,
        actor_id=current_user.id
    )
    db.add(history)
    
    # Generate QR Code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(bib_to_assign)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffer = io.BytesIO()
    img.save(buffer)
    qr_base64 = base64.b64encode(buffer.getvalue()).decode("utf-8")
    
    await db.commit()
    await db.refresh(registration)
    
    user_res = await db.execute(select(User).where(User.id == registration.user_id))
    user = user_res.scalars().first()
    
    # Trigger Celery Task — Stage 4: BIB Collected
    send_lifecycle_email.delay(user.email, 'bib_collected', {
        'name': user.name,
        'bib_number': str(bib_to_assign),
    })
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "bib_collected"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "bib_collected"})
    
    return registration

@router.patch("/registrations/{id}/finish-time", response_model=RegistrationResponse)
async def enter_finish_time(id: int, req: FinishTimeRequest, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.id == id))
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
        
    if registration.status != StatusEnum.bib_collected:
        raise HTTPException(status_code=400, detail="Can only enter finish time after bib is collected")
        
    registration.finish_time = parse_duration(req.finish_time)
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
    
    # Trigger Celery Task — Stage 5: Certified
    duration_str = format_duration(registration.finish_time)
    generate_certificate_task.delay(registration.id, user.name, registration.bib_number, registration.distance, duration_str)
    send_lifecycle_email.delay(user.email, 'certified', {
        'name': user.name,
        'registration_id': registration.id,
        'finish_time': duration_str,
        'distance': registration.distance,
    })
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "certified"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "certified"})
    
    return registration

@router.get("/registrations/{id}/history", response_model=list[StatusHistoryResponse])
async def get_registration_history(id: int, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(StatusHistory)
        .options(selectinload(StatusHistory.actor))
        .where(StatusHistory.registration_id == id)
        .order_by(StatusHistory.timestamp.asc())
    )
    history_entries = result.scalars().all()
    
    return [
        StatusHistoryResponse(
            id=h.id,
            from_status=h.from_status,
            to_status=h.to_status,
            actor_name=h.actor.name if h.actor else "System",
            timestamp=h.timestamp
        ) for h in history_entries
    ]

@router.get("/event/status", response_model=EventStatusResponse)
async def get_event_status(current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event))
    event = result.scalars().first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    return EventStatusResponse(
        start_time=event.start_time,
        current_time=datetime.now(),
        is_running=event.start_time is not None
    )

@router.post("/event/start", response_model=EventStatusResponse)
async def start_event(current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event))
    event = result.scalars().first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    event.start_time = datetime.now()
    await db.commit()
    await db.refresh(event)
    
    return EventStatusResponse(
        start_time=event.start_time,
        current_time=datetime.now(),
        is_running=True
    )

@router.post("/event/reset", response_model=EventStatusResponse)
async def reset_event(current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Event))
    event = result.scalars().first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    event.start_time = None
    await db.commit()
    await db.refresh(event)
    
    return EventStatusResponse(
        start_time=None,
        current_time=datetime.now(),
        is_running=False
    )

@router.post("/registrations/finish-bib", response_model=RegistrationResponseWithUser)
async def finish_bib(req: FinishBibRequest, current_user: User = Depends(require_role([RoleEnum.organizer, RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    # Fetch active event
    event_res = await db.execute(select(Event))
    event = event_res.scalars().first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    if not event.start_time:
        raise HTTPException(status_code=400, detail="Race has not started yet. Please start the race from the stopwatch control first.")
        
    # Find registration by bib_number
    result = await db.execute(
        select(Registration)
        .options(selectinload(Registration.user))
        .where(Registration.bib_number == req.bib_number.strip())
    )
    registration = result.scalars().first()
    if not registration:
        raise HTTPException(status_code=404, detail=f"Runner with BIB '{req.bib_number}' not found.")
        
    if registration.status != StatusEnum.bib_collected:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot record finish. Runner '{registration.user.name}' has status '{registration.status.value.replace('_', ' ')}' instead of 'bib collected'."
        )
        
    # Calculate elapsed duration
    now = datetime.now()
    start_naive = event.start_time.replace(tzinfo=None)
    elapsed = now - start_naive
    
    registration.finish_time = elapsed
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
    
    # Trigger Celery Task — Stage 5: Certified
    duration_str = format_duration(registration.finish_time)
    generate_certificate_task.delay(registration.id, registration.user.name, registration.bib_number, registration.distance, duration_str)
    send_lifecycle_email.delay(registration.user.email, 'certified', {
        'name': registration.user.name,
        'registration_id': registration.id,
        'finish_time': duration_str,
        'distance': registration.distance,
    })
    
    # Broadcast to websockets
    await manager.broadcast_status(registration.id, {"status": "certified"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "certified"})
    
    return RegistrationResponseWithUser(
        id=registration.id,
        user_id=registration.user_id,
        event_id=registration.event_id,
        distance=registration.distance,
        tshirt_size=registration.tshirt_size,
        emergency_contact=registration.emergency_contact,
        status=registration.status,
        bib_number=registration.bib_number,
        finish_time=duration_str,
        created_at=registration.created_at,
        user_name=registration.user.name,
        user_email=registration.user.email
    )

@router.get("/tasks", response_model=list[TaskResponse])
async def get_tasks(current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Task).options(selectinload(Task.assignee)))
    tasks = result.scalars().all()
    return [
        TaskResponse(
            id=t.id,
            title=t.title,
            category=t.category,
            assignee=t.assignee.email if t.assignee else None,
            status=t.status,
            deadline=t.deadline
        ) for t in tasks
    ]

from app.modules.auth.schemas import UserResponse

@router.get("/volunteers", response_model=list[UserResponse])
async def get_volunteers(current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.role == RoleEnum.volunteer))
    return result.scalars().all()

@router.patch("/volunteers/{id}/certify", response_model=UserResponse)
async def certify_volunteer(id: int, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == id, User.role == RoleEnum.volunteer))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="Volunteer not found")
        
    user.is_certified = True
    await db.commit()
    await db.refresh(user)
    
    return user

@router.patch("/volunteers/certify-all")
async def certify_all_volunteers(current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.role == RoleEnum.volunteer, User.is_certified == False))
    users = result.scalars().all()
    for user in users:
        user.is_certified = True
    await db.commit()
    return {"message": f"Certified {len(users)} volunteers"}

@router.patch("/volunteers/{id}/approve", response_model=UserResponse)
async def approve_volunteer(id: int, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == id, User.role == RoleEnum.volunteer))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="Volunteer not found")
        
    user.is_approved = True
    await db.commit()
    await db.refresh(user)
    
    return user

@router.post("/tasks", response_model=TaskResponse)
async def create_task(req: TaskCreate, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    assignee_id = None
    assignee_user = None
    if req.assignee:
        res = await db.execute(select(User).where(User.email == req.assignee))
        assignee_user = res.scalars().first()
        if assignee_user:
            assignee_id = assignee_user.id

    task = Task(title=req.title, category=req.category, assignee_id=assignee_id, deadline=req.deadline)
    db.add(task)
    await db.commit()
    await db.refresh(task)
    
    return TaskResponse(
        id=task.id,
        title=task.title,
        category=task.category,
        assignee=assignee_user.email if assignee_user else None,
        status=task.status,
        deadline=task.deadline
    )

@router.patch("/tasks/{id}", response_model=TaskResponse)
async def update_task(id: int, req: TaskUpdate, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Task).options(selectinload(Task.assignee)).where(Task.id == id))
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = req.status
    await db.commit()
    await db.refresh(task)
    
    return TaskResponse(
        id=task.id,
        title=task.title,
        category=task.category,
        assignee=task.assignee.email if task.assignee else None,
        status=task.status,
        deadline=task.deadline
    )

from fastapi import UploadFile, File
import csv

@router.post("/registrations/csv")
async def upload_csv(file: UploadFile = File(...), current_user: User = Depends(require_role([RoleEnum.organizer]))):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    content = await file.read()
    decoded_content = content.decode('utf-8')
    
    # Fire and forget background processing task
    process_csv_task.delay(decoded_content, current_user.id)
    
    return {"message": "CSV received and is processing in the background."}

from app.modules.organizer.schemas import BroadcastRequest
from app.modules.notifications.tasks import send_email_task, send_sms_task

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

from fastapi.responses import StreamingResponse
from io import StringIO

@router.get("/leaderboard", response_model=list[RegistrationResponseWithUser])
async def get_leaderboard(distance: str = None, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    query = (
        select(Registration)
        .options(selectinload(Registration.user))
        .where(Registration.status == StatusEnum.certified)
        .where(Registration.finish_time.isnot(None))
    )
    if distance:
        query = query.where(Registration.distance == distance)
        
    query = query.order_by(Registration.finish_time.asc())
    
    result = await db.execute(query)
    registrations = result.scalars().all()
    
    response = []
    for r in registrations:
        response.append(RegistrationResponseWithUser(
            id=r.id,
            user_id=r.user_id,
            event_id=r.event_id,
            distance=r.distance,
            tshirt_size=r.tshirt_size,
            emergency_contact=r.emergency_contact,
            status=r.status,
            bib_number=r.bib_number,
            finish_time=format_duration(r.finish_time),
            created_at=r.created_at,
            user_name=r.user.name if r.user else None,
            user_email=r.user.email if r.user else None
        ))
    return response

@router.get("/leaderboard/export")
async def export_leaderboard(distance: str = None, current_user: User = Depends(require_role([RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    query = (
        select(Registration)
        .options(selectinload(Registration.user))
        .where(Registration.status == StatusEnum.certified)
        .where(Registration.finish_time.isnot(None))
    )
    if distance:
        query = query.where(Registration.distance == distance)
        
    query = query.order_by(Registration.finish_time.asc())
    
    result = await db.execute(query)
    registrations = result.scalars().all()
    
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["Rank", "BIB", "Name", "Email", "Distance", "Finish Time"])
    
    for idx, r in enumerate(registrations, start=1):
        writer.writerow([
            idx,
            r.bib_number,
            r.user.name if r.user else "",
            r.user.email if r.user else "",
            r.distance,
            format_duration(r.finish_time)
        ])
        
    output.seek(0)
    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=leaderboard.csv"
    return response
