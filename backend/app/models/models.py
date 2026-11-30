import json
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database.session import Base

def utc_now():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(30), default="technician", nullable=False)  # administrator, technician
    full_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=utc_now)


class Elevator(Base):
    __tablename__ = "elevators"

    id = Column(Integer, primary_key=True, index=True)
    elevator_id = Column(String(30), unique=True, index=True, nullable=False)  # e.g., ELV-101
    name = Column(String(100), nullable=False)
    building = Column(String(100), nullable=False)
    location = Column(String(100), nullable=False)
    elevator_type = Column(String(50), default="Traction Passenger", nullable=False)
    installation_date = Column(String(20), nullable=False)
    operational_status = Column(String(30), default="Operational", nullable=False) # Operational, Warning, Faulted, Maintenance
    calculated_health_indicator = Column(Float, default=98.5) # Software-generated estimate 0-100%
    last_inspection_date = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    # Relationships
    sensor_readings = relationship("SensorData", back_populates="elevator", cascade="all, delete-orphan")
    fault_records = relationship("FaultRecord", back_populates="elevator", cascade="all, delete-orphan")
    maintenance_records = relationship("MaintenanceRecord", back_populates="elevator", cascade="all, delete-orphan")


class SensorData(Base):
    __tablename__ = "sensor_data"

    id = Column(Integer, primary_key=True, index=True)
    elevator_id = Column(String(30), ForeignKey("elevators.elevator_id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=utc_now, index=True)
    
    motor_temperature = Column(Float, nullable=False)
    vibration_level = Column(Float, nullable=False)
    door_closing_time = Column(Float, nullable=False)
    door_sensor_status = Column(Integer, default=1)  # 1: Normal, 0: Fault
    power_supply_voltage = Column(Float, nullable=False)
    floor_position = Column(Integer, default=1)
    movement_status = Column(Integer, default=1)  # 0: Stationary, 1: Moving, 2: Irregular
    brake_status = Column(Integer, default=1)  # 1: Normal/Engaged, 0: Abnormal
    communication_status = Column(Integer, default=1)  # 1: Normal, 0: Error
    position_sensor_status = Column(Integer, default=1)  # 1: Aligned, 0: Mismatch
    is_synthetic = Column(Boolean, default=True)

    elevator = relationship("Elevator", back_populates="sensor_readings")


class FaultRecord(Base):
    __tablename__ = "fault_records"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. INC-2026-001
    elevator_id = Column(String(30), ForeignKey("elevators.elevator_id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=utc_now, index=True)
    
    detected_fault = Column(String(100), nullable=False)
    suspected_subsystem = Column(String(100), nullable=False)
    fault_severity = Column(String(20), default="Medium")  # Low, Medium, High, Critical
    status = Column(String(30), default="Open")  # Open, Under Investigation, Resolved
    anomaly_score = Column(Float, default=0.0)
    is_anomaly = Column(Boolean, default=False)
    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    elevator = relationship("Elevator", back_populates="fault_records")
    root_cause_analysis = relationship("RootCauseAnalysis", back_populates="fault_record", uselist=False, cascade="all, delete-orphan")
    maintenance_records = relationship("MaintenanceRecord", back_populates="fault_record")


class RootCauseAnalysis(Base):
    __tablename__ = "root_cause_analysis"

    id = Column(Integer, primary_key=True, index=True)
    fault_record_id = Column(Integer, ForeignKey("fault_records.id", ondelete="CASCADE"), nullable=False, unique=True)
    suspected_component = Column(String(100), nullable=False)
    
    # Store list of possible root causes with ranking as JSON string
    possible_root_causes = Column(Text, nullable=False)
    # Store list of supporting evidence statements as JSON string
    supporting_evidence = Column(Text, nullable=False)
    # Store list of recommended technician actions as JSON string
    recommended_actions = Column(Text, nullable=False)
    confidence_score = Column(Float, default=0.88)
    analyzed_at = Column(DateTime, default=utc_now)

    fault_record = relationship("FaultRecord", back_populates="root_cause_analysis")

    def get_causes_list(self):
        try:
            return json.loads(self.possible_root_causes)
        except Exception:
            return []

    def get_evidence_list(self):
        try:
            return json.loads(self.supporting_evidence)
        except Exception:
            return []

    def get_actions_list(self):
        try:
            return json.loads(self.recommended_actions)
        except Exception:
            return []


class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    elevator_id = Column(String(30), ForeignKey("elevators.elevator_id", ondelete="CASCADE"), nullable=False)
    fault_record_id = Column(Integer, ForeignKey("fault_records.id", ondelete="SET NULL"), nullable=True)
    technician_name = Column(String(100), nullable=False)
    action_taken = Column(Text, nullable=False)
    maintenance_date = Column(DateTime, default=utc_now)
    status = Column(String(30), default="Completed")
    notes = Column(Text, nullable=True)

    elevator = relationship("Elevator", back_populates="maintenance_records")
    fault_record = relationship("FaultRecord", back_populates="maintenance_records")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    fault_category = Column(String(100), unique=True, nullable=False)
    subsystem = Column(String(100), nullable=False)
    recommended_actions = Column(Text, nullable=False)  # JSON string list
    safety_warning = Column(Text, nullable=False)


class ModelPrediction(Base):
    __tablename__ = "model_predictions"

    id = Column(Integer, primary_key=True, index=True)
    elevator_id = Column(String(30), nullable=False)
    isolation_forest_pred = Column(String(50), nullable=False) # Normal or Anomaly Detected
    isolation_forest_score = Column(Float, nullable=False)
    rf_prediction = Column(String(100), nullable=False)
    rf_probabilities = Column(Text, nullable=True) # JSON dict of probabilities
    inference_time_ms = Column(Float, default=12.5)
    created_at = Column(DateTime, default=utc_now)


class SimulationSession(Base):
    __tablename__ = "simulation_sessions"

    id = Column(Integer, primary_key=True, index=True)
    status = Column(String(30), default="stopped") # running, stopped
    active_scenario = Column(String(100), default="Normal operation")
    interval_seconds = Column(Integer, default=3)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
