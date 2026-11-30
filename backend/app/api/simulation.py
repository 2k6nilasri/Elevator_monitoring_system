from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.models import SimulationSession, Elevator, SensorData
from app.schemas.schemas import SimulationControl, SimulationStatusOut
from app.services.simulation_service import simulation_engine, SCENARIOS

router = APIRouter(prefix="/simulation", tags=["Simulation"])

@router.get("/status", response_model=SimulationStatusOut)
def get_simulation_status(db: Session = Depends(get_db)):
    sess = db.query(SimulationSession).first()
    elv_count = db.query(Elevator).count()
    return {
        "is_running": simulation_engine.is_running,
        "active_scenario": simulation_engine.active_scenario,
        "interval_seconds": simulation_engine.interval_seconds,
        "elevators_simulated": elv_count,
        "last_batch_time": simulation_engine.last_batch_time
    }

@router.post("/start")
def start_simulation(scenario: Optional[str] = "Normal operation", interval: int = 3, db: Session = Depends(get_db)):
    simulation_engine.is_running = True
    simulation_engine.active_scenario = scenario
    simulation_engine.interval_seconds = interval

    sess = db.query(SimulationSession).first()
    if sess:
        sess.status = "running"
        sess.active_scenario = scenario
        sess.interval_seconds = interval
        db.commit()

    # Generate an immediate batch
    simulation_engine.generate_batch(db, scenario=scenario, count_per_elevator=1)
    return {
        "message": "Simulation started",
        "scenario": scenario,
        "is_running": True,
        "interval_seconds": interval
    }

@router.post("/stop")
def stop_simulation(db: Session = Depends(get_db)):
    simulation_engine.is_running = False
    sess = db.query(SimulationSession).first()
    if sess:
        sess.status = "stopped"
        db.commit()
    return {"message": "Simulation stopped", "is_running": False}

@router.post("/generate")
def generate_scenario_data(payload: SimulationControl, db: Session = Depends(get_db)):
    scenario = payload.scenario or "Normal operation"
    if scenario not in SCENARIOS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown scenario. Available scenarios: {', '.join(SCENARIOS)}"
        )

    simulation_engine.active_scenario = scenario
    simulation_engine.generate_batch(
        db,
        scenario=scenario,
        target_elevator_id=payload.elevator_id,
        count_per_elevator=1
    )
    return {
        "message": f"Generated simulated telemetry for '{scenario}'",
        "elevator_id": payload.elevator_id or "All Elevators",
        "scenario": scenario
    }

@router.post("/reset")
def reset_simulation(db: Session = Depends(get_db)):
    simulation_engine.reset_simulation(db)
    return {"message": "Simulation reset successfully. Database restored to baseline."}

@router.get("/elevators")
def get_live_simulated_telemetry(db: Session = Depends(get_db)):
    """Returns the latest telemetry record for each elevator for live dashboard monitoring."""
    elevators = db.query(Elevator).order_by(Elevator.elevator_id.asc()).all()
    results = []

    for elv in elevators:
        latest = (
            db.query(SensorData)
            .filter(SensorData.elevator_id == elv.elevator_id)
            .order_by(SensorData.timestamp.desc())
            .first()
        )
        results.append({
            "elevator_id": elv.elevator_id,
            "name": elv.name,
            "building": elv.building,
            "status": elv.operational_status,
            "calculated_health": elv.calculated_health_indicator,
            "floor": latest.floor_position if latest else 1,
            "motor_temp": latest.motor_temperature if latest else 50.0,
            "vibration": latest.vibration_level if latest else 0.5,
            "door_time": latest.door_closing_time if latest else 3.2,
            "voltage": latest.power_supply_voltage if latest else 400.0,
            "movement": latest.movement_status if latest else 0,
            "brake": latest.brake_status if latest else 1,
            "comm": latest.communication_status if latest else 1,
            "pos_sensor": latest.position_sensor_status if latest else 1,
            "door_sensor": latest.door_sensor_status if latest else 1,
            "timestamp": latest.timestamp if latest else None
        })

    return results

@router.get("/scenarios")
def get_available_scenarios():
    return {"scenarios": SCENARIOS}
