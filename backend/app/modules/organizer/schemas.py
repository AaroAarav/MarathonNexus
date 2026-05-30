from pydantic import BaseModel
from typing import Optional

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


