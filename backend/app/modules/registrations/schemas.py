from pydantic import BaseModel, field_validator
from app.models import StatusEnum
from datetime import datetime, timedelta
from typing import Optional

class RegistrationCreate(BaseModel):
    event_id: int
    distance: str
    tshirt_size: str
    emergency_contact: str

class RegistrationResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    distance: str
    tshirt_size: str
    emergency_contact: str
    status: StatusEnum
    bib_number: Optional[str]
    finish_time: Optional[str]
    created_at: datetime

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

