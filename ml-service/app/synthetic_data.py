"""
Synthetic Dataset Generator for Predictive Maintenance (Academic Baseline)

Provides reproducible synthetic baseline telemetry simulating industrial rotating
machinery (such as CNC mills, turbines, pumps, and compressors).

Nominal Operating Envelopes:
- Temperature: 45°C - 70°C (Nominal mean: 58°C)
- Vibration: 1.0 - 3.5 mm/s (Nominal mean: 2.1 mm/s)
- Pressure: 4.0 - 6.5 bar (Nominal mean: 5.2 bar)
- Voltage: 380 - 415 V (Nominal mean: 400 V)
- Current: 12 - 25 A (Nominal mean: 18 A)
- Rotational Speed: 1400 - 1800 RPM (Nominal mean: 1500 RPM)
- Operating Hours: 100 - 8000 hours
"""

import numpy as np
import pandas as pd
from typing import Tuple, Dict

FEATURE_NAMES = [
    "temperature",
    "vibration",
    "pressure",
    "voltage",
    "current",
    "rotational_speed",
    "operating_hours"
]

NOMINAL_BASELINE_STATS: Dict[str, Dict[str, float]] = {
    "temperature": {"mean": 58.0, "std": 5.0, "warning": 75.0, "critical": 90.0},
    "vibration": {"mean": 2.2, "std": 0.4, "warning": 4.5, "critical": 7.0},
    "pressure": {"mean": 5.2, "std": 0.35, "warning_low": 4.0, "warning_high": 6.8, "critical_low": 3.0, "critical_high": 8.0},
    "voltage": {"mean": 400.0, "std": 6.0, "warning_low": 375.0, "warning_high": 425.0, "critical_low": 360.0, "critical_high": 440.0},
    "current": {"mean": 18.0, "std": 2.0, "warning": 26.0, "critical": 32.0},
    "rotational_speed": {"mean": 1500.0, "std": 35.0, "warning_low": 1350.0, "warning_high": 1650.0, "critical_low": 1200.0, "critical_high": 1800.0},
    "operating_hours": {"mean": 2500.0, "std": 1200.0, "max_life": 6000.0}
}


def generate_synthetic_dataset(n_samples: int = 3000, random_state: int = 42) -> Tuple[pd.DataFrame, pd.Series, pd.Series]:
    """
    Generates a realistic synthetic dataset for anomaly detection and RUL estimation.
    Returns:
        X: DataFrame of sensor readings
        y_anomaly: Series indicating anomaly (1 = anomaly, 0 = normal)
        y_rul: Series with simulated ground-truth Remaining Useful Life in hours
    """
    np.random.seed(random_state)
    
    # 80% Normal operating condition
    n_normal = int(n_samples * 0.80)
    # 12% Degrading / Warning state
    n_warning = int(n_samples * 0.12)
    # 8% Critical failure state
    n_critical = n_samples - n_normal - n_warning

    records = []
    anomaly_labels = []
    rul_targets = []

    # 1. Normal operating regime
    for _ in range(n_normal):
        op_hours = np.random.uniform(50, 3500)
        temp = np.random.normal(58.0, 4.0)
        vib = np.random.normal(2.1, 0.35)
        press = np.random.normal(5.2, 0.3)
        volt = np.random.normal(400.0, 4.5)
        curr = np.random.normal(18.0, 1.5)
        rpm = np.random.normal(1500.0, 25.0)

        # RUL estimation based on nominal design life of 6000 hours
        expected_remaining = max(1500.0, 6000.0 - op_hours + np.random.normal(0, 80))
        
        records.append([temp, vib, press, volt, curr, rpm, op_hours])
        anomaly_labels.append(0)
        rul_targets.append(expected_remaining)

    # 2. Warning regime (incipient bearing wear, heat buildup, motor stress)
    for _ in range(n_warning):
        op_hours = np.random.uniform(3200, 5200)
        temp = np.random.normal(76.0, 3.5)
        vib = np.random.normal(4.8, 0.5)
        press = np.random.normal(4.4, 0.4)
        volt = np.random.normal(395.0, 6.0)
        curr = np.random.normal(25.5, 2.0)
        rpm = np.random.normal(1460.0, 40.0)

        expected_remaining = max(350.0, 6000.0 - op_hours - 300.0 + np.random.normal(0, 50))
        
        records.append([temp, vib, press, volt, curr, rpm, op_hours])
        # Considered mild anomaly
        anomaly_labels.append(1)
        rul_targets.append(expected_remaining)

    # 3. Critical regime (severe imbalance, thermal runaway, electrical breakdown)
    for _ in range(n_critical):
        op_hours = np.random.uniform(4800, 5950)
        temp = np.random.normal(94.0, 4.5)
        vib = np.random.normal(7.8, 0.8)
        press = np.random.normal(3.2, 0.5)
        volt = np.random.normal(372.0, 8.0)
        curr = np.random.normal(33.0, 2.5)
        rpm = np.random.normal(1320.0, 60.0)

        expected_remaining = max(10.0, 6000.0 - op_hours - 800.0 + np.random.normal(0, 20))
        
        records.append([temp, vib, press, volt, curr, rpm, op_hours])
        anomaly_labels.append(1)
        rul_targets.append(expected_remaining)

    df = pd.DataFrame(records, columns=FEATURE_NAMES)
    s_anomaly = pd.Series(anomaly_labels, name="is_anomaly")
    s_rul = pd.Series(rul_targets, name="rul_hours")

    # Shuffle
    idx = np.random.permutation(len(df))
    return df.iloc[idx].reset_index(drop=True), s_anomaly.iloc[idx].reset_index(drop=True), s_rul.iloc[idx].reset_index(drop=True)
