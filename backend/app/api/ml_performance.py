from fastapi import APIRouter, BackgroundTasks
from app.ml.predictor import predictor
from app.ml.model_trainer import train_and_save_models

router = APIRouter(prefix="/ml", tags=["AI Model Performance"])

@router.get("/metrics")
def get_model_evaluation_metrics():
    metrics = predictor.get_metrics()
    if not metrics:
        metrics = train_and_save_models()
    return metrics

@router.post("/retrain")
def trigger_model_retrain(background_tasks: BackgroundTasks):
    # Retrain synchronously or via background task
    new_metrics = train_and_save_models()
    # Refresh predictor runtime models
    predictor._ensure_models_loaded()
    return {
        "message": "AI models retrained successfully on synthetic dataset",
        "new_metrics": new_metrics["overall"]
    }
