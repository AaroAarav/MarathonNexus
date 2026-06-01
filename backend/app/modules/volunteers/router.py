import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import User, Registration, StatusHistory, StatusEnum, RoleEnum
from app.modules.auth.dependencies import require_role
from app.modules.volunteers.schemas import ScanRequest
from app.modules.websockets.manager import manager
from app.modules.notifications.tasks import send_lifecycle_email

router = APIRouter(prefix="/volunteer", tags=["volunteer"])
logger = logging.getLogger(__name__)

@router.post("/scan")
async def scan_bib(req: ScanRequest, current_user: User = Depends(require_role([RoleEnum.volunteer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Registration).where(Registration.bib_number == req.bib_number))
    registration = result.scalars().first()
    
    if not registration:
        raise HTTPException(status_code=404, detail="BIB not found")
        
    if registration.status == StatusEnum.bib_collected or registration.status == StatusEnum.certified:
        return {"message": "BIB verified successfully", "registration_id": registration.id}
        
    if registration.status != StatusEnum.confirmed:
        raise HTTPException(status_code=400, detail="Cannot collect BIB. Participant not confirmed.")
        
    registration.status = StatusEnum.bib_collected
    
    history = StatusHistory(
        registration_id=registration.id,
        from_status=StatusEnum.confirmed,
        to_status=StatusEnum.bib_collected,
        actor_id=current_user.id
    )
    db.add(history)
    await db.commit()
    await db.refresh(registration)
    
    user_res = await db.execute(select(User).where(User.id == registration.user_id))
    user = user_res.scalars().first()
    
    # Trigger Celery Task — Stage 4: BIB Collected
    send_lifecycle_email.delay(user.email, 'bib_collected', {
        'name': user.name,
        'bib_number': str(registration.bib_number),
    })
    
    # Broadcast to status page and dashboard
    await manager.broadcast_status(registration.id, {"status": "bib_collected"})
    await manager.broadcast_dashboard({"type": "REGISTRATION_UPDATED", "reg_id": registration.id, "status": "bib_collected"})
    
    return {"message": "BIB collected successfully", "registration_id": registration.id}

from app.models import Task
from app.modules.organizer.schemas import TaskResponse, TaskUpdate

@router.get("/tasks", response_model=list[TaskResponse])
async def get_volunteer_tasks(current_user: User = Depends(require_role([RoleEnum.volunteer, RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    # Return tasks assigned to the current volunteer's email
    result = await db.execute(select(Task).options(selectinload(Task.assignee)).where(Task.assignee_id == current_user.id))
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

@router.patch("/tasks/{id}", response_model=TaskResponse)
async def update_volunteer_task(id: int, req: TaskUpdate, current_user: User = Depends(require_role([RoleEnum.volunteer, RoleEnum.organizer])), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Task).options(selectinload(Task.assignee)).where(Task.id == id, Task.assignee_id == current_user.id))
    task = result.scalars().first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found or not assigned to you")
    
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
