# AIoT Smart Industry Platform
### Intelligent Monitoring, Automation and Predictive Maintenance

A student-friendly MVP combining IoT-style sensor ingestion, AI anomaly detection, a REST API, persistent storage, and a React dashboard. It is designed as a demonstrable prototype, not a certified industrial safety system.

## Features
- FastAPI REST API for machine readings and alerts
- SQLite persistence (easy to run locally; can be migrated to MySQL)
- Synthetic sensor simulator that sends temperature, vibration, humidity, and machine status
- Isolation Forest anomaly detection when scikit-learn is installed; safe threshold-based fallback otherwise
- React dashboard with machine status, latest readings, alert list, and history chart
- API health endpoint and sample data generation

## Architecture

`Sensor simulator -> FastAPI -> anomaly detector -> SQLite -> React dashboard`

MQTT and real ESP32 hardware are planned extension points; the MVP uses HTTP so it runs without additional infrastructure.

## Requirements
- Python 3.10+
- Node.js 18+
- Windows: the project includes a one-click launcher.

## Start the application on Windows
Double-click `INSTALL-APP.bat` once to create a desktop shortcut and start the app. It does not require administrator access. The first run creates the Python environment and installs dependencies if needed.

After installation, double-click the **AIoT Smart Industry Platform** desktop shortcut whenever you want to start it. You can also double-click `START-APP.bat` in the project folder. The launcher checks the API before opening the dashboard, reuses an existing healthy instance, and picks another dashboard port if the default is busy.

The dashboard opens in an app-style Edge or Chrome window if available (otherwise it opens in your default browser). To install the web app in Edge as well, click **Install App** in the dashboard or choose **Settings and more (…) → Apps → Install this site as an app**. The API must still be running for live sensor data; the desktop shortcut starts it automatically.

Dashboard: http://127.0.0.1:5173  
Backend API docs: http://127.0.0.1:8000/docs

## Start the services manually
Open two terminals from the project folder.

Terminal 1 — backend:
```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Terminal 2 — dashboard:
```bash
cd frontend
npm install
npm run dev
```
Open http://127.0.0.1:5173.

Optional — generate demo readings. In another terminal, from `backend/` with the virtual environment active:
```bash
python -m app.simulator
```
The simulator posts readings every 2 seconds for `MACHINE-01`, `MACHINE-02`, and `MACHINE-03`. Press Ctrl+C to stop it.

The frontend proxies API requests to the backend during local development. If the dashboard shows a connection error, start the backend as above (or use the desktop shortcut) and reload the dashboard.

## Add a machine or connect sensors
Machines are created automatically when the API receives their first reading; no separate machine record is required.

**From the dashboard:** open the Machines section, fill in the “Add or connect a machine” form with a unique machine ID and its current temperature, vibration, humidity, and status, then submit. The new machine appears in the machine list and can be selected for its reading history.

**From the API or a real sensor device:** send an HTTP `POST` to `http://127.0.0.1:8000/api/readings` with a JSON body:
```json
{
  "machine_id": "MACHINE-04",
  "temperature": 68.2,
  "vibration": 0.42,
  "humidity": 45.0,
  "status": "running"
}
```
Use a stable `machine_id` for each physical machine. Keep sending readings to this endpoint as new measurements arrive; the dashboard updates automatically. Allowed status values are `running`, `idle`, `maintenance`, and `offline`. A reading must have temperature from -50 to 300, vibration from 0 to 100, and humidity from 0 to 100.

For hardware integration, configure the sensor device or its gateway to send the same JSON over HTTP to the API machine's reachable address, rather than `127.0.0.1` (which means “this same device”). The API currently binds to localhost in the one-click launcher, so remote device access requires intentionally changing the API bind host and protecting it with suitable network access controls. This student prototype does not include authentication.

## Dashboard navigation
Sidebar buttons scroll to the corresponding machine list, live sensor chart, alerts, quality-inspection demo, robotics demo, analytics, or settings section. The dashboard refreshes machine/alert data and selected-machine readings every 8 seconds. Use the Refresh button for an immediate update.

Quality inspection and robotics are visual demo panels only; they do not yet connect to real inspection or robot-control services.

## Useful API endpoints
- `GET /health` — service status
- `GET /api/machines` — machine summaries
- `GET /api/readings?limit=100` — recent readings
- `POST /api/readings` — ingest one sensor reading
- `GET /api/alerts?limit=50` — recent alerts
- `PATCH /api/alerts/{alert_id}/acknowledge` — acknowledge an alert

Example POST body:
```json
{
  "machine_id": "MACHINE-01",
  "temperature": 68.2,
  "vibration": 0.42,
  "humidity": 45.0,
  "status": "running"
}
```

## Demo script (2–3 minutes)
1. Start backend, frontend, and simulator.
2. Show live readings and machine status.
3. Wait for the simulator to generate an occasional abnormal reading, or submit a high temperature/vibration reading through `/docs`.
4. Show the alert and acknowledge it.
5. Explain how the model flags unusual sensor patterns and why model outputs must be validated against real machine data.

## Honest evaluation guidance
Do not claim that this prototype predicts all failures or reduces downtime by a particular percentage. Evaluate anomaly detection with labeled test data, report precision/recall where possible, and explain false positives and false negatives.

## Suggested next steps
1. Add authentication and role-based access.
2. Replace HTTP simulator with MQTT (Mosquitto + paho-mqtt).
3. Add ESP32 sensor input.
4. Add image-based quality inspection with OpenCV.
5. Add ROS 2/Gazebo robot simulation as a separate module.
6. Migrate SQLite to MySQL/PostgreSQL for a multi-user deployment.

## Project structure
```text
backend/
  app/main.py       FastAPI app and endpoints
  app/database.py  SQLite persistence
  app/models.py    request validation models
  app/detector.py  anomaly detection
  app/simulator.py synthetic IoT readings
frontend/
  src/App.jsx      dashboard UI
  src/main.jsx     React entry point
  src/style.css    dashboard styling
```
