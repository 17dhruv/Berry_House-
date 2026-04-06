from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Environment
    ENVIRONMENT: str = "development"

    # API Keys
    AI_SERVICE_API_KEY: str

    # Database
    DATABASE_URL: str = "postgresql://wos_user:wos_password@localhost:5432/wos_db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379"

    # Optimization settings
    DEFAULT_OPTIMIZATION_TIMEOUT: int = 30  # seconds
    MAX_ORDERS_PER_RUN: int = 1000
    MAX_WORKERS_PER_RUN: int = 100

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
