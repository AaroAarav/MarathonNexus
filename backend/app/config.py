from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://marathon_user:marathon_pass@postgres:5432/marathon"
    jwt_secret: str = "supersecretkey"
    organizer_email: str = "admin@marathon.local"
    organizer_password: str = "admin123"

    class Config:
        env_file = ".env"

settings = Settings()
