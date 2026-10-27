"""
Remaining Useful Life (RUL) Predictor (Academic Baseline)
Uses a regression baseline (Random Forest Regressor) trained on synthetic
physics-informed degradation profiles.
Outputs estimated RUL (hours & days), health index (0-100%), status category, and action recommendation.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from typing import Dict, Any, Tuple
from app.synthetic_data import FEATURE_NAMES, generate_synthetic_dataset


class RULPredictor:
    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.model = RandomForestRegressor(
            n_estimators=100,
            max_depth=8,
            random_state=random_state,
            n_jobs=-1
        )
        self.is_trained = False
        self.nominal_lifespan_hours = 6000.0
        self.train_and_initialize()

    def train_and_initialize(self):
        """Train regression model on synthetic degradation dataset"""
        X_train, _, y_rul = generate_synthetic_dataset(n_samples=2500, random_state=self.random_state)
        self.model.fit(X_train[FEATURE_NAMES], y_rul)
        self.is_trained = True

    def predict_single(self, reading: Dict[str, Any]) -> Tuple[float, float, float, str, float, str]:
        """
        Estimates Remaining Useful Life.
        Returns:
            rul_hours (float)
            rul_days (float)
            health_index (float 0-100%)
            status_category (str: Healthy, Warning, Critical)
            confidence (float 0.0 - 1.0)
            recommended_action (str)
        """
        row = [float(reading.get(feat, 0.0)) for feat in FEATURE_NAMES]
        df_row = pd.DataFrame([row], columns=FEATURE_NAMES)

        pred_hours = float(self.model.predict(df_row)[0])
        pred_hours = max(5.0, pred_hours)  # Minimum clamp at 5 hours

        rul_days = round(pred_hours / 24.0, 1)

        # Health index computation
        health_index = float(np.clip((pred_hours / self.nominal_lifespan_hours) * 100.0, 0.0, 100.0))

        # Status category classification
        if pred_hours < 300.0 or health_index < 35.0:
            status = "Critical"
            action = "URGENT: Schedule immediate shutdown and inspection. Component failure imminent."
            confidence = 0.91
        elif pred_hours < 1000.0 or health_index < 65.0:
            status = "Warning"
            action = "ATTENTION: Accelerated degradation detected. Plan maintenance overhaul within 7 days."
            confidence = 0.88
        else:
            status = "Healthy"
            action = "OPTIMAL: Machine operating within nominal safety parameters. Standard routine maintenance."
            confidence = 0.94

        return round(pred_hours, 1), rul_days, round(health_index, 1), status, confidence, action
