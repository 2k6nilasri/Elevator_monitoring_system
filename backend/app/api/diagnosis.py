import csv
import io
import json
import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.models import Elevator, SensorData, FaultRecord, RootCauseAnalysis
from app.schemas.schemas import SensorDataInput, DiagnosticResultOut
from app.ml.predictor import predictor
from app.services.root_cause_engine import root_cause_engine

router = APIRouter(prefix="/diagnosis", tags=["Fault Diagnosis"])

@router.post("/analyze", response_model=DiagnosticResultOut)
def analyze_telemetry(sensor_in: SensorDataInput, db: Session = Depends(get_db)):
    # 1. Verify or create elevator record
    elevator = db.query(Elevator).filter(Elevator.elevator_id == sensor_in.elevator_id).first()
    if not elevator:
        elevator = Elevator(
            elevator_id=sensor_in.elevator_id,
            name=f"Elevator {sensor_in.elevator_id}",
            building="General Facility",
            location="Main Shaft",
            operational_status="Operational",
            calculated_health_indicator=98.0,
            installation_date="2022-01-01"
        )
        db.add(elevator)
        db.commit()

    # 2. Persist raw sensor reading
    sensor_dict = sensor_in.dict()
    sensor_rec = SensorData(
        elevator_id=sensor_in.elevator_id,
        timestamp=datetime.now(timezone.utc),
        motor_temperature=sensor_in.motor_temperature,
        vibration_level=sensor_in.vibration_level,
        door_closing_time=sensor_in.door_closing_time,
        door_sensor_status=sensor_in.door_sensor_status,
        power_supply_voltage=sensor_in.power_supply_voltage,
        floor_position=sensor_in.floor_position,
        movement_status=sensor_in.movement_status,
        brake_status=sensor_in.brake_status,
        communication_status=sensor_in.communication_status,
        position_sensor_status=sensor_in.position_sensor_status,
        is_synthetic=True
    )
    db.add(sensor_rec)

    # 3. ML Inference (Isolation Forest + Random Forest)
    pred_res = predictor.predict(sensor_dict)
    
    # 4. Root Cause Analysis Engine
    rca_res = root_cause_engine.analyze(
        sensor_data=sensor_dict,
        ml_prediction=pred_res["predicted_fault"],
        anomaly_score=pred_res["anomaly_score"],
        is_anomaly=pred_res["is_anomaly"]
    )

    # 5. Generate Incident ID and store FaultRecord
    date_code = datetime.now(timezone.utc).strftime("%Y%m%d")
    short_uid = uuid.uuid4().hex[:6].upper()
    incident_id = f"INC-{date_code}-{short_uid}"

    # Determine initial incident status
    initial_status = "Resolved" if rca_res["detected_fault"] == "Normal" else "Open"

    fault_record = FaultRecord(
        incident_id=incident_id,
        elevator_id=sensor_in.elevator_id,
        timestamp=datetime.now(timezone.utc),
        detected_fault=rca_res["detected_fault"],
        suspected_subsystem=rca_res["suspected_subsystem"],
        fault_severity=rca_res["fault_severity"],
        status=initial_status,
        anomaly_score=rca_res["anomaly_score"],
        is_anomaly=pred_res["is_anomaly"]
    )
    db.add(fault_record)
    db.flush() # obtain fault_record.id

    # Store Root Cause Analysis record
    rca_model = RootCauseAnalysis(
        fault_record_id=fault_record.id,
        suspected_component=rca_res["suspected_subsystem"],
        possible_root_causes=json.dumps(rca_res["possible_root_causes"]),
        supporting_evidence=json.dumps(rca_res["supporting_evidence"]),
        recommended_actions=json.dumps(rca_res["recommended_actions"]),
        confidence_score=pred_res["confidence_score"],
        analyzed_at=datetime.now(timezone.utc)
    )
    db.add(rca_model)

    # 6. Update elevator calculated health indicator
    if rca_res["detected_fault"] == "Normal":
        elevator.calculated_health_indicator = min(100.0, elevator.calculated_health_indicator + 0.5)
        elevator.operational_status = "Operational"
    else:
        deduction = 15.0 if rca_res["fault_severity"] == "Critical" else (8.0 if rca_res["fault_severity"] == "High" else 4.0)
        elevator.calculated_health_indicator = max(30.0, elevator.calculated_health_indicator - deduction)
        elevator.operational_status = "Faulted" if rca_res["fault_severity"] in ["High", "Critical"] else "Warning"

    db.commit()

    return {
        "incident_id": incident_id,
        "elevator_id": sensor_in.elevator_id,
        "timestamp": fault_record.timestamp,
        "detected_fault": rca_res["detected_fault"],
        "suspected_subsystem": rca_res["suspected_subsystem"],
        "fault_severity": rca_res["fault_severity"],
        "confidence_score": pred_res["confidence_score"],
        "anomaly_status": rca_res["anomaly_status"],
        "anomaly_score": rca_res["anomaly_score"],
        "abnormal_parameters": rca_res["abnormal_parameters"],
        "possible_root_causes": rca_res["possible_root_causes"],
        "supporting_evidence": rca_res["supporting_evidence"],
        "recommended_actions": rca_res["recommended_actions"],
        "disclaimer": rca_res["disclaimer"]
    }

@router.post("/upload-csv")
async def upload_csv_data(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files (.csv) are supported")

    content = await file.read()
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError:
        decoded = content.decode("latin-1")

    reader = csv.DictReader(io.StringIO(decoded))
    required_cols = [
        "motor_temperature", "vibration_level", "door_closing_time", "power_supply_voltage"
    ]

    # Validate headers
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV file is empty or corrupted")

    missing = [c for c in required_cols if c not in reader.fieldnames]
    if missing:
        raise HTTPException(
            status_code=422,
            detail=f"CSV is missing required parameter columns: {', '.join(missing)}. "
                   f"Found columns: {', '.join(reader.fieldnames)}"
        )

    processed_count = 0
    anomalies_detected = 0
    fault_counts = {}
    incident_ids = []

    for row_idx, row in enumerate(reader):
        try:
            elevator_id = row.get("elevator_id", "ELV-101").strip()
            data_dict = {
                "elevator_id": elevator_id,
                "motor_temperature": float(row["motor_temperature"]),
                "vibration_level": float(row["vibration_level"]),
                "door_closing_time": float(row["door_closing_time"]),
                "door_sensor_status": int(row.get("door_sensor_status", 1)),
                "power_supply_voltage": float(row["power_supply_voltage"]),
                "floor_position": int(row.get("floor_position", 1)),
                "movement_status": int(row.get("movement_status", 1)),
                "brake_status": int(row.get("brake_status", 1)),
                "communication_status": int(row.get("communication_status", 1)),
                "position_sensor_status": int(row.get("position_sensor_status", 1))
            }
            sensor_in = SensorDataInput(**data_dict)
            res = analyze_telemetry(sensor_in, db)

            processed_count += 1
            if res["anomaly_status"] == "Anomaly Detected":
                anomalies_detected += 1

            cat = res["detected_fault"]
            fault_counts[cat] = fault_counts.get(cat, 0) + 1
            incident_ids.append(res["incident_id"])

        except (ValueError, KeyError) as e:
            raise HTTPException(
                status_code=422,
                detail=f"Data validation failed on CSV row {row_idx + 2}: {str(e)}"
            )

    return {
        "status": "success",
        "total_records_processed": processed_count,
        "anomalies_detected": anomalies_detected,
        "fault_summary": fault_counts,
        "incident_ids": incident_ids[:10], # sample of first 10
        "message": f"Successfully validated and diagnosed {processed_count} operational telemetry records."
    }

@router.get("/sample-csv")
def download_sample_csv():
    """Provides a sample CSV template for users to test bulk diagnostic uploads."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "elevator_id", "motor_temperature", "vibration_level", "door_closing_time",
        "door_sensor_status", "power_supply_voltage", "floor_position",
        "movement_status", "brake_status", "communication_status", "position_sensor_status"
    ])
    writer.writerow(["ELV-101", 52.4, 0.45, 3.10, 1, 401.2, 5, 1, 1, 1, 1]) # Normal
    writer.writerow(["ELV-102", 96.8, 1.35, 3.20, 1, 396.5, 12, 1, 1, 1, 1]) # Motor Overheating
    writer.writerow(["ELV-103", 62.1, 2.85, 3.15, 1, 400.0, 8, 2, 1, 1, 1]) # Excessive Vibration
    writer.writerow(["ELV-104", 49.5, 0.40, 8.40, 0, 402.0, 1, 0, 1, 1, 1]) # Door Malfunction
    writer.writerow(["ELV-105", 58.2, 0.80, 4.20, 1, 335.0, 15, 2, 1, 1, 1]) # Power Supply Failure
    writer.writerow(["ELV-106", 51.0, 0.50, 3.10, 1, 400.0, 3, 0, 1, 0, 1]) # Comm Failure
    writer.writerow(["ELV-107", 52.0, 0.60, 3.20, 1, 401.0, 19, 1, 1, 1, 0]) # Position Sensor Error
    writer.writerow(["ELV-108", 78.5, 1.95, 3.10, 1, 398.0, 7, 2, 0, 1, 1]) # Brake System

    content = output.getvalue()
    return Response(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=elevator_telemetry_sample.csv"}
    )

@router.get("/history")
def get_fault_history(
    elevator_id: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(FaultRecord)
    if elevator_id:
        query = query.filter(FaultRecord.elevator_id == elevator_id)
    if category:
        query = query.filter(FaultRecord.detected_fault == category)
    if severity:
        query = query.filter(FaultRecord.fault_severity == severity)
    if status_filter:
        query = query.filter(FaultRecord.status == status_filter)
    if search:
        p = f"%{search}%"
        query = query.filter(
            (FaultRecord.incident_id.ilike(p)) |
            (FaultRecord.elevator_id.ilike(p)) |
            (FaultRecord.detected_fault.ilike(p)) |
            (FaultRecord.suspected_subsystem.ilike(p))
        )

    records = query.order_by(FaultRecord.timestamp.desc()).limit(limit).all()

    result = []
    for r in records:
        rca = r.root_cause_analysis
        top_cause = ""
        if rca:
            causes = rca.get_causes_list()
            if causes:
                top_cause = causes[0].get("cause", "")

        result.append({
            "id": r.id,
            "incident_id": r.incident_id,
            "elevator_id": r.elevator_id,
            "timestamp": r.timestamp,
            "detected_fault": r.detected_fault,
            "suspected_subsystem": r.suspected_subsystem,
            "top_root_cause": top_cause,
            "severity": r.fault_severity,
            "status": r.status,
            "anomaly_score": r.anomaly_score,
            "is_anomaly": r.is_anomaly,
            "resolution_notes": r.resolution_notes,
            "resolved_at": r.resolved_at
        })
    return result

@router.get("/{incident_id}")
def get_incident_detail(incident_id: str, db: Session = Depends(get_db)):
    fault = db.query(FaultRecord).filter(FaultRecord.incident_id == incident_id).first()
    if not fault:
        raise HTTPException(status_code=404, detail="Incident not found")

    rca = fault.root_cause_analysis
    elevator = fault.elevator

    return {
        "incident_id": fault.incident_id,
        "elevator_id": fault.elevator_id,
        "elevator_name": elevator.name if elevator else "Elevator",
        "building": elevator.building if elevator else "N/A",
        "timestamp": fault.timestamp,
        "detected_fault": fault.detected_fault,
        "suspected_subsystem": fault.suspected_subsystem,
        "fault_severity": fault.fault_severity,
        "status": fault.status,
        "confidence_score": rca.confidence_score if rca else 0.88,
        "anomaly_status": "Anomaly Detected" if fault.is_anomaly else "Normal",
        "anomaly_score": fault.anomaly_score,
        "possible_root_causes": rca.get_causes_list() if rca else [],
        "supporting_evidence": rca.get_evidence_list() if rca else [],
        "recommended_actions": rca.get_actions_list() if rca else [],
        "resolution_notes": fault.resolution_notes,
        "resolved_at": fault.resolved_at
    }

@router.put("/{incident_id}/status")
def update_incident_status(
    incident_id: str,
    status_update: dict,
    db: Session = Depends(get_db)
):
    fault = db.query(FaultRecord).filter(FaultRecord.incident_id == incident_id).first()
    if not fault:
        raise HTTPException(status_code=404, detail="Incident not found")

    new_status = status_update.get("status")
    if new_status in ["Open", "Under Investigation", "Resolved"]:
        fault.status = new_status
        if new_status == "Resolved":
            fault.resolved_at = datetime.now(timezone.utc)
            fault.resolution_notes = status_update.get("notes", "Resolved by maintenance team.")
    db.commit()
    db.refresh(fault)
    return {"message": "Status updated successfully", "incident_id": incident_id, "status": fault.status}
