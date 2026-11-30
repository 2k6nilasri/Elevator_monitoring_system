from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services.predictive_service import predictive_engine
from app.schemas.schemas import PredictiveAlertOut

router = APIRouter(prefix="/predictive", tags=["Predictive Maintenance"])

@router.get("/trends")
def get_predictive_trends(
    elevator_id: str = Query("ELV-101", description="Elevator ID to query trend history for"),
    limit: int = 30,
    db: Session = Depends(get_db)
):
    trends = predictive_engine.get_elevator_trends(db, elevator_id=elevator_id, limit=limit)
    return trends

@router.get("/alerts", response_model=List[PredictiveAlertOut])
def get_predictive_alerts(db: Session = Depends(get_db)):
    alerts = predictive_engine.generate_predictive_alerts(db)
    return alerts
