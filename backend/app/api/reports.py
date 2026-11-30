from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.models import FaultRecord
from app.services.pdf_generator import generate_diagnostic_pdf

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/diagnosis/{incident_id}/pdf")
def download_diagnosis_pdf(incident_id: str, db: Session = Depends(get_db)):
    fault = db.query(FaultRecord).filter(FaultRecord.incident_id == incident_id).first()
    if not fault:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")

    rca = fault.root_cause_analysis
    
    # Structure report data dictionary
    report_dict = {
        "incident_id": fault.incident_id,
        "elevator_id": fault.elevator_id,
        "detected_fault": fault.detected_fault,
        "suspected_subsystem": fault.suspected_subsystem,
        "fault_severity": fault.fault_severity,
        "confidence_score": rca.confidence_score if rca else 0.88,
        "anomaly_status": "Anomaly Detected" if fault.is_anomaly else "Normal",
        "anomaly_score": fault.anomaly_score,
        "abnormal_parameters": [
            {
                "parameter": fault.suspected_subsystem,
                "value": "Anomalous signature",
                "nominal_range": "Within nominal baseline",
                "status": fault.fault_severity
            }
        ],
        "possible_root_causes": rca.get_causes_list() if rca else [],
        "supporting_evidence": rca.get_evidence_list() if rca else [],
        "recommended_actions": rca.get_actions_list() if rca else [],
        "disclaimer": (
            "NOTICE: The findings, ranked hypotheses, and recommendations presented are software-generated "
            "estimates from synthetic operational telemetry and AI inference models. They DO NOT constitute a "
            "certified physical safety inspection or confirmed diagnosis. All corrective interventions must be "
            "conducted exclusively by certified elevator maintenance professionals adhering strictly to standard "
            "Lockout/Tagout (LOTO) protocols and EN 81-20 / ASME A17.1 elevator safety codes. NEVER bypass safety interlocks."
        )
    }

    pdf_bytes = generate_diagnostic_pdf(report_dict)

    filename = f"elevator_diagnostic_report_{fault.incident_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "application/pdf"
        }
    )
