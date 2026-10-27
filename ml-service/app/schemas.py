from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class SensorReading(BaseModel):
    machine_id: Optional[str] = "UNKNOWN"
    temperature: float = Field(..., description="Temperature in Celsius")
    vibration: float = Field(..., description="Vibration amplitude in mm/s")
    pressure: float = Field(..., description="Pressure in Bar")
    voltage: float = Field(..., description="Voltage in Volts")
    current: float = Field(..., description="Current in Amperes")
    rotational_speed: float = Field(..., description="Rotational speed in RPM")
    operating_hours: float = Field(..., description="Cumulative operating hours")
    timestamp: Optional[str] = None


class BatchSensorReading(BaseModel):
    machine_id: str
    readings: List[SensorReading]


class ContributingFactor(BaseModel):
    feature: str
    value: float
    baseline_mean: float
    deviation_score: float  # z-score or percentage deviation
    severity: str           # Normal, Minor, Moderate, Critical
    explanation: str


class AnomalyResponse(BaseModel):
    machine_id: str
    is_anomaly: bool
    anomaly_status: str       # "NORMAL" or "ANOMALY"
    anomaly_score: float      # Normalized 0.0 (perfectly normal) to 1.0 (extreme anomaly)
    confidence: float         # 0.0 to 1.0
    contributing_factors: List[ContributingFactor]
    timestamp: Optional[str] = None
    model_type: str = "IsolationForest-AcademicBaseline"


class RULResponse(BaseModel):
    machine_id: str
    rul_hours: float
    rul_days: float
    confidence: float
    health_index: float       # 0.0 (failed) to 100.0 (brand new)
    status_category: str      # "Healthy", "Warning", "Critical"
    recommended_action: str
    timestamp: Optional[str] = None
    model_type: str = "DegradationRegression-AcademicBaseline"


class UnifiedPredictionResponse(BaseModel):
    machine_id: str
    is_anomaly: bool
    anomaly_status: str
    anomaly_score: float
    rul_hours: float
    rul_days: float
    health_index: float
    status_category: str
    confidence: float
    contributing_factors: List[ContributingFactor]
    recommended_action: str
    model_info: Dict[str, Any]
    timestamp: Optional[str] = None
