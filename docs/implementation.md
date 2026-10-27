# Module-Wise Implementation Report

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Frontend Implementation Details (React 18 + Vite)
- **Component Hierarchy:** Modular architecture with `components/common/`, `components/layout/`, and `pages/`.
- **State Management:** React Context API (`AuthContext`) manages persistent user session tokens, role authorization, and reactive login/logout states.
- **Data Visualization (Recharts):**
  - Continuous multi-line telemetry chart mapping Temperature, Vibration, and Pressure synchronously against UTC timestamps.
  - Anomaly score area charts featuring gradient fills and dynamic threshold lines.
  - Donut pie charts representing fleet health categorizations.
- **HTTP Layer:** Custom Axios client configured with automatic `Authorization: Bearer <token>` injection and global interceptors that seamlessly redirect expired sessions to `/login`.

---

## 2. Backend Implementation Details (Node.js + Express)
- **Modular MVC Architecture:**
  - `controllers/`: Handles validation, business logic, and response formatting.
  - `models/`: Mongoose schemas with pre-save hooks, virtuals, and compound indexes.
  - `middleware/`: Centralized authentication and standardized error handling.
  - `services/`: Encapsulated domain logic for ML communication and alert processing.
- **Asynchronous File Processing:** Utilized `multer` disk storage and `csv-parser` event-driven streams to parse telemetry records in chunks, avoiding heap out-of-memory errors on large CSV uploads.

---

## 3. Database Integration Details (MongoDB + Mongoose)
- **Dual-Mode Connection Strategy:**
  - Detects if a local MongoDB server is active.
  - If unavailable, dynamically initializes an embedded in-memory MongoDB engine (`mongodb-memory-server`) with zero manual setup.
- **Indexes:** Applied compound indexes on `{ machineId: 1, timestamp: -1 }` to guarantee fast retrieval for time-series queries.
- **Security:** Plaintext passwords are never stored; hashed with 10 salt rounds of `bcrypt`.

---

## 4. Machine Learning Implementation Details (Python FastAPI)
- **Isolation Forest Baseline:**
  - 100 decision trees, contamination rate of 12%.
  - Normalized raw anomaly scores into a 0.0 to 1.0 interval using a calibrated sigmoid function.
- **Remaining Useful Life (RUL) Regressor:**
  - Multi-feature Random Forest Regressor trained on physics-based degradation profiles.
  - Outputs remaining operational hours, days, and asset health index percentage.
- **Explainability Engine (XAI):**
  - Measures Z-score deviation against nominal baseline envelopes.
  - Returns top sensor contributors with intuitive plain-language technical descriptions.
