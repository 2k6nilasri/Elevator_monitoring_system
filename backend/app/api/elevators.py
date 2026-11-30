from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Elevator, SensorData, FaultRecord
from app.schemas.schemas import ElevatorCreate, ElevatorUpdate, ElevatorOut

router = APIRouter(prefix="/elevators", tags=["Elevators"])

@router.get("", response_model=List[ElevatorOut])
def get_elevators(
    building: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Elevator)
    if building:
        query = query.filter(Elevator.building == building)
    if status_filter:
        query = query.filter(Elevator.operational_status == status_filter)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Elevator.elevator_id.ilike(pattern)) |
            (Elevator.name.ilike(pattern)) |
            (Elevator.building.ilike(pattern)) |
            (Elevator.location.ilike(pattern))
        )
    return query.order_by(Elevator.elevator_id.asc()).all()

@router.post("", response_model=ElevatorOut, status_code=status.HTTP_201_CREATED)
def create_elevator(elevator_in: ElevatorCreate, db: Session = Depends(get_db)):
    existing = db.query(Elevator).filter(Elevator.elevator_id == elevator_in.elevator_id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Elevator {elevator_in.elevator_id} already exists")
    
    elevator = Elevator(
        elevator_id=elevator_in.elevator_id,
        name=elevator_in.name,
        building=elevator_in.building,
        location=elevator_in.location,
        elevator_type=elevator_in.elevator_type,
        installation_date=elevator_in.installation_date,
        operational_status=elevator_in.operational_status,
        calculated_health_indicator=elevator_in.calculated_health_indicator,
        last_inspection_date=elevator_in.last_inspection_date
    )
    db.add(elevator)
    db.commit()
    db.refresh(elevator)
    return elevator

@router.get("/{elevator_id}", response_model=ElevatorOut)
def get_elevator(elevator_id: str, db: Session = Depends(get_db)):
    elevator = db.query(Elevator).filter(Elevator.elevator_id == elevator_id).first()
    if not elevator:
        raise HTTPException(status_code=404, detail="Elevator not found")
    return elevator

@router.put("/{elevator_id}", response_model=ElevatorOut)
def update_elevator(elevator_id: str, elevator_in: ElevatorUpdate, db: Session = Depends(get_db)):
    elevator = db.query(Elevator).filter(Elevator.elevator_id == elevator_id).first()
    if not elevator:
        raise HTTPException(status_code=404, detail="Elevator not found")
    
    update_data = elevator_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(elevator, field, value)
        
    db.commit()
    db.refresh(elevator)
    return elevator

@router.delete("/{elevator_id}")
def delete_elevator(elevator_id: str, db: Session = Depends(get_db)):
    elevator = db.query(Elevator).filter(Elevator.elevator_id == elevator_id).first()
    if not elevator:
        raise HTTPException(status_code=404, detail="Elevator not found")
    
    db.delete(elevator)
    db.commit()
    return {"message": f"Elevator {elevator_id} deleted successfully"}

@router.get("/{elevator_id}/history")
def get_elevator_history(elevator_id: str, db: Session = Depends(get_db)):
    elevator = db.query(Elevator).filter(Elevator.elevator_id == elevator_id).first()
    if not elevator:
        raise HTTPException(status_code=404, detail="Elevator not found")
        
    sensor_history = (
        db.query(SensorData)
        .filter(SensorData.elevator_id == elevator_id)
        .order_by(SensorData.timestamp.desc())
        .limit(20)
        .all()
    )
    
    faults = (
        db.query(FaultRecord)
        .filter(FaultRecord.elevator_id == elevator_id)
        .order_by(FaultRecord.timestamp.desc())
        .all()
    )
    
    return {
        "elevator": elevator,
        "recent_readings": sensor_history,
        "fault_history": [
            {
                "incident_id": f.incident_id,
                "timestamp": f.timestamp,
                "detected_fault": f.detected_fault,
                "suspected_subsystem": f.suspected_subsystem,
                "severity": f.fault_severity,
                "status": f.status
            }
            for f in faults
        ]
    }
