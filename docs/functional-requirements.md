# Functional Requirements Specification (FRS)

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Introduction
This system provides an end-to-end industrial IoT condition monitoring platform that ingests machine telemetry, evaluates anomalous behavior using machine learning, estimates Remaining Useful Life (RUL), and triggers explainable maintenance alarms.

---

## 2. Functional Modules & Requirements

### Module 1: User Authentication & Role Management (FR-AUTH)
- **FR-AUTH-01:** The system shall allow users to register an account with Name, Email, Password, Role, and Department.
- **FR-AUTH-02:** Passwords must be hashed using `bcrypt` (10 salt rounds) prior to database persistence.
- **FR-AUTH-03:** The system shall verify credentials on login and issue a signed JSON Web Token (JWT) with a configurable expiration time (default: 7 days).
- **FR-AUTH-04:** The system shall enforce Role-Based Access Control (RBAC) distinguishing between:
  - **Admin:** Full rights including machine creation, asset deletion, technician credential management, and alert oversight.
  - **Maintenance User / Technician:** Telemetry recording, running ML diagnostics, acknowledging alerts, and logging resolution reports.
- **FR-AUTH-05:** The frontend shall maintain session state using JWT stored securely in `localStorage` and provide a one-click logout mechanism that clears all local credentials.

---

### Module 2: Machine Asset Management (FR-MACH)
- **FR-MACH-01:** The system shall allow users to register industrial equipment with properties: `Machine ID`, `Machine Name`, `Type`, `Location`, `Installation Date`, `Manufacturer`, and operational safety thresholds (`ratedRPM`, `maxSafeTemp`, `maxVibration`).
- **FR-MACH-02:** The system shall maintain an active status classification for each machine:
  - `Healthy` (Health Index ≥ 65%, RUL > 1000 hrs, nominal telemetry)
  - `Warning` (Health Index 35%–64%, RUL 300–1000 hrs, elevated vibration or temperature)
  - `Critical` (Health Index < 35%, RUL < 300 hrs, imminent failure condition)
- **FR-MACH-03:** The system shall support querying, searching by keyword/bay, and filtering assets by operational status.
- **FR-MACH-04:** The system shall provide a dedicated **Machine Details View** displaying real-time gauges, 24-hour historical waveform charts, active alerts, and prediction history.
- **FR-MACH-05:** The system shall support cascade deletion of a machine and its associated telemetry, predictions, and alerts (Admin restricted).

---

### Module 3: Sensor Data Ingestion & Time-Series History (FR-SENS)
- **FR-SENS-01:** The system shall accept manual telemetry readings with the following technical fields:
  - `temperature` (°C)
  - `vibration` (mm/s)
  - `pressure` (bar)
  - `voltage` (V)
  - `current` (A)
  - `rotational_speed` (RPM)
  - `operating_hours` (cumulative operating hours)
- **FR-SENS-02:** The system shall support batch CSV file upload with validation of header columns.
- **FR-SENS-03:** The system shall persist chronological telemetry in MongoDB with indexed compound keys (`machineId` and `timestamp`).
- **FR-SENS-04:** Telemetry submission shall automatically trigger the ML inference pipeline to evaluate anomaly status, estimate RUL, and update machine health.

---

### Module 4: Anomaly Detection Engine (FR-ANOM)
- **FR-ANOM-01:** The system shall evaluate sensor telemetry using an **Isolation Forest** model trained on nominal baseline operating envelopes.
- **FR-ANOM-02:** The engine shall return an explicit binary status (`NORMAL` vs `ANOMALY`).
- **FR-ANOM-03:** The engine shall calculate a continuous normalized **Anomaly Score** ranging from `0.0` (optimal) to `1.0` (severe anomaly), with a threshold trigger at `0.55`.
- **FR-ANOM-04:** The system shall compute a statistical confidence score for each inference.
- **FR-ANOM-05:** Predictions shall be saved in MongoDB with bidirectional links to the triggering sensor reading.

---

### Module 5: Remaining Useful Life (RUL) Prediction (FR-RUL)
- **FR-RUL-01:** The system shall forecast Remaining Useful Life using a physics-informed **Random Forest Regression** baseline model.
- **FR-RUL-02:** RUL shall be reported both in operational hours (`rul_hours`) and operational days (`rul_days`).
- **FR-RUL-03:** The system shall derive a continuous **Health Index** percentage (0% to 100%) indicating total asset integrity.
- **FR-RUL-04:** The system shall automatically generate technical recommendations based on predicted lifespan (e.g., immediate emergency shutdown vs. 7-day scheduled overhaul).

---

### Module 6: Explainable Root-Cause Alerts (FR-ALRT)
- **FR-ALRT-01:** The system shall automatically create an incident alarm whenever an anomaly is detected (`score ≥ 0.55`) or RUL drops below critical limits (`< 1000 hrs`).
- **FR-ALRT-02:** Alerts shall be categorized into 4 severity tiers:
  - `Low` (minor parameter drift)
  - `Medium` (early warning state)
  - `High` (accelerated degradation)
  - `Critical` (severe failure hazard)
- **FR-ALRT-03:** Explainability: Every alert shall include an array of **Contributing Sensor Factors** quantifying feature Z-score deviations from nominal baselines and plain-English engineering explanations.
- **FR-ALRT-04:** Alert lifecycle workflow:
  - `Open`: Newly triggered, unacknowledged incident.
  - `Acknowledged`: Maintenance technician assigned and investigating.
  - `Resolved`: Technician logs resolution notes; the system verifies and re-evaluates machine health status.

---

### Module 7: Operations Dashboard & Visualization (FR-DASH)
- **FR-DASH-01:** The dashboard shall render real-time summary KPI counters: Total Machines, Healthy, Warning, Critical, Active Alerts, and Average Fleet RUL.
- **FR-DASH-02:** The dashboard shall display an interactive multi-line sensor waveform chart (Recharts) plotting Temperature, Vibration, and Pressure over time.
- **FR-DASH-03:** The dashboard shall render a health distribution donut chart and an anomaly score area chart.
- **FR-DASH-04:** The dashboard shall provide an **Instant ML Diagnostic Trigger** allowing operators to evaluate any asset on demand.

---

### Module 8: Historical Reporting & CSV Export (FR-REP)
- **FR-REP-01:** The system shall generate comprehensive condition reports filterable by machine and date range.
- **FR-REP-02:** The system shall provide one-click CSV export streaming for:
  - Sensor Telemetry Logs (`.csv`)
  - Incident Alert Logs (`.csv`)
  - Prediction & Inference History (`.csv`)
