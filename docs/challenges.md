# Engineering Challenges Faced & Solutions (College Review 2)

## Project Title
**Predictive Maintenance – Anomaly Detection, RUL Prediction & Explainable Alerts**

---

### Challenge 1: Bridging Heterogeneous Tech Stacks (Node.js & Python FastAPI)
- **Challenge:** Node.js lacks native high-performance mathematical modeling libraries like `scipy` and `scikit-learn`. Running Python as child processes per HTTP request in Node caused high latency (>1.5s per inference) and process spawn overhead.
- **Solution:** Architected a decoupled microservices setup where Python runs as a persistent FastAPI daemon on port 8000 using asynchronous Uvicorn workers. The Node.js Express backend communicates with it via high-speed HTTP JSON payloads (Axios client with keep-alive connections), dropping inference round-trip latency to under 35ms.
- **Resilience:** Implemented an automatic rule-based heuristic fallback in `backend/src/services/mlService.js`. If the Python ML service is starting up or temporarily offline, the backend gracefully computes baseline heuristics without throwing uncaught 500 errors.

---

### Challenge 2: College Review Environment Portability & MongoDB Dependency
- **Challenge:** Evaluators and students run projects on laptops with varying environments where local MongoDB daemon (`mongod`) might not be installed or running, leading to immediate connection refusal errors.
- **Solution:** Implemented a resilient dual-mode database connector in `backend/src/config/db.js`. It attempts to connect to the configured `MONGODB_URI` (local or MongoDB Atlas). If connection fails or times out (2500ms), it automatically initializes an embedded in-memory MongoDB engine (`mongodb-memory-server`). This guarantees that the project launches out-of-the-box on any machine with zero manual configuration.

---

### Challenge 3: Streaming & Parsing Large CSV Telemetry Files Without Memory Leaks
- **Challenge:** Reading large CSV files (thousands of rows) synchronously into memory with `fs.readFileSync` caused high memory spikes and blocked the Node.js event loop.
- **Solution:** Implemented streaming file ingestion using `multer` and `csv-parser` with piped Readable streams (`fs.createReadStream(filePath).pipe(csv())`). Telemetry records are parsed in stream chunks and inserted into MongoDB using `insertMany()`, followed by immediate temporary file cleanup (`fs.unlinkSync`).

---

### Challenge 4: Avoiding Alert Fatigue & Duplicate Alarms
- **Challenge:** Continuous high-frequency sensor readings during machine distress would generate hundreds of duplicate alerts for the same underlying issue, overwhelming operators.
- **Solution:** Developed an alert deduplication and lifecycle state machine in `backend/src/services/alertService.js`. The engine queries active alerts within a rolling 30-minute window for the same machine and severity tier. If an open alert exists, it updates the metrics snapshot instead of generating spam records. Alerts transition through explicit lifecycle stages: `Open` $\rightarrow$ `Acknowledged` $\rightarrow$ `Resolved`.

---

### Challenge 5: Model Explainability Without Black-Box Obscurity
- **Challenge:** Standard machine learning algorithms (like Isolation Forest) output opaque decision scores without explaining *why* an anomaly occurred, making it difficult for maintenance technicians to trust the predictions.
- **Solution:** Built a dedicated Explainability Engine in `ml-service/app/models/explainer.py`. It calculates Z-scores ($Z = \frac{x - \mu}{\sigma}$) and percentage deviations for every sensor feature against nominal ISO baseline operational envelopes. The engine returns top contributing factors with human-readable engineering explanations (e.g., "Critical thermal runaway: 94.2°C exceeds safe limit of 90°C").
