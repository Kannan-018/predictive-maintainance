"""
Anomaly Detector Model (Academic Baseline)
Uses scikit-learn Isolation Forest trained on synthetic nominal baseline operations.
Returns anomaly status, normalized anomaly score (0.0 - 1.0), and model confidence.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from typing import Dict, Any, Tuple
from app.synthetic_data import FEATURE_NAMES, generate_synthetic_dataset


class AnomalyDetector:
    def __init__(self, contamination: float = 0.15, random_state: int = 42):
        self.contamination = contamination
        self.random_state = random_state
        self.model = IsolationForest(
            n_estimators=100,
            contamination=contamination,
            random_state=random_state,
            n_jobs=-1
        )
        self.is_trained = False
        self.train_and_initialize()

    def train_and_initialize(self):
        """Train Isolation Forest on synthetic dataset"""
        X_train, _, _ = generate_synthetic_dataset(n_samples=2500, random_state=self.random_state)
        self.model.fit(X_train[FEATURE_NAMES])
        self.is_trained = True

    def predict_single(self, reading: Dict[str, Any]) -> Tuple[bool, str, float, float]:
        """
        Analyzes a single sensor reading.
        Returns:
            is_anomaly (bool)
            status (str): "NORMAL" or "ANOMALY"
            anomaly_score (float): 0.0 to 1.0
            confidence (float): 0.0 to 1.0
        """
        row = [float(reading.get(feat, 0.0)) for feat in FEATURE_NAMES]
        df_row = pd.DataFrame([row], columns=FEATURE_NAMES)

        # raw_score is typically between -0.5 (most anomalous) and +0.5 (most normal)
        raw_score = float(self.model.decision_function(df_row)[0])
        raw_pred = int(self.model.predict(df_row)[0])  # 1 for inlier, -1 for outlier

        # Transform raw score to a normalized [0, 1] anomaly score where 0 = normal, 1 = extreme anomaly
        # Typically raw_score in [-0.25, 0.25].
        # We use a calibrated sigmoid / min-max transformation:
        normalized_anomaly = float(1.0 / (1.0 + np.exp(raw_score * 12.0)))
        normalized_anomaly = float(np.clip(normalized_anomaly, 0.0, 1.0))

        # Check threshold
        is_anomaly = bool(raw_pred == -1 or normalized_anomaly >= 0.55)
        status = "ANOMALY" if is_anomaly else "NORMAL"

        # Model prediction confidence based on distance from decision boundary
        confidence = float(np.clip(abs(raw_score) * 4.0 + 0.5, 0.50, 0.98))

        return is_anomaly, status, round(normalized_anomaly, 4), round(confidence, 4)
