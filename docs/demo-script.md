# College Review Demo Script (5-Minute Walkthrough)

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Preparation Before Demo
1. Ensure all services are running:
   - Backend: `http://localhost:5000`
   - Frontend: `http://localhost:5173`
   - ML Service: `http://localhost:8000`
2. Ensure database has seed data: `npm run seed` in `backend`.

---

## 2. Step-by-Step Presentation Walkthrough

### Step 1: Login & Role-Based Authentication (0:00 - 0:45)
- Open browser to `http://localhost:5173/login`.
- Point out the industrial dark theme and explain that the system uses **JWT authentication** and **bcrypt password hashing**.
- Click the **"Admin User"** quick-fill button (`admin@factory.com` / `Admin@123`) and click **Sign In**.
- *Reviewer talking point:* "Notice the top bar showing real-time connectivity to both the Express API and the Python FastAPI ML engine."

### Step 2: Operational Dashboard Overview (0:45 - 1:45)
- Show the 6 summary KPI cards:
  - Total Machines Monitored (5)
  - Healthy (2), Warning (2), Critical (1)
  - Active Alerts & Average Fleet RUL (~2,216 hours)
- Point to the **Multi-Sensor Operating Waveforms** chart (Recharts) showing live synchronized curves for Temperature, Vibration, and Pressure.
- Point to the **Fleet Health Distribution** donut chart and the **Anomaly Score Timeline**.
- Demonstrate the **Instant ML Diagnostics Trigger** on the dashboard:
  - Select machine `TURB-GEN-04` from the dropdown and click **Run Diagnostics**.
  - Show how the model immediately returns an updated anomaly score and RUL estimate.

### Step 3: Machine Asset Management & Deep-Dive (1:45 - 2:30)
- Navigate to `/machines`.
- Show how machines can be filtered by `Healthy`, `Warning`, or `Critical`.
- Click into the critical machine: **`HYDR-PUMP-02`**.
- Show the **Health Index (22%)**, **Remaining Useful Life (48 hours)**, and the live physical telemetry snapshot:
  - Temperature: 93.5°C (overheating)
  - Vibration: 7.9 mm/s (extreme vibration)
  - Pressure: 3.1 bar (pressure drop)
- Click **"Run ML Health Diagnostic"** to demonstrate live evaluation.

### Step 4: Sensor Telemetry & CSV Ingestion (2:30 - 3:15)
- Navigate to `/sensor-data`.
- Show the chronological telemetry history table.
- Switch to the **"Manual Entry"** tab:
  - Select `CNC-MILL-01` and enter nominal values (Temp: 58°C, Vibration: 2.1 mm/s, Pressure: 5.2 bar).
  - Click **Submit & Compute Diagnostics** $\rightarrow$ Show the green "NORMAL" diagnostic badge.
- Switch to the **"Upload CSV"** tab:
  - Click **"Sample CSV"** to demonstrate immediate template download.
  - Upload the sample CSV to show bulk parsing and multi-machine evaluation.

### Step 5: Explainable Alerts & Resolution Workflow (3:15 - 4:00)
- Navigate to `/alerts`.
- Highlight the critical alert on `HYDR-PUMP-02`.
- Point out the **Explainability breakdown**:
  - Vibration (7.9 mm/s): Destructive mechanical vibration
  - Temperature (93.5°C): Oil temperature reached critical limit
  - Pressure (3.1 bar): Discharge pressure loss
- Demonstrate the lifecycle transition:
  - Click **Acknowledge** on an Open alert.
  - Click **Resolve**, enter notes: *"Replaced worn hydraulic piston seal and flushed cooling lines."*
  - Click **Confirm Resolution** $\rightarrow$ show how the alert marks as Resolved and updates the audit log with timestamp and technician name.

### Step 6: Predictions Feed, Reports & CSV Export (4:00 - 4:45)
- Navigate to `/predictions`:
  - Click any prediction row to expand the **Explainability Drawer** showing Z-score deviations and recommended maintenance actions.
- Navigate to `/reports`:
  - Show the filtered time window summary.
  - Click **"Sensor CSV"** or **"Alerts CSV"** to demonstrate instant CSV export download.

### Step 7: Academic Model Transparency & Conclusion (4:45 - 5:00)
- *Conclusion statement:* "To conclude, this system demonstrates a genuinely working, end-to-end MERN + Python architecture. Telemetry is collected, evaluated via Isolation Forest and RUL regression, transformed into explainable alerts with root-cause attribution, and presented in a responsive industrial operations console."
