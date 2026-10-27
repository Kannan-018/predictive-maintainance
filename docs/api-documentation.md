# REST API Documentation Specification

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

**Base URL (Backend):** `http://localhost:5000/api`  
**Base URL (Python ML Service):** `http://localhost:8000`

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1 Register User
- **Method:** `POST`
- **Path:** `/api/auth/register`
- **Access:** Public
- **Request Body:**
```json
{
  "name": "Alex Rivera",
  "email": "tech@factory.com",
  "password": "Password@123",
  "role": "maintenance",
  "department": "Predictive Maintenance"
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65b2f8a1...",
    "name": "Alex Rivera",
    "email": "tech@factory.com",
    "role": "maintenance",
    "department": "Predictive Maintenance"
  }
}
```

### 1.2 User Login
- **Method:** `POST`
- **Path:** `/api/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "email": "admin@factory.com",
  "password": "Admin@123"
}
```
- **Response (200 OK):** Returns JWT token and user profile object.

### 1.3 Get Current User Profile
- **Method:** `GET`
- **Path:** `/api/auth/me`
- **Access:** Private (Bearer Token)
- **Response (200 OK):** Returns full user details.

---

## 2. Machine Asset Endpoints (`/api/machines`)

### 2.1 List All Machines
- **Method:** `GET`
- **Path:** `/api/machines`
- **Query Parameters:** `status` (`healthy`|`warning`|`critical`), `search` (keyword)
- **Access:** Private
- **Response (200 OK):**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "machineId": "CNC-MILL-01",
      "name": "Haas VF-4SS CNC Milling Center",
      "type": "CNC Milling",
      "location": "Bay 3 - Precision Machining Cell",
      "status": "healthy",
      "healthIndex": 96.5,
      "currentRulHours": 5200.0,
      "activeAlertCount": 0
    }
  ]
}
```

### 2.2 Get Machine Details by ID
- **Method:** `GET`
- **Path:** `/api/machines/:machineId`
- **Access:** Private
- **Response (200 OK):** Returns machine metadata, latest sensor reading, latest prediction, active alerts, and 24 historical data points.

### 2.3 Create New Machine
- **Method:** `POST`
- **Path:** `/api/machines`
- **Access:** Private
- **Request Body:**
```json
{
  "machineId": "TURB-GEN-07",
  "name": "Industrial Gas Turbine Generator",
  "type": "Turbine Generator",
  "location": "Power Hall 2",
  "manufacturer": "Siemens",
  "specifications": { "ratedRPM": 9000, "ratedVoltage": 415, "maxSafeTemp": 105, "maxVibration": 6.0 }
}
```

### 2.4 Delete Machine
- **Method:** `DELETE`
- **Path:** `/api/machines/:machineId`
- **Access:** Private (Admin Role Required)

---

## 3. Sensor Data Endpoints (`/api/sensor-data`)

### 3.1 Record Single Sensor Reading & Trigger ML
- **Method:** `POST`
- **Path:** `/api/sensor-data`
- **Access:** Private
- **Request Body:**
```json
{
  "machineId": "HYDR-PUMP-02",
  "temperature": 94.2,
  "vibration": 7.85,
  "pressure": 3.15,
  "voltage": 372.0,
  "current": 33.2,
  "rotational_speed": 1315,
  "operating_hours": 5680
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "Sensor reading recorded and diagnostic computed.",
  "data": {
    "sensorReading": { "_id": "...", "machineId": "HYDR-PUMP-02", "temperature": 94.2 },
    "prediction": {
      "isAnomaly": true,
      "anomalyStatus": "ANOMALY",
      "anomalyScore": 0.892,
      "rulHours": 46.5,
      "statusCategory": "Critical"
    },
    "triggeredAlert": {
      "title": "Abnormal VIBRATION, TEMPERATURE Detected",
      "severity": "Critical",
      "status": "Open"
    }
  }
}
```

### 3.2 Upload Batch Sensor Telemetry CSV
- **Method:** `POST`
- **Path:** `/api/sensor-data/upload-csv`
- **Access:** Private
- **Form Data:** `file` (`.csv`)

### 3.3 Get Historical Sensor Readings
- **Method:** `GET`
- **Path:** `/api/sensor-data?machineId=CNC-MILL-01&page=1&limit=25`
- **Access:** Private

---

## 4. Analytics & Diagnostics Endpoints (`/api/analytics`)

### 4.1 Trigger Instant ML Diagnostic
- **Method:** `POST`
- **Path:** `/api/analytics/diagnose`
- **Access:** Private
- **Request Body:**
```json
{
  "machineId": "TURB-GEN-04"
}
```
- **Response (200 OK):** Returns prediction record, explainability factors, and alert status.

### 4.2 Get Predictions Feed
- **Method:** `GET`
- **Path:** `/api/analytics/predictions?isAnomaly=true&limit=30`
- **Access:** Private

### 4.3 Get Model Metadata
- **Method:** `GET`
- **Path:** `/api/analytics/model-info`
- **Access:** Private

---

## 5. Alerts Endpoints (`/api/alerts`)

### 5.1 Get Filtered Alerts
- **Method:** `GET`
- **Path:** `/api/alerts?status=Open&severity=Critical`
- **Access:** Private

### 5.2 Update Alert Status (Workflow)
- **Method:** `PUT`
- **Path:** `/api/alerts/:id/status`
- **Access:** Private
- **Request Body:**
```json
{
  "status": "Resolved",
  "resolutionNotes": "Replaced hydraulic seal and refilled fluid. Normal pressure restored."
}
```

---

## 6. Dashboard & Reporting Endpoints

### 6.1 Get Dashboard Consolidated Statistics
- **Method:** `GET`
- **Path:** `/api/dashboard/stats`
- **Access:** Private

### 6.2 Export Data to CSV
- **Method:** `GET`
- **Path:** `/api/reports/export-csv?type=sensor-data&machineId=CNC-MILL-01`
- **Access:** Private
- **Response:** CSV File Stream (`Content-Type: text/csv`)

---

## 7. Python FastAPI Service Endpoints (Internal: Port 8000)

| Endpoint | Method | Input | Output | Description |
|---|---|---|---|---|
| `/health` | `GET` | None | `{ status, models_loaded }` | Liveness health check |
| `/api/ml/detect-anomaly` | `POST` | `SensorReading` | `AnomalyResponse` | Isolation Forest scoring |
| `/api/ml/predict-rul` | `POST` | `SensorReading` | `RULResponse` | Random Forest regression |
| `/api/ml/predict-all` | `POST` | `SensorReading` | `UnifiedPredictionResponse` | Full unified diagnostic |
| `/api/ml/model-info` | `GET` | None | Metadata dict | Algorithm hyperparameters |
