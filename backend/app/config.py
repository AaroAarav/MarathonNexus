import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://marathon_user:marathon_pass@postgres:5432/marathon"
    jwt_secret: str = os.getenv("JWT_SECRET", "supersecretkey")
    organizer_email: str = "admin@marathon.local"
    organizer_password: str = "admin123"

    # SMTP / Email settings (default → Mailhog for dev)
    smtp_host: str = os.getenv("SMTP_HOST", "mailhog")
    smtp_port: int = int(os.getenv("SMTP_PORT", "1025"))
    smtp_user: str = os.getenv("SMTP_USER", "")
    smtp_pass: str = os.getenv("SMTP_PASS", "")
    smtp_from: str = os.getenv("SMTP_FROM", "noreply@marathonnexus.com")

    # WhatsApp channel invite link for participant confirmation email
    whatsapp_channel_link: str = os.getenv("WHATSAPP_CHANNEL_LINK", "https://chat.whatsapp.com/nexus-marathon-2026")

    # Base URL for download links in emails
    app_base_url: str = os.getenv("APP_BASE_URL", "http://localhost:8080")

    class Config:
        env_file = ".env"

settings = Settings()

