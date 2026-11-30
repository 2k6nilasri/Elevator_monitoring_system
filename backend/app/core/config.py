import os
import secrets
from pydantic import Field
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Autonomous Fault Isolation & Root Cause Analysis Assistant for Elevator Systems"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    SECRET_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(32))
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # SQLite fallback as default for seamless local running
    DATABASE_URL: str = "sqlite:///./elevator_system.db"
    
    # Industrial Physical Sensor Reference Ranges (Configurable)
    MOTOR_TEMP_NORMAL_MIN: float = 35.0
    MOTOR_TEMP_NORMAL_MAX: float = 70.0
    MOTOR_TEMP_CRITICAL: float = 85.0
    
    VIBRATION_NORMAL_MIN: float = 0.2
    VIBRATION_NORMAL_MAX: float = 1.2
    VIBRATION_CRITICAL: float = 2.0
    
    DOOR_CLOSE_TIME_NORMAL_MIN: float = 2.0
    DOOR_CLOSE_TIME_NORMAL_MAX: float = 4.5
    DOOR_CLOSE_TIME_CRITICAL: float = 6.0
    
    VOLTAGE_NORMAL_MIN: float = 380.0
    VOLTAGE_NORMAL_MAX: float = 420.0
    VOLTAGE_CRITICAL_LOW: float = 360.0
    VOLTAGE_CRITICAL_HIGH: float = 440.0
    
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DATASETS_DIR: str = os.path.join(os.path.dirname(BASE_DIR), "datasets")
    TRAINED_MODELS_DIR: str = os.path.join(os.path.dirname(BASE_DIR), "trained_models")

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

os.makedirs(settings.DATASETS_DIR, exist_ok=True)
os.makedirs(settings.TRAINED_MODELS_DIR, exist_ok=True)
