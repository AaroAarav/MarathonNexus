import pytest
from datetime import timedelta
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.modules.certificates.tasks import parse_duration, format_duration
from app.config import settings
from jose import jwt

@pytest.mark.asyncio
async def test_health_check():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_duration_parsing():
    assert parse_duration("02:15:30") == timedelta(hours=2, minutes=15, seconds=30)
    assert parse_duration("45:12") == timedelta(minutes=45, seconds=12)
    assert parse_duration("3600") == timedelta(seconds=3600)
    assert parse_duration("") == timedelta()
    assert parse_duration(None) == timedelta()

def test_duration_formatting():
    assert format_duration(timedelta(hours=1, minutes=5, seconds=9)) == "01:05:09"
    assert format_duration(timedelta(minutes=59, seconds=59)) == "00:59:59"
    assert format_duration(None) == "00:00:00"

def test_jwt_generation_verification():
    payload = {"sub": "admin@marathon.local"}
    token = jwt.encode(payload, settings.jwt_secret, algorithm="HS256")
    decoded = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    assert decoded.get("sub") == "admin@marathon.local"
