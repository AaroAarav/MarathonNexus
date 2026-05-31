from pydantic import BaseModel, field_validator
from typing import Optional
from app.models import StatusEnum
from datetime import datetime, timedelta

class AssignBibRequest(BaseModel):
    bib_number: str

class FinishTimeRequest(BaseModel):
    finish_time: str

class TaskCreate(BaseModel):
    title: str
    category: str
    assignee: Optional[str] = None
    deadline: Optional[str] = None

class TaskUpdate(BaseModel):
    status: str

class TaskResponse(BaseModel):
    id: int
    title: str
    category: str
    assignee: Optional[str]
    status: str
    deadline: Optional[str]

class BroadcastRequest(BaseModel):
    subject: str
    message: str
    channel: str # email, sms
    audience_status: Optional[str] = None # None means all

class RegistrationResponseWithUser(BaseModel):
    id: int
    user_id: int
    event_id: int
    distance: str
    tshirt_size: str
    emergency_contact: str
    status: StatusEnum
    bib_number: Optional[str] = None
    finish_time: Optional[str] = None
    created_at: datetime
    user_name: Optional[str] = None
    user_email: Optional[str] = None

    @field_validator('finish_time', mode='before')
    @classmethod
    def format_timedelta(cls, v):
        if isinstance(v, timedelta):
            total_seconds = int(v.total_seconds())
            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            seconds = total_seconds % 60
            return f"{hours:02d}:{minutes:02d}:{seconds:02d}"
        return v

    class Config:
        from_attributes = True


class StatusHistoryResponse(BaseModel):
    id: int
    from_status: Optional[StatusEnum] = None
    to_status: StatusEnum
    actor_name: str
    timestamp: datetime

    class Config:
        from_attributes = True


class FinishBibRequest(BaseModel):
    bib_number: str


class EventStatusResponse(BaseModel):
    start_time: Optional[datetime] = None
    current_time: datetime
    is_running: bool



