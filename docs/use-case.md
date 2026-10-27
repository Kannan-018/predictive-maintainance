# Use Case Specification & Diagram

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Actors

| Actor | Description | Privileges |
|---|---|---|
| **System Administrator** | Plant Director or Operations Lead | Full administrative permissions: Machine creation, asset deletion, user role administration, global telemetry auditing, export reports. |
| **Maintenance Technician** | Field Reliability Engineer / Technician | Daily condition monitoring: Telemetry entry, CSV batch ingestion, running ML diagnostics, acknowledging alarms, logging maintenance resolution notes. |
| **IoT Sensor Feed / Telemetry API** | Automated sensor acquisition system | Automated continuous data feed via REST API endpoints. |

---

## 2. Use Case Diagram

```mermaid
flowchart LR
    Admin["System Administrator"]
    Tech["Maintenance Technician"]
    SensorSystem["IoT Sensor Client"]

    subgraph Authentication ["Authentication & Access"]
        UC1["UC-01: User Login & JWT Auth"]
        UC2["UC-02: Register User Account"]
        UC3["UC-03: Manage Profile & Security"]
    end

    subgraph AssetManagement ["Asset Management"]
        UC4["UC-04: Register Machine Asset"]
        UC5["UC-05: View Machine Catalog & Details"]
        UC6["UC-06: Edit / Delete Machine Asset"]
    end

    subgraph TelemetryModule ["Telemetry & Diagnostics"]
        UC7["UC-07: Ingest Manual Sensor Reading"]
        UC8["UC-08: Batch Ingest CSV Telemetry"]
        UC9["UC-09: Run Instant ML Health Diagnostic"]
    end

    subgraph IncidentManagement ["Alarms & Reports"]
        UC10["UC-10: View Explainable Alerts"]
        UC11["UC-11: Acknowledge & Resolve Alert"]
        UC12["UC-12: Generate & Export CSV Reports"]
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12

    Tech --> UC1
    Tech --> UC3
    Tech --> UC5
    Tech --> UC7
    Tech --> UC8
    Tech --> UC9
    Tech --> UC10
    Tech --> UC11
    Tech --> UC12

    SensorSystem --> UC7
    SensorSystem --> UC8
```

---

## 3. Detailed Use Case Descriptions

### UC-07: Ingest Manual Sensor Reading & Compute ML Diagnostics
- **Primary Actor:** Maintenance Technician / Plant Operator
- **Preconditions:** User is authenticated with a valid JWT token. Target machine is registered in the database.
- **Main Success Scenario:**
  1. Operator navigates to the **Sensor Data** page and selects the target machine ID.
  2. Operator inputs physical sensor values: Temperature (°C), Vibration (mm/s), Pressure (bar), Voltage (V), Current (A), Rotational Speed (RPM), and Operating Hours.
  3. System validates that inputs are positive numeric values within physical ranges.
  4. Backend persists the reading in the `SensorData` collection.
  5. Backend transmits the payload to Python FastAPI `/api/ml/predict-all`.
  6. ML Engine executes Isolation Forest anomaly scoring and Random Forest RUL estimation.
  7. ML Engine computes Z-score feature deviations to determine top contributing sensor factors.
  8. Backend saves the prediction in the `Prediction` collection.
  9. If anomaly score $\ge 0.55$ or RUL $< 1000$ hrs, an explainable alert is automatically generated, and the machine's status updates (`warning` or `critical`).
  10. Dashboard and live telemetry charts immediately update with the new reading.
- **Postconditions:** Chronological sensor record saved, prediction logged, alert registered (if anomalous), machine health recalculated.

---

### UC-11: Acknowledge & Resolve Explainable Alert
- **Primary Actor:** Maintenance Technician
- **Preconditions:** An alert is present in the `Open` or `Acknowledged` state.
- **Main Success Scenario:**
  1. Technician opens the **Explainable Alerts** feed.
  2. Technician reviews the alert title, severity tier, and contributing sensor factors.
  3. Technician clicks **Acknowledge**, changing status from `Open` to `Acknowledged`.
  4. Technician performs on-site inspection or component repair.
  5. Technician clicks **Resolve**, enters mandatory technical resolution notes (e.g., "Replaced motor drive belt; verified nominal vibration at 2.1 mm/s").
  6. Backend updates the alert to `Resolved`, timestamps `resolvedAt`, and records `resolvedBy`.
  7. System checks if any remaining active critical or warning alerts exist for this machine; if none, it updates the machine status back to `healthy`.
- **Postconditions:** Alert resolved, audit trail recorded, machine operational state recovered.
