"""
AI Model Trainer for Elevator Fault Detection & Isolation
Trains Isolation Forest (Anomaly Detection) and Random Forest Classifier (Fault Classification).
Saves trained models and comprehensive evaluation metrics.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report
)

from app.core.config import settings
from app.ml.dataset_generator import FAULT_CLASSES, generate_elevator_dataset

FEATURE_COLUMNS = [
    "motor_temperature",
    "vibration_level",
    "door_closing_time",
    "door_sensor_status",
    "power_supply_voltage",
    "floor_position",
    "movement_status",
    "brake_status",
    "communication_status",
    "position_sensor_status"
]

def train_and_save_models():
    dataset_path = os.path.join(settings.DATASETS_DIR, "synthetic_elevator_data.csv")
    if not os.path.exists(dataset_path):
        print("Dataset not found. Generating 12,000 synthetic records...")
        df = generate_elevator_dataset(num_records=12000, save_path=dataset_path)
    else:
        df = pd.read_csv(dataset_path)

    X = df[FEATURE_COLUMNS].copy()
    y = df["fault_label"].copy()

    # Train/Test Split (80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    # Standard Scaler
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # MODEL 1: Isolation Forest for Anomaly Detection
    # Train on normal baseline data
    normal_mask_train = (y_train == 0)
    X_train_normal = X_train_scaled[normal_mask_train]
    
    print("Training Isolation Forest Anomaly Detector...")
    isolation_forest = IsolationForest(
        n_estimators=150,
        contamination=0.08,
        random_state=42,
        n_jobs=-1
    )
    isolation_forest.fit(X_train_normal)

    # Evaluate Isolation Forest on test set
    iso_preds = isolation_forest.predict(X_test_scaled) # +1 normal, -1 anomaly
    # Map +1 to Normal, -1 to Anomaly
    iso_anomalies_detected = int(np.sum(iso_preds == -1))
    iso_normals_detected = int(np.sum(iso_preds == 1))

    # MODEL 2: Random Forest Classifier for 10 Fault Categories
    print("Training Random Forest Fault Classifier...")
    rf_classifier = RandomForestClassifier(
        n_estimators=180,
        max_depth=16,
        min_samples_split=3,
        random_state=42,
        n_jobs=-1
    )
    rf_classifier.fit(X_train_scaled, y_train)

    # Evaluation
    y_pred = rf_classifier.predict(X_test_scaled)
    y_pred_proba = rf_classifier.predict_proba(X_test_scaled)

    acc = accuracy_score(y_test, y_pred)
    prec_weighted = precision_score(y_test, y_pred, average="weighted", zero_division=0)
    rec_weighted = recall_score(y_test, y_pred, average="weighted", zero_division=0)
    f1_weighted = f1_score(y_test, y_pred, average="weighted", zero_division=0)

    prec_macro = precision_score(y_test, y_pred, average="macro", zero_division=0)
    rec_macro = recall_score(y_test, y_pred, average="macro", zero_division=0)
    f1_macro = f1_score(y_test, y_pred, average="macro", zero_division=0)

    cm = confusion_matrix(y_test, y_pred).tolist()
    clf_report = classification_report(y_test, y_pred, target_names=FAULT_CLASSES, output_dict=True)

    # Feature Importances
    importances = rf_classifier.feature_importances_.tolist()
    feature_importance_list = [
        {"feature": col, "importance": round(imp * 100, 2)}
        for col, imp in sorted(zip(FEATURE_COLUMNS, importances), key=lambda x: x[1], reverse=True)
    ]

    metrics = {
        "dataset_size": len(df),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "classes": FAULT_CLASSES,
        "overall": {
            "accuracy": round(acc * 100, 2),
            "precision": round(prec_weighted * 100, 2),
            "recall": round(rec_weighted * 100, 2),
            "f1_score": round(f1_weighted * 100, 2),
            "macro_precision": round(prec_macro * 100, 2),
            "macro_recall": round(rec_macro * 100, 2),
            "macro_f1": round(f1_macro * 100, 2)
        },
        "isolation_forest": {
            "total_test_samples": len(X_test),
            "anomalies_detected": iso_anomalies_detected,
            "normals_detected": iso_normals_detected,
            "contamination_parameter": 0.08
        },
        "feature_importances": feature_importance_list,
        "confusion_matrix": cm,
        "class_breakdown": {
            cls_name: {
                "precision": round(clf_report[cls_name]["precision"] * 100, 2),
                "recall": round(clf_report[cls_name]["recall"] * 100, 2),
                "f1_score": round(clf_report[cls_name]["f1-score"] * 100, 2),
                "support": clf_report[cls_name]["support"]
            }
            for cls_name in FAULT_CLASSES if cls_name in clf_report
        },
        "disclaimer": (
            "NOTICE: These evaluation metrics reflect performance exclusively on synthetic, "
            "simulated operational telemetry. High classification metrics on synthetic distributions "
            "do not certify real-world physical diagnostic accuracy or safety integrity level (SIL)."
        )
    }

    # Save artifacts to trained_models
    scaler_path = os.path.join(settings.TRAINED_MODELS_DIR, "scaler.joblib")
    iso_path = os.path.join(settings.TRAINED_MODELS_DIR, "isolation_forest.joblib")
    rf_path = os.path.join(settings.TRAINED_MODELS_DIR, "random_forest.joblib")
    metrics_path = os.path.join(settings.TRAINED_MODELS_DIR, "model_metrics.json")

    joblib.dump(scaler, scaler_path)
    joblib.dump(isolation_forest, iso_path)
    joblib.dump(rf_classifier, rf_path)

    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)

    print("All models and evaluation metrics successfully saved to:", settings.TRAINED_MODELS_DIR)
    return metrics

if __name__ == "__main__":
    train_and_save_models()
