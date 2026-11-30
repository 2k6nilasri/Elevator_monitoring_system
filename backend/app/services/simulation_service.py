"""
Elevator Operational Data Simulation Engine
Simulates 10 industrial elevators across 10 operational scenarios with realistic physics,
temporal variances, and dynamic health indicator estimates.
"""

import random
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.models import Elevator, SensorData, FaultRecord, SimulationSession
from app.core.config import settings

SIMULATED_ELEVATORS_SPEC = [
    {"elevator_id": "ELV-101", "name": "Main Passenger Express A1", "building": "Tower A (North)", "location": "Lobby to Floor 35", "elevator_type": "High-Speed Traction", "installation_date": "2021-03-15", "health": 98.2},
    {"elevator_id": "ELV-102", "name": "Heavy Freight Car F1", "building": "Tower A (North)", "location": "Basement 3 to Floor 35", "elevator_type": "Geared Freight", "installation_date": "2020-08-10", "health": 89.5},
    {"elevator_id": "ELV-103", "name": "Commercial Passenger B1", "building": "Tower B (South)", "location": "Floor 1 to Floor 22", "elevator_type": "Gearless Traction", "installation_date": "2022-01-20", "health": 99.1},
    {"elevator_id": "ELV-104", "name": "Service & Maintenance S1", "building": "Tower B (South)", "location": "All Floors B2-22", "elevator_type": "Service Traction", "installation_date": "2019-11-05", "health": 94.0},
    {"elevator_id": "ELV-105", "name": "Skydeck Panoramic Glass", "building": "Sky Atrium", "location": "Express 1 to 50", "elevator_type": "High-Speed Observation", "installation_date": "2023-06-18", "health": 97.8},
    {"elevator_id": "ELV-106", "name": "Hospital Stretcher Bed H1", "building": "Medical Wing", "location": "Floors 1 to 8", "elevator_type": "Hospital Bed Elevator", "installation_date": "2021-09-12", "health": 99.4},
    {"elevator_id": "ELV-107", "name": "Passenger Shuttle T1", "building": "Terminal Concierge", "location": "Transit Platform 1-4", "elevator_type": "Hydraulic Passenger", "installation_date": "2020-02-28", "health": 91.2},
    {"elevator_id": "ELV-108", "name": "Heavy Cargo Lifter C1", "building": "Logistics Hub", "location": "Dock to Warehouse 4", "elevator_type": "Heavy Freight", "installation_date": "2018-05-14", "health": 86.4},
    {"elevator_id": "ELV-109", "name": "Residential Passenger N1", "building": "North Wing Suites", "location": "Floors 1 to 18", "elevator_type": "Machine-Room-Less (MRL)", "installation_date": "2022-10-01", "health": 96.7},
    {"elevator_id": "ELV-110", "name": "VIP Executive Shuttle V1", "building": "Executive Suites", "location": "Penthouse Express", "elevator_type": "Gearless Traction", "installation_date": "2023-11-15", "health": 99.8}
]

SCENARIOS = [
    "Normal operation",
    "Motor overheating",
    "Excessive vibration",
    "Door malfunction",
    "Sensor failure",
    "Power fluctuation",
    "Communication failure",
    "Position mismatch",
    "Irregular movement",
    "Brake-related abnormality"
]

class SimulationEngine:
    def __init__(self):
        self.is_running = False
        self.active_scenario = "Normal operation"
        self.interval_seconds = 3
        self.last_batch_time = None

    def initialize_elevators(self, db: Session):
        """Seeds initial elevators if database is newly initialized."""
        count = db.query(Elevator).count()
        if count == 0:
            for spec in SIMULATED_ELEVATORS_SPEC:
                elv = Elevator(
                    elevator_id=spec["elevator_id"],
                    name=spec["name"],
                    building=spec["building"],
                    location=spec["location"],
                    elevator_type=spec["elevator_type"],
                    installation_date=spec["installation_date"],
                    operational_status="Operational",
                    calculated_health_indicator=spec["health"],
                    last_inspection_date="2026-09-15"
                )
                db.add(elv)
            db.commit()

            # Seed a simulation session
            sess = SimulationSession(status="stopped", active_scenario="Normal operation", interval_seconds=3)
            db.add(sess)
            db.commit()

            # Generate initial normal telemetry baseline
            self.generate_batch(db, scenario="Normal operation", count_per_elevator=5)

    def generate_single_reading(self, elevator_id: str, scenario: str = "Normal operation") -> Dict[str, Any]:
        """Generates realistic synthetic telemetry for a chosen scenario."""
        # Baseline normal values
        temp = random.uniform(48.0, 58.0)
        vib = random.uniform(0.35, 0.85)
        door_time = random.uniform(2.8, 3.8)
        voltage = random.uniform(395.0, 405.0)
        floor = random.randint(1, 25)
        door_sensor = 1
        movement = random.choice([0, 1]) # 0 stationary, 1 moving
        brake = 1
        comm = 1
        pos_sensor = 1

        if scenario == "Motor overheating":
            temp = random.uniform(88.0, 115.0)
            vib = random.uniform(0.9, 1.6)
            movement = 1
        elif scenario == "Excessive vibration":
            vib = random.uniform(2.3, 4.6)
            temp = random.uniform(60.0, 78.0)
            movement = random.choice([1, 2])
        elif scenario == "Door malfunction":
            door_time = random.choice([random.uniform(6.5, 12.0), random.uniform(0.5, 1.2)])
            door_sensor = random.choice([0, 0, 1])
            movement = 0
        elif scenario == "Sensor failure":
            door_sensor = 0
            pos_sensor = 0
            brake = random.choice([0, 1])
        elif scenario == "Power fluctuation":
            voltage = random.choice([random.uniform(320.0, 355.0), random.uniform(435.0, 475.0)])
            movement = random.choice([0, 2])
        elif scenario == "Communication failure":
            comm = 0
            movement = 0
        elif scenario == "Position mismatch":
            pos_sensor = 0
            movement = 2
        elif scenario == "Irregular movement":
            movement = 2
            vib = random.uniform(1.8, 3.0)
            temp = random.uniform(65.0, 75.0)
        elif scenario == "Brake-related abnormality":
            brake = 0
            temp = random.uniform(75.0, 95.0)
            vib = random.uniform(1.6, 2.8)
            movement = random.choice([0, 2])

        return {
            "elevator_id": elevator_id,
            "motor_temperature": round(temp, 2),
            "vibration_level": round(vib, 3),
            "door_closing_time": round(door_time, 2),
            "door_sensor_status": door_sensor,
            "power_supply_voltage": round(voltage, 1),
            "floor_position": floor,
            "movement_status": movement,
            "brake_status": brake,
            "communication_status": comm,
            "position_sensor_status": pos_sensor,
            "is_synthetic": True
        }

    def generate_batch(self, db: Session, scenario: str = "Normal operation", target_elevator_id: Optional[str] = None, count_per_elevator: int = 1):
        """Generates synthetic telemetry records for registered elevators."""
        query = db.query(Elevator)
        if target_elevator_id:
            query = query.filter(Elevator.elevator_id == target_elevator_id)
        elevators = query.all()

        now = datetime.now(timezone.utc)

        for elv in elevators:
            for i in range(count_per_elevator):
                offset_seconds = (count_per_elevator - 1 - i) * 60
                reading_time = now - timedelta(seconds=offset_seconds)

                # Determine scenario for this elevator
                this_scenario = scenario if (target_elevator_id or scenario == "Normal operation") else (
                    scenario if elv.elevator_id in ["ELV-101", "ELV-102", "ELV-105"] else "Normal operation"
                )

                data = self.generate_single_reading(elv.elevator_id, scenario=this_scenario)

                sensor_rec = SensorData(
                    elevator_id=elv.elevator_id,
                    timestamp=reading_time,
                    motor_temperature=data["motor_temperature"],
                    vibration_level=data["vibration_level"],
                    door_closing_time=data["door_closing_time"],
                    door_sensor_status=data["door_sensor_status"],
                    power_supply_voltage=data["power_supply_voltage"],
                    floor_position=data["floor_position"],
                    movement_status=data["movement_status"],
                    brake_status=data["brake_status"],
                    communication_status=data["communication_status"],
                    position_sensor_status=data["position_sensor_status"],
                    is_synthetic=True
                )
                db.add(sensor_rec)

                # Dynamically adjust calculated health indicator
                if this_scenario == "Normal operation":
                    elv.calculated_health_indicator = min(100.0, elv.calculated_health_indicator + 0.2)
                    elv.operational_status = "Operational"
                else:
                    elv.calculated_health_indicator = max(45.0, elv.calculated_health_indicator - 3.5)
                    elv.operational_status = "Faulted" if this_scenario in ["Power fluctuation", "Brake-related abnormality"] else "Warning"

        db.commit()
        self.last_batch_time = now

    def reset_simulation(self, db: Session):
        """Cleans simulation telemetry and resets elevators to nominal factory states."""
        db.query(SensorData).delete()
        db.query(FaultRecord).delete()
        db.commit()
        self.initialize_elevators(db)

simulation_engine = SimulationEngine()
