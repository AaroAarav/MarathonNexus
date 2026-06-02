from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models import User, RoleEnum
from app.modules.auth.schemas import UserCreate, UserLogin, Token, UserResponse
from app.modules.auth.utils import get_password_hash, verify_password, create_access_token, create_refresh_token
from app.modules.auth.dependencies import get_current_user
from app.modules.notifications.tasks import send_lifecycle_email
import logging

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=user_in.name,
        email=user_in.email,
        phone=user_in.phone,
        role=user_in.role,
        hashed_password=get_password_hash(user_in.password),
        domains=user_in.domains if user_in.role == RoleEnum.volunteer else None
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    
    # Send volunteer welcome email or log mock credentials
    if user.role == RoleEnum.volunteer:
        send_lifecycle_email.delay(user.email, 'volunteer_registered', {
            'name': user.name,
            'email': user.email,
        })
    else:
        logger.warning(f"Mock Email: Welcome {user.name}, you are registered. Your credentials: {user.email} / {user_in.password}")
    
    # Optionally, we could create the Registration here, but there's a separate POST /registrations endpoint
    return {"message": "User created successfully"}

@router.post("/login", response_model=Token)
async def login(user_in: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    user = result.scalars().first()
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    refresh_token = create_refresh_token(data={"sub": user.email})
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
