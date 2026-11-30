from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, EmailStr

# Auth Schemas
class UserRegister(BaseModel):
    username: str
    email: str
    password: str = Field(..., min_length=8, max_length=128)
    role: str = "technician"  # Accepted for compatibility; registrations are always technicians.
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str
    full_name: Optional[str] = None

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    role: str
    full_name: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Elevator Schemas
class ElevatorBase(BaseModel):
    elevator_id: str
    name: str
    building: str
    location: str
    elevator_type: str = "Traction Passenger"
    installation_date: str
    operational_status: str = "Operational"
    calculated_health_indicator: float = 98.5
    last_inspection_date: Optional[str] = None

class ElevatorCreate(ElevatorBase):
    pass

class ElevatorUpdate(BaseModel):
    name: Optional[str] = None
    building: Optional[str] = None
    location: Optional[str] = None
    elevator_type: Optional[str] = None
    installation_date: Optional[str] = None
    operational_status: Optional[str] = None
    calculated_health_indicator: Optional[float] = None
    last_inspection_date: Optional[str] = None

class ElevatorOut(ElevatorBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# Sensor Data & Diagnosis Input Schemas
class SensorDataInput(BaseModel):
    elevator_id: str
    motor_temperature: float = Field(..., description="Motor temperature in Celsius")
    vibration_level: float = Field(..., description="Vibration in mm/s")
    door_closing_time: float = Field(..., description="Door closing duration in seconds")
    door_sensor_status: int = Field(1, description="1: Normal, 0: Fault/Obstacle")
    power_supply_voltage: float = Field(400.0, description="3-phase line voltage in Volts")
    floor_position: int = Field(1, description="Floor index")
    movement_status: int = Field(1, description="0: Stationary, 1: Moving Normal, 2: Irregular/Jerking")
    brake_status: int = Field(1, description="1: Normal, 0: Slipping/Abnormal")
    communication_status: int = Field(1, description="1: Normal, 0: Timeout/Failure")
    position_sensor_status: int = Field(1, description="1: Aligned, 0: Mismatch")

class RootCauseItem(BaseModel):
    rank: int
    cause: str
    probability_pct: float
    description: str

class DiagnosticResultOut(BaseModel):
    incident_id: str
    elevator_id: str
    timestamp: datetime
    detected_fault: str
    suspected_subsystem: str
    fault_severity: str
    confidence_score: float
    anomaly_status: str  # "Normal" or "Anomaly Detected"
    anomaly_score: float
    abnormal_parameters: List[Dict[str, Any]]
    possible_root_causes: List[RootCauseItem]
    supporting_evidence: List[str]
    recommended_actions: List[str]
    disclaimer: str

# Simulation Schemas
class SimulationControl(BaseModel):
    action: str  # start, stop, generate_normal, generate_fault, reset
    scenario: Optional[str] = "Normal operation"
    elevator_id: Optional[str] = None
    interval_seconds: Optional[int] = 3

class SimulationStatusOut(BaseModel):
    is_running: bool
    active_scenario: str
    interval_seconds: int
    elevators_simulated: int
    last_batch_time: Optional[datetime] = None

# Predictive Maintenance Alert
class PredictiveAlertOut(BaseModel):
    id: str
    elevator_id: str
    parameter: str
    trend: str
    current_value: float
    baseline_value: float
    repeated_count: int
    maintenance_priority: str  # Low, Medium, High, Urgent
    message: str
    recommended_action: str

# Analytics Schemas
class FaultCategoryCount(BaseModel):
    category: str
    count: int

class MonthlyTrend(BaseModel):
    month: str
    count: int

class DashboardStats(BaseModel):
    total_elevators: int
    operational_elevators: int
    active_faults: int
    critical_faults: int
    resolved_faults: int
    pending_maintenance: int
    avg_health_score: float
    fault_distribution: List[FaultCategoryCount]
    monthly_trends: List[MonthlyTrend]
    severity_distribution: Dict[str, int]
    recent_incidents: List[Dict[str, Any]]
