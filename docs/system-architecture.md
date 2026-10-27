# System Architecture Specification

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. High-Level Architecture Overview

The system follows a modern multi-tier decoupled microservice architecture:
1. **Frontend Presentation Tier:** React.js Single Page Application (SPA) powered by Vite, Tailwind CSS, and Recharts.
2. **Backend Application & Orchestration Tier:** Node.js + Express REST API handling security, business workflows, telemetry ingestion, alert state machines, and reporting.
3. **Data Persistence Tier:** MongoDB document database utilizing Mongoose schemas, compound indexing, and an automatic embedded fallback engine.
4. **Machine Learning Analytics Tier:** Python FastAPI microservice executing scikit-learn Isolation Forest anomaly scoring, Random Forest RUL regression, and the Z-score explainability engine.

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientLayer ["Client Presentation Layer (Port 5173)"]
        UI["React.js Frontend (Vite + Tailwind CSS)"]
        Charts["Recharts Telemetry Waveforms & Gauges"]
        AuthContext["Auth Context & JWT LocalStorage"]
    end

    subgraph APILayer ["Backend Application Layer (Port 5000)"]
        Router["Express REST API Router"]
        AuthMiddleware["JWT & RBAC Middleware"]
        Controllers["Controllers (Machines, Sensors, Alerts, Analytics)"]
        AlertEngine["Explainable Alert Rule Engine"]
        MLClient["HTTP ML Service Connector (Axios)"]
    end

    subgraph DataLayer ["Data Persistence Layer (Port 27017)"]
        MongoDB[("MongoDB Database\n(Users, Machines, SensorData, Predictions, Alerts)")]
        EmbeddedDB[("Embedded Fallback In-Memory MongoDB")]
    end

    subgraph MLLayer ["Machine Learning Engine Layer (Port 8000)"]
        FastAPI["Python FastAPI Server"]
        IForest["Isolation Forest Anomaly Detector"]
        RULModel["Random Forest Degradation Regressor"]
        Explainer["Z-Score Feature Contribution Explainer"]
    end

    UI -->|"HTTP / REST API (Bearer JWT)"| Router
    Router --> AuthMiddleware
    AuthMiddleware --> Controllers
    Controllers --> AlertEngine
    Controllers -->|"Mongoose ODM"| MongoDB
    MongoDB -.->|"Fallback if offline"| EmbeddedDB
    Controllers -->|"HTTP POST /api/ml/predict-all"| MLClient
    MLClient --> FastAPI
    FastAPI --> IForest
    FastAPI --> RULModel
    FastAPI --> Explainer
    Explainer -->|"Anomaly Score + RUL + Factors"| MLClient
    AlertEngine -->|"Auto-Generated Explainable Alerts"| MongoDB
    Controllers -->|"Aggregated Telemetry & Metrics"| UI
```

---

## 3. End-to-End Telemetry Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor Operator as Factory Technician / Sensor Feed
    participant Frontend as React Dashboard (Port 5173)
    participant Backend as Express API (Port 5000)
    participant DB as MongoDB (Port 27017)
    participant ML as Python FastAPI (Port 8000)

    Operator->>Frontend: Enter Sensor Telemetry / Upload CSV
    Frontend->>Backend: POST /api/sensor-data (with JWT Token)
    Backend->>Backend: Validate Telemetry Fields
    Backend->>DB: Save SensorData Record
    Backend->>ML: POST /api/ml/predict-all (7 Sensor Metrics)
    ML->>ML: Isolation Forest: Compute Anomaly Score
    ML->>ML: Regressor: Estimate RUL (hours & days)
    ML->>ML: Explainer: Calculate Sensor Z-Scores & Root Cause
    ML-->>Backend: Return Unified Prediction JSON
    Backend->>DB: Save Prediction Document
    Backend->>Backend: Alert Engine: Evaluate Thresholds & Deduplicate
    alt Anomaly Score >= 0.55 OR RUL < 1000h
        Backend->>DB: Create Explainable Alert (Severity: Low-Critical)
        Backend->>DB: Update Machine Status (Healthy / Warning / Critical)
    end
    Backend-->>Frontend: HTTP 201 Created (Reading + Prediction + Alert)
    Frontend->>Frontend: Re-render Sensor Trends & Health Gauges
```

---

## 4. Key Architectural Design Decisions

1. **Decoupled Python ML Microservice:**
   - Keeping the machine learning engine in a dedicated Python service allows utilizing native scientific libraries (`scipy`, `scikit-learn`, `pandas`, `numpy`) without binding Node.js to heavy native C++ wrappers.
   - High-performance asynchronous execution with FastAPI and Uvicorn.
2. **Frontend Isolation from ML Service:**
   - The React client **never** communicates directly with Python. All traffic flows through the Node.js backend to enforce authentication, validation, rate limiting, and business logic centrally.
3. **Resilient Dual-Mode Database Architecture:**
   - The application checks the configured `MONGODB_URI`. If an active MongoDB server is detected, it connects immediately. If an external instance is missing, it automatically launches an embedded in-memory MongoDB server via `mongodb-memory-server`. This ensures zero-configuration execution during project evaluations.
4. **Explainable AI (XAI) by Design:**
   - Instead of treating anomaly detection as an opaque black box, the system compares live metrics against nominal Gaussian baselines ($\mu, \sigma$) to quantify individual sensor contributions ($Z$-score), translating mathematical deviations into human-readable industrial diagnostics.
