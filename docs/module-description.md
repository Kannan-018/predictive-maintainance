# Module Description Document

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Authentication & Role-Based Authorization Module
- **Purpose:** Controls platform security, prevents unauthorized access, and enforces granular role separation.
- **Components:**
  - `authController.js`: Handles `register`, `login`, `getMe`, and `updateProfile`.
  - `auth.js` Middleware: Extracts and validates Bearer JWT tokens; enforces role checks (`admin` vs `maintenance`).
  - `User.js` Model: Enforces bcrypt password hashing (10 salt rounds) and password redaction from JSON responses.
  - `AuthContext.jsx`: Client-side context managing authentication state, token storage, and session recovery.

---

## 2. Machine Asset Management Module
- **Purpose:** Acts as the central registry for industrial equipment, location mapping, and real-time operational status classification.
- **Components:**
  - `machineController.js`: Complete CRUD endpoints with cascade deletion and active alert counters.
  - `Machine.js` Model: Tracks asset metadata, operational specifications (rated RPM, max safe temp), health index (0–100%), and calculated RUL hours.
  - `Machines.jsx` & `MachineDetails.jsx`: User interface featuring status-based filtering, asset registration modal, and deep telemetry diagnostic views.

---

## 3. Sensor Telemetry Ingestion Module
- **Purpose:** Handles the continuous stream of physical condition monitoring metrics.
- **Components:**
  - `sensorDataController.js`: Manages manual telemetry submission and batch CSV file upload using streaming parsers.
  - `SensorData.js` Model: Stores 7 physical variables: Temperature (°C), Vibration (mm/s), Pressure (bar), Voltage (V), Current (A), Rotational Speed (RPM), and Operating Hours.
  - `SensorData.jsx`: Interactive page providing form input, CSV drag-and-drop ingestion with template download, and paginated time-series inspection.

---

## 4. Anomaly Detection & ML Analytics Module
- **Purpose:** Analyzes incoming sensor data to detect subtle deviations from normal baseline operations.
- **Components:**
  - `ml-service/app/models/anomaly_detector.py`: Implements scikit-learn `IsolationForest` configured with an empirical contamination parameter (12%). Transforms raw decision function values into a calibrated normalized anomaly score (0.0 to 1.0).
  - `ml-service/app/models/rul_predictor.py`: Implements a multi-variable `RandomForestRegressor` trained on synthetic physics-informed degradation trajectories. Outputs estimated operational hours remaining until failure.
  - `mlService.js`: Node.js HTTP integration client with an internal rule-based heuristic fallback if the Python service is offline.
  - `Predictions.jsx`: Operational UI displaying prediction timelines and model confidence metrics.

---

## 5. Explainable AI (XAI) & Alert Generation Module
- **Purpose:** Converts raw numerical anomaly scores and low RUL estimates into clear, human-interpretable technical alarms.
- **Components:**
  - `ml-service/app/models/explainer.py`: Calculates feature-wise Z-score deviations ($Z = \frac{x - \mu}{\sigma}$) relative to ISO industrial operational baselines. Identifies the primary physical parameters responsible for abnormal condition (e.g., bearing vibration vs. thermal excursion).
  - `alertService.js`: Business logic engine that evaluates predictions, assigns severity tiers (`Low`, `Medium`, `High`, `Critical`), creates alerts, and dynamically updates machine condition.
  - `Alerts.jsx`: Live incident response feed supporting the 3-stage lifecycle (`Open` $\rightarrow$ `Acknowledged` $\rightarrow$ `Resolved`).

---

## 6. Executive Operations Dashboard & Data Visualization Module
- **Purpose:** Provides plant managers and reliability engineers with high-contrast, real-time visual situational awareness.
- **Components:**
  - `dashboardController.js`: Consolidates multi-table aggregations (counts, status distribution, average RUL, active alerts, recent predictions).
  - `Dashboard.jsx`: Features interactive Recharts multi-line sensor waveforms, donut health distribution, anomaly score timeline, and an on-demand ML diagnostic launcher.

---

## 7. Reporting & Data Export Module
- **Purpose:** Enables historical auditing, compliance verification, and offline telemetry analysis.
- **Components:**
  - `reportController.js`: Generates aggregated summary statistics across custom date intervals and streams CSV exports.
  - `Reports.jsx`: Interactive reporting UI with one-click download buttons for telemetry, alerts, and predictions.
