from pydantic import BaseModel, EmailStr
from typing import Optional
from app.models import RoleEnum

class UserCreate(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    role: RoleEnum
    password: str

    distance: str
    tshirt_size: str
    emergency_contact: str
    domains: Optional[list[str]] = None

class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: RoleEnum
    is_certified: bool
    is_approved: bool
    domains: Optional[list[str]] = None

    class Config:
        from_attributes = True
