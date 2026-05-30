from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class EventResponse(BaseModel):
    id: int
    name: str
    date: datetime
    location: str
    distances: List[str]
    faq: Optional[list] = None
    sponsor_tiers: Optional[dict] = None

    class Config:
        from_attributes = True
