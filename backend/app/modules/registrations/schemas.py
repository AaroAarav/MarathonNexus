from pydantic import BaseModel
from app.models import StatusEnum
from datetime import datetime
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

    class Config:
        from_attributes = True
