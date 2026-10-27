# Non-Functional Requirements Specification (NFRS)

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

## 1. Performance & Latency (NFR-PERF)
- **NFR-PERF-01:** API response time for telemetry ingestion and database persistence shall not exceed 150ms under typical local conditions.
- **NFR-PERF-02:** Machine Learning inference latency (FastAPI Isolation Forest + RUL regression execution) shall be under 50ms per single observation.
- **NFR-PERF-03:** Batch CSV processing of up to 1,000 telemetry records shall execute within 2.5 seconds using Node.js streaming parsers (`csv-parser`).
- **NFR-PERF-04:** Dashboard rendering and Recharts animations shall achieve 60 FPS in modern web browsers (Chrome, Edge, Firefox).

---

## 2. Security & Compliance (NFR-SEC)
- **NFR-SEC-01:** Passwords shall never be stored or logged in plaintext; irreversible salting and hashing using `bcrypt` (10 rounds) is mandatory.
- **NFR-SEC-02:** All protected REST API routes shall enforce JWT token validation in the `Authorization: Bearer <token>` header.
- **NFR-SEC-03:** Cross-Origin Resource Sharing (CORS) shall be restricted and managed via Express middleware.
- **NFR-SEC-04:** Sensitive operational configuration (database URIs, JWT secrets, service ports) shall reside exclusively in `.env` files and never committed to source control.
- **NFR-SEC-05:** Database input sanitization and schema typing via Mongoose shall prevent NoSQL injection attacks.

---

## 3. Reliability & Availability (NFR-REL)
- **NFR-REL-01:** Fault-Tolerant Database Connectivity: The Node backend features a dual-mode database connector. If an external MongoDB server is unavailable, it automatically initializes a self-contained embedded in-memory MongoDB engine (`mongodb-memory-server`), ensuring the college project demonstration never suffers database connectivity failures.
- **NFR-REL-02:** ML Service Graceful Fallback: If the Python FastAPI service is offline or starting up, the Node.js backend smoothly degrades to a calibrated heuristic diagnostic baseline with explicit fallback tags, preventing uncaught 500 errors.
- **NFR-REL-03:** The frontend shall implement comprehensive loading states, skeleton placeholders, and error banners for network interruptions.

---

## 4. Scalability & Modularity (NFR-SCAL)
- **NFR-SCAL-01:** Decoupled Microservice Architecture: The ML analytics engine runs as an independent FastAPI service on port 8000, allowing it to scale independently from the Express API on port 5000.
- **NFR-SCAL-02:** MongoDB database collections (`SensorData`, `Prediction`, `Alert`) utilize compound indexes on `{ machineId: 1, timestamp: -1 }` to ensure $O(\log N)$ query performance even with millions of historical rows.
- **NFR-SCAL-03:** Stateless JWT authentication enables horizontal scaling of the backend without session affinity bottlenecks.

---

## 5. Usability & User Experience (NFR-UX)
- **NFR-UX-01:** High-Contrast Industrial Dark Theme: Designed according to modern SCADA/HMI control room standards using deep navy/slate palettes (`#0b0f19`) and ISO-compliant status colors (Emerald for Normal, Amber for Warning, Rose for Critical).
- **NFR-UX-02:** Responsive Design: Fully adaptive layouts optimized across desktop monitors (1920x1080), laptops (1366x768), and tablets (768px).
- **NFR-UX-03:** Explainability: No black-box ML outputs. Every anomaly and alert clearly breaks down the responsible sensor features with standard deviation metrics and natural language explanations.

---

## 6. Academic Honesty & Model Disclosure (NFR-ACAD)
- **NFR-ACAD-01:** The system explicitly discloses that the predictive models are baseline academic demonstration models trained on calibrated synthetic telemetry.
- **NFR-ACAD-02:** The system provides transparent metadata endpoints (`GET /api/analytics/model-info`) describing dataset distributions, contamination factors, and regression algorithms.
