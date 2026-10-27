# Entity-Relationship (ER) Diagram Specification

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ ALERT : "resolves"
    MACHINE ||--o{ SENSOR_DATA : "generates"
    MACHINE ||--o{ PREDICTION : "evaluated_by"
    MACHINE ||--o{ ALERT : "triggers"
    SENSOR_DATA ||--o| PREDICTION : "produces"
    PREDICTION ||--o| ALERT : "causes"

    USER {
        ObjectId _id PK
        string name
        string email UK "Indexed"
        string password "Bcrypt Hash"
        string role "admin | maintenance"
        string department
        boolean isActive
        date createdAt
        date updatedAt
    }

    MACHINE {
        ObjectId _id PK
        string machineId UK "Indexed, e.g. CNC-MILL-01"
        string name
        string type "CNC Milling | Turbine | Pump | etc"
        string location "Plant bay location"
        string status "healthy | warning | critical (Indexed)"
        float healthIndex "0.0 - 100.0%"
        float currentRulHours "Hours remaining"
        string manufacturer
        string modelNumber
        object specifications "ratedRPM, maxSafeTemp, maxVibration"
        date lastSensorUpdate
        date createdAt
        date updatedAt
    }

    SENSOR_DATA {
        ObjectId _id PK
        string machineId FK "Indexed"
        date timestamp "Indexed (Compound Index)"
        float temperature "Celsius"
        float vibration "mm/s velocity"
        float pressure "Bar"
        float voltage "Volts"
        float current "Amperes"
        float rotational_speed "RPM"
        float operating_hours "Cumulative hours"
        string source "manual | csv_upload | automated_seed"
        date createdAt
    }

    PREDICTION {
        ObjectId _id PK
        string machineId FK "Indexed"
        ObjectId sensorDataId FK "Ref to SensorData"
        boolean isAnomaly
        string anomalyStatus "NORMAL | ANOMALY"
        float anomalyScore "Normalized 0.0 - 1.0"
        float rulHours "Estimated Remaining Useful Life"
        float rulDays "Operating days"
        float healthIndex "Asset integrity 0-100%"
        string statusCategory "Healthy | Warning | Critical"
        float confidence "0.0 - 1.0"
        array contributingFactors "feature, value, z-score, explanation"
        string recommendedAction
        object modelInfo "algorithm, version"
        date timestamp "Indexed (Compound Index)"
        date createdAt
    }

    ALERT {
        ObjectId _id PK
        string machineId FK "Indexed"
        string title
        string severity "Low | Medium | High | Critical (Indexed)"
        string status "Open | Acknowledged | Resolved (Indexed)"
        string reason "Plain language explanation"
        array contributingFactors "Sensor breakdown"
        object metricsSnapshot "Telemetry at trigger time"
        ObjectId predictionId FK "Ref to Prediction"
        ObjectId resolvedBy FK "Ref to User"
        date resolvedAt
        string resolutionNotes
        date timestamp "Indexed (Compound Index)"
        date createdAt
        date updatedAt
    }
```

---

## 2. Database Indexes & Performance Optimization

To ensure query latency remains sub-10ms even as millions of sensor observations accumulate, the following indexes are defined:

| Collection | Indexed Fields | Type | Purpose |
|---|---|---|---|
| `users` | `email: 1` | Unique | Fast user lookup & uniqueness enforcement |
| `machines` | `machineId: 1` | Unique | Primary asset identifier indexing |
| `machines` | `status: 1` | Single | Fast fleet status filtering (Healthy/Warning/Critical) |
| `sensordata` | `{ machineId: 1, timestamp: -1 }` | Compound | Fast chronological retrieval for charts & sparklines |
| `predictions` | `{ machineId: 1, timestamp: -1 }` | Compound | Time-series prediction history and latest inference queries |
| `alerts` | `{ machineId: 1, status: 1, timestamp: -1 }` | Compound | Active alert feeds, deduplication, and resolution tracking |
| `alerts` | `severity: 1` | Single | Priority-based alert filtering |

---

## 3. Data Integrity & Normalization

1. **Foreign Key Integrity:**
   - `machineId` is treated as a natural business key normalized across `machines`, `sensordata`, `predictions`, and `alerts`.
   - `sensorDataId` and `predictionId` store direct `ObjectId` references to enable Mongoose `.populate()` joins when deep auditing is required.
2. **Denormalized Snapshots:**
   - In `Alert`, a `metricsSnapshot` object permanently stores the exact sensor values and model scores present at the instant the alert was triggered. This guarantees historical audit integrity even if subsequent sensor data is archived or trimmed.
