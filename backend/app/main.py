from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.modules.auth.router import router as auth_router
from app.modules.events.router import router as events_router
from app.modules.registrations.router import router as registrations_router
from app.modules.organizer.router import router as organizer_router
from app.modules.volunteers.router import router as volunteer_router
from app.modules.certificates.router import router as certificates_router
from app.modules.websockets.router import router as ws_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.modules.websockets.manager import manager
    manager.start_pubsub()
    yield
    # Shutdown logic if any

app = FastAPI(
    title="Marathon Management Platform API",
    description="API for the Marathon Management Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For dev only, update for prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(events_router, prefix="/api/v1")
app.include_router(registrations_router, prefix="/api/v1")
app.include_router(organizer_router, prefix="/api/v1")
app.include_router(volunteer_router, prefix="/api/v1")
app.include_router(certificates_router, prefix="/api/v1")
app.include_router(ws_router, prefix="/api/v1")

@app.get("/health")
async def health_check():
    return {"status": "ok"}
