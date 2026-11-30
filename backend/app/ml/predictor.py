"""
Fault Predictor and Anomaly Detector Runtime
Loads trained Isolation Forest and Random Forest Classifier models
and runs real-time inference on operational telemetry.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from app.core.config import settings
from app.ml.dataset_generator import FAULT_CLASSES
from app.ml.model_trainer import FEATURE_COLUMNS, train_and_save_models

class FaultPredictor:
    def __init__(self):
        self.scaler = None
        self.isolation_forest = None
        self.rf_classifier = None
        self.metrics = None
        self._ensure_models_loaded()

    def _ensure_models_loaded(self):
        scaler_path = os.path.join(settings.TRAINED_MODELS_DIR, "scaler.joblib")
        iso_path = os.path.join(settings.TRAINED_MODELS_DIR, "isolation_forest.joblib")
        rf_path = os.path.join(settings.TRAINED_MODELS_DIR, "random_forest.joblib")
        metrics_path = os.path.join(settings.TRAINED_MODELS_DIR, "model_metrics.json")

        if not (os.path.exists(scaler_path) and os.path.exists(iso_path) and os.path.exists(rf_path)):
            print("Models not found in trained_models. Initializing training...")
            self.metrics = train_and_save_models()

        self.scaler = joblib.load(scaler_path)
        self.isolation_forest = joblib.load(iso_path)
        self.rf_classifier = joblib.load(rf_path)

        if os.path.exists(metrics_path):
            with open(metrics_path, "r") as f:
                self.metrics = json.load(f)

    def predict(self, sensor_dict: Dict[str, Any]) -> Dict[str, Any]:
        """Runs inference on a single sensor telemetry dictionary."""
        # Ensure models are loaded
        if self.scaler is None or self.rf_classifier is None:
            self._ensure_models_loaded()

        # Build feature vector
        vector = []
        for col in FEATURE_COLUMNS:
            val = sensor_dict.get(col, 0)
            vector.append(float(val))

        X = np.array([vector])
        X_scaled = self.scaler.transform(X)

        # 1. Isolation Forest Anomaly Detection
        # decision_function: lower score = more anomalous
        raw_anomaly_score = float(self.isolation_forest.decision_function(X_scaled)[0])
        # Invert/normalize score so higher = more abnormal
        normalized_anomaly_score = round(float(np.clip(-raw_anomaly_score + 0.15, 0.0, 1.0)), 4)
        iso_pred = int(self.isolation_forest.predict(X_scaled)[0]) # +1 normal, -1 anomaly
        is_anomaly = (iso_pred == -1) or (normalized_anomaly_score > 0.40)
        anomaly_status = "Anomaly Detected" if is_anomaly else "Normal"

        # 2. Random Forest Classification
        pred_class_idx = int(self.rf_classifier.predict(X_scaled)[0])
        pred_category = FAULT_CLASSES[pred_class_idx]
        
        probabilities = self.rf_classifier.predict_proba(X_scaled)[0]
        confidence = float(probabilities[pred_class_idx])

        # If anomaly is detected but RF said Normal, override or refine
        if is_anomaly and pred_category == "Normal":
            # Find the highest non-normal probability
            alt_idx = int(np.argsort(probabilities)[-2])
            if probabilities[alt_idx] > 0.15:
                pred_category = FAULT_CLASSES[alt_idx]
                confidence = float(probabilities[alt_idx])

        class_prob_dict = {
            FAULT_CLASSES[i]: round(float(prob), 4)
            for i, prob in enumerate(probabilities)
        }

        return {
            "predicted_fault": pred_category,
            "confidence_score": round(confidence, 4),
            "anomaly_status": anomaly_status,
            "anomaly_score": normalized_anomaly_score,
            "is_anomaly": is_anomaly,
            "probabilities": class_prob_dict
        }

    def get_metrics(self) -> Dict[str, Any]:
        if not self.metrics:
            metrics_path = os.path.join(settings.TRAINED_MODELS_DIR, "model_metrics.json")
            if os.path.exists(metrics_path):
                with open(metrics_path, "r") as f:
                    self.metrics = json.load(f)
        return self.metrics or {}

predictor = FaultPredictor()
