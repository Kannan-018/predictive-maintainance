# Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts

An end-to-end industrial IoT condition monitoring and predictive maintenance platform built with the **MERN Stack** (MongoDB, Express, React, Node.js) and a **Python FastAPI Machine Learning Microservice**.

---

## 🏭 System Architecture

```mermaid
flowchart TD
    Client["React.js Frontend (Vite + Tailwind CSS + Recharts)\nPort 5173"]
    Backend["Node.js + Express REST API\n(JWT, Bcrypt, Multer, Mongoose)\nPort 5000"]
    Database[("MongoDB Database\n(Dual-Mode: Local / Embedded In-Memory)\nPort 27017")]
    MLService["Python FastAPI ML Service\n(Isolation Forest, Baseline RUL Regressor, Explainer)\nPort 8000"]

    Client -->|"HTTP / REST API (JWT Auth)"| Backend
    Backend -->|"Mongoose ODM"| Database
    Backend -->|"HTTP POST /api/ml/predict-all"| MLService
    MLService -->|"Anomaly Score + RUL + Explainability"| Backend
    Backend -->|"Auto Alert Generation & Saved State"| Database
    Backend -->|"Real-Time Analytics & Machine Health"| Client
```

---

## 🌟 Core Features

1. **User Authentication & RBAC:**
   - JWT authentication with bcrypt password hashing (10 salt rounds).
   - Role separation: **Admin** (Asset & user management) vs **Maintenance Technician** (Operational telemetry & alert resolution).
2. **Machine Asset Management:**
   - Register, search, filter, edit, and delete industrial machines.
   - Real-time **Health Index (0–100%)** and **RUL calculation**.
   - Dedicated Machine Details page with live gauges and 24h historical waveforms.
3. **Sensor Telemetry Ingestion:**
   - Manual sensor data entry with physical validation.
   - Batch CSV file upload with streaming parser and downloadable template.
   - 7 monitored variables: Temperature, Vibration, Pressure, Voltage, Current, RPM, and Operating Hours.
4. **Machine Learning Anomaly Detection:**
   - **Isolation Forest** model returning binary status (`NORMAL` / `ANOMALY`) and normalized score (`0.0` to `1.0`).
   - Threshold-based detection (`score ≥ 0.55`).
5. **Remaining Useful Life (RUL) Prediction:**
   - Physics-informed **Random Forest Regression** baseline predicting operating hours and days remaining until component overhaul.
6. **Explainable AI (XAI) Alarms:**
   - Z-score deviation analysis ($Z = \frac{x - \mu}{\sigma}$) against ISO baseline operating envelopes.
   - Human-readable root-cause explanations (e.g., thermal runaway vs. bearing vibration).
   - 3-stage incident lifecycle workflow: `Open` $\rightarrow$ `Acknowledged` $\rightarrow$ `Resolved`.
7. **Executive Operations Dashboard:**
   - Real-time KPI summary cards.
   - Recharts multi-line sensor waveforms, health distribution donut, and anomaly score timeline.
   - Instant ML diagnostic trigger for on-demand asset evaluation.
8. **Reporting & Historical CSV Export:**
   - Date and machine filtered summary reports.
   - One-click CSV export downloads for sensor data, alerts, and predictions.

---

## 📂 Project Directory Structure

```text
PREDICTIVE-MAINTAINANCE/
├── backend/                      # Node.js + Express REST API
│   ├── src/
│   │   ├── config/               # Database connection (with embedded fallback)
│   │   ├── controllers/          # Business logic controllers
│   │   ├── middleware/           # JWT auth and centralized error handler
│   │   ├── models/               # Mongoose schemas (User, Machine, SensorData, etc.)
│   │   ├── routes/               # Express REST routes
│   │   ├── seed/                 # Database seed script
│   │   ├── services/             # ML HTTP connector and Alert rule engine
│   │   ├── app.js                # Express app setup
│   │   └── server.js             # HTTP server entry point
│   ├── uploads/                  # Temporary file upload staging
│   ├── .env.example              # Environment variables template
│   └── package.json
├── frontend/                     # React.js Single Page Application
│   ├── src/
│   │   ├── api/                  # Axios instance with JWT interceptors
│   │   ├── components/           # Common badges, stat cards, Navbar, Sidebar
│   │   ├── context/              # AuthContext for session management
│   │   ├── pages/                # Dashboard, Machines, SensorData, Alerts, etc.
│   │   ├── App.jsx               # React Router routes
│   │   ├── index.css             # Tailwind and industrial glass styling
│   │   └── main.jsx              # DOM entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
├── ml-service/                   # Python FastAPI Analytics Microservice
│   ├── app/
│   │   ├── models/               # Isolation Forest, RUL Regressor, Explainer
│   │   ├── main.py               # FastAPI application
│   │   ├── schemas.py            # Pydantic request & response models
│   │   └── synthetic_data.py     # Physics-informed synthetic dataset generator
│   ├── venv/                     # Python virtual environment
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example
│   └── .env
├── docs/                         # College Review 1 & 2 Documentation
│   ├── functional-requirements.md
│   ├── non-functional-requirements.md
│   ├── system-architecture.md
│   ├── use-case.md
│   ├── er-diagram.md
│   ├── module-description.md
│   ├── api-documentation.md
│   ├── implementation.md
│   ├── challenges.md
│   └── demo-script.md
├── package.json                  # Root runner scripts
├── README.md
└── .gitignore
```

---

## 🔑 Demo Login Credentials

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Admin (Plant Director)** | `admin@factory.com` | `Admin@123` | Full access (machine creation, deletion, user administration) |
| **Maintenance Technician** | `tech@factory.com` | `Tech@123` | Telemetry entry, running diagnostics, acknowledging/resolving alerts |

*Note: The login page includes quick-fill buttons to auto-populate these credentials with one click.*
After signing in, your session is remembered in the same browser for 30 days. You may need to sign in again if you log out, clear browser site data, or change the backend's `JWT_EXPIRES_IN` setting.

---

## 🚀 Step-by-Step Getting Started Guide

### ☁️ Deploy to Render (quick cloud setup)

1. Push this repository to GitHub, then sign in to [Render](https://render.com/) and select **New → Blueprint**.
2. Connect the GitHub repository and deploy the `render.yaml` Blueprint. It creates the frontend, API, and ML service.
3. Create a MongoDB Atlas database and set `MONGODB_URI` in the `predixiq-api` Render service's environment. Use the Atlas connection string and allow Render to connect in the Atlas network access settings.
4. If Render assigns different `onrender.com` URLs because the suggested names are unavailable, update `ML_SERVICE_URL` on `predixiq-api` and `VITE_API_URL` on `predixiq-web` to match the actual service URLs. Redeploy the affected services; the frontend URL must end in `/api`.
5. Visit the `predixiq-web` URL from the Render dashboard and register an account. The local demo users are not automatically seeded in the cloud database.

The free Render tier may spin down inactive services, so the first request can take a little time. Do not use the in-memory MongoDB fallback for production data; configure Atlas before using the deployed app.

### Prerequisites
- **Node.js** (v18.x, v20.x, or v22.x) and **npm** installed.
- **Python** (v3.10, v3.11, v3.12, or v3.13) installed.
- *(Optional)* **MongoDB** installed locally or MongoDB Atlas.
  > **Note:** If MongoDB is not installed locally, the backend **automatically starts a built-in in-memory MongoDB server** via `mongodb-memory-server` with zero configuration!

---

### Step 1: Start the Python ML Service
Open a terminal in the root directory:
```bash
# Activate venv and run FastAPI ML Service on port 8000
ml-service\venv\Scripts\python.exe -m uvicorn app.main:app --app-dir ml-service --host 0.0.0.0 --port 8000 --reload
```
You should see:
```text
Initializing Machine Learning models...
ML models initialized successfully.
Uvicorn running on http://0.0.0.0:8000
```

---

### Step 2: Seed Database and Start the Node.js Backend
Open a second terminal in the root directory:
```bash
# Navigate to backend and seed realistic demo machines, telemetry & alerts
cd backend
npm run seed

# Start the Express server on port 5000
npm run dev
```
You should see:
```text
✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!
🚀 Predictive Maintenance Backend is running on port 5000
📡 REST API Base: http://localhost:5000/api
```

---

### Step 3: Start the React Frontend
Open a third terminal in the root directory:
```bash
cd frontend
npm run dev
```
You should see:
```text
  VITE v5.4.14  ready in 320 ms
  ➜  Local:   http://localhost:5173/
```
Open **`http://localhost:5173`** in your browser.

---

## 🧪 Service URLs & Endpoints

| Service | Local URL | Description |
|---|---|---|
| **Frontend Application** | `http://localhost:5173` | Industrial Dashboard, Machine Views, Alert Console |
| **Backend API** | `http://localhost:5000/api` | Express REST API endpoints |
| **Backend Health** | `http://localhost:5000/api/health` | Backend status check |
| **Python ML Engine** | `http://localhost:8000` | FastAPI analytics microservice |
| **FastAPI Interactive Docs** | `http://localhost:8000/docs` | Swagger OpenAPI documentation |

---

## 🤖 How the Machine Learning Models Work

### 1. Anomaly Detection (Isolation Forest)
- **Algorithm:** Isolation Forest (`sklearn.ensemble.IsolationForest`) with $N = 100$ trees.
- **Principle:** Anomalies are few and different, making them easier to isolate near the root of random decision trees.
- **Normalization:** The raw decision score is transformed via a calibrated sigmoid function into a normalized score $\in [0.0, 1.0]$. Values above `0.55` trigger an anomaly state.

### 2. Remaining Useful Life (RUL) Prediction
- **Algorithm:** Random Forest Regressor (`sklearn.ensemble.RandomForestRegressor`) with depth clamping to prevent overfitting.
- **Target:** Operational lifespan in hours (nominal baseline: 6,000 hours), factoring in cumulative operating hours and thermal/vibrational degradation penalties.
- **Outputs:** `rul_hours`, `rul_days`, and **Health Index %** ($(RUL / 6000) \times 100$).

### 3. Feature Explainability (XAI)
- **Methodology:** Per-feature Z-score deviation calculation against nominal Gaussian operating envelopes:
  $$Z = \frac{|x_i - \mu_i|}{\sigma_i}$$
- **Root-Cause Attribution:** Features with $Z \ge 3.0\sigma$ or exceeding critical engineering limits are highlighted with plain-English diagnostics (e.g., *"Extreme vibration (7.9 mm/s) indicates internal piston shoe detachment"*).

---

## 📝 Academic Demonstration Disclaimer
This project is an academic demonstration developed for university evaluation. It utilizes reproducible synthetic and calibrated telemetry modeling nominal and degraded physical rotating machinery. It should not be used as an uncalibrated safety system for critical industrial infrastructure without physical validation.
