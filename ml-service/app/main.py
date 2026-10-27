"""
FastAPI Predictive Maintenance ML & Analytics Service
Exposes REST endpoints for Anomaly Detection (Isolation Forest),
RUL Prediction (Degradation Regressor), and Explainability.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import os

from app.schemas import (
    SensorReading,
    BatchSensorReading,
    AnomalyResponse,
    RULResponse,
    UnifiedPredictionResponse
)
from app.models.anomaly_detector import AnomalyDetector
from app.models.rul_predictor import RULPredictor
from app.models.explainer import SensorExplainer

app = FastAPI(
    title="Predictive Maintenance Analytics API",
    description="Academic baseline ML service providing Isolation Forest Anomaly Detection, RUL Estimation, and Feature Explainability.",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models
print("Initializing Machine Learning models...")
anomaly_detector = AnomalyDetector(contamination=0.12, random_state=42)
rul_predictor = RULPredictor(random_state=42)
sensor_explainer = SensorExplainer()
print("ML models initialized successfully.")


@app.get("/")
def root():
    return {
        "service": "Predictive Maintenance Analytics Engine",
        "status": "online",
        "version": "1.0.0",
        "documentation": "/docs",
        "disclaimer": "Academic Demonstration Baseline Model (Synthetic/Calibrated Data)"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "models_loaded": {
            "anomaly_detector": anomaly_detector.is_trained,
            "rul_predictor": rul_predictor.is_trained,
            "sensor_explainer": True
        },
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }


@app.get("/api/ml/model-info")
def model_information():
    return {
        "anomaly_detection": {
            "algorithm": "Isolation Forest (scikit-learn)",
            "n_estimators": 100,
            "contamination": 0.12,
            "output": "Anomaly Status (NORMAL/ANOMALY), Normalized Score [0, 1], Confidence"
        },
        "rul_prediction": {
            "algorithm": "Random Forest Regressor (scikit-learn)",
            "target": "Remaining Useful Life (Operating Hours & Days)",
            "health_index": "0% (Failed) to 100% (Optimal)",
            "output": "rul_hours, rul_days, health_index, status_category"
        },
        "explainability": {
            "methodology": "Z-score Deviation Analysis against ISO Industrial Nominal Envelopes",
            "features_analyzed": [
                "temperature", "vibration", "pressure", "voltage", "current", "rotational_speed"
            ]
        },
        "academic_disclosure": "Trained on calibrated synthetic industrial telemetry representing typical rotational equipment dynamics."
    }


@app.post("/api/ml/detect-anomaly", response_model=AnomalyResponse)
def detect_anomaly(reading: SensorReading):
    try:
        data = reading.dict()
        is_anom, status, score, conf = anomaly_detector.predict_single(data)
        factors = sensor_explainer.explain(data)

        return AnomalyResponse(
            machine_id=reading.machine_id or "UNKNOWN",
            is_anomaly=is_anom,
            anomaly_status=status,
            anomaly_score=score,
            confidence=conf,
            contributing_factors=factors,
            timestamp=reading.timestamp or datetime.utcnow().isoformat() + "Z"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anomaly detection error: {str(e)}")


@app.post("/api/ml/predict-rul", response_model=RULResponse)
def predict_rul(reading: SensorReading):
    try:
        data = reading.dict()
        rul_h, rul_d, health_idx, status, conf, action = rul_predictor.predict_single(data)

        return RULResponse(
            machine_id=reading.machine_id or "UNKNOWN",
            rul_hours=rul_h,
            rul_days=rul_d,
            health_index=health_idx,
            status_category=status,
            confidence=conf,
            recommended_action=action,
            timestamp=reading.timestamp or datetime.utcnow().isoformat() + "Z"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RUL prediction error: {str(e)}")


@app.post("/api/ml/predict-all", response_model=UnifiedPredictionResponse)
def predict_all(reading: SensorReading):
    try:
        data = reading.dict()
        is_anom, anom_status, anom_score, anom_conf = anomaly_detector.predict_single(data)
        rul_h, rul_d, health_idx, rul_status, rul_conf, action = rul_predictor.predict_single(data)
        factors = sensor_explainer.explain(data)

        # Unified confidence
        combined_confidence = round((anom_conf + rul_conf) / 2.0, 3)

        return UnifiedPredictionResponse(
            machine_id=reading.machine_id or "UNKNOWN",
            is_anomaly=is_anom,
            anomaly_status=anom_status,
            anomaly_score=anom_score,
            rul_hours=rul_h,
            rul_days=rul_d,
            health_index=health_idx,
            status_category=rul_status,
            confidence=combined_confidence,
            contributing_factors=factors,
            recommended_action=action,
            model_info={
                "anomaly_model": "IsolationForest-v1",
                "rul_model": "RandomForestRegressor-v1",
                "features_monitored": 7
            },
            timestamp=reading.timestamp or datetime.utcnow().isoformat() + "Z"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unified prediction error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("app.main:app", host=host, port=port, reload=True)
