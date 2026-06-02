import enum
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Interval, Enum as SAEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime, timezone
from app.database import Base

class RoleEnum(str, enum.Enum):
    participant = "participant"
    volunteer = "volunteer"
    organizer = "organizer"

class StatusEnum(str, enum.Enum):
    registered = "registered"
    approved = "approved"
    confirmed = "confirmed"
    bib_collected = "bib_collected"
    certified = "certified"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, nullable=True)
    hashed_password = Column(String, nullable=False)
    role = Column(SAEnum(RoleEnum), nullable=False)
    is_certified = Column(Boolean, default=False, nullable=False)
    is_approved = Column(Boolean, default=False, nullable=False)
    domains = Column(JSONB, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

class Event(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    date = Column(DateTime, nullable=False)
    location = Column(String, nullable=False)
    distances = Column(JSONB, nullable=False) # e.g. ["5k", "10k", "21k", "42k"]
    faq = Column(JSONB, nullable=True)
    sponsor_tiers = Column(JSONB, nullable=True)
    start_time = Column(DateTime, nullable=True)

class Registration(Base):
    __tablename__ = "registrations"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False, index=True)
    distance = Column(String, nullable=False)
    tshirt_size = Column(String, nullable=False)
    emergency_contact = Column(String, nullable=False)
    status = Column(SAEnum(StatusEnum), default=StatusEnum.registered, nullable=False)
    bib_number = Column(String, unique=True, nullable=True)
    finish_time = Column(Interval, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    user = relationship("User")
    event = relationship("Event")

class StatusHistory(Base):
    __tablename__ = "status_history"
    
    id = Column(Integer, primary_key=True, index=True)
    registration_id = Column(Integer, ForeignKey("registrations.id"), nullable=False)
    from_status = Column(SAEnum(StatusEnum), nullable=True)
    to_status = Column(SAEnum(StatusEnum), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    registration = relationship("Registration")
    actor = relationship("User")

class Task(Base):
    __tablename__ = "tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String, default="To Do", nullable=False)
    deadline = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    assignee = relationship("User")

