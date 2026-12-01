from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from .database import init_db, connection
from .models import ReadingIn
from .detector import detect

app = FastAPI(title="AIoT Smart Industry Platform API", version="1.0.0",
              description="Student prototype for IoT-style monitoring and anomaly alerts.")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def startup():
    init_db()

@app.get("/health")
def health():
    return {"status": "ok", "service": "aiot-smart-industry-platform"}

@app.post("/api/readings")
def create_reading(payload: ReadingIn):
    timestamp = (payload.timestamp or datetime.now(timezone.utc)).isoformat()
    is_anomaly, score, reason = detect(payload.temperature, payload.vibration, payload.humidity)
    with connection() as conn:
        cur = conn.execute("""INSERT INTO readings
            (machine_id, temperature, vibration, humidity, status, timestamp, is_anomaly, anomaly_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (payload.machine_id, payload.temperature, payload.vibration, payload.humidity,
             payload.status, timestamp, int(is_anomaly), score))
        reading_id = cur.lastrowid
        if is_anomaly:
            severe = payload.temperature >= 100 or payload.vibration >= 3.0
            conn.execute("INSERT INTO alerts (reading_id, machine_id, severity, message, created_at) VALUES (?, ?, ?, ?, ?)",
                         (reading_id, payload.machine_id, "critical" if severe else "warning",
                          f"Anomaly detected: {reason or 'unusual sensor readings'}", timestamp))
        row = conn.execute("SELECT * FROM readings WHERE id = ?", (reading_id,)).fetchone()
    return dict(row)

@app.get("/api/readings")
def list_readings(limit: int = Query(100, ge=1, le=1000), machine_id: str | None = None):
    with connection() as conn:
        if machine_id:
            rows = conn.execute("SELECT * FROM readings WHERE machine_id = ? ORDER BY id DESC LIMIT ?", (machine_id, limit)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM readings ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [dict(r) for r in rows]

@app.get("/api/machines")
def list_machines():
    with connection() as conn:
        rows = conn.execute("""SELECT r.machine_id, r.status, r.temperature, r.vibration, r.humidity,
            r.timestamp, r.is_anomaly,
            (SELECT COUNT(*) FROM alerts a WHERE a.machine_id = r.machine_id AND a.acknowledged = 0) AS open_alerts
            FROM readings r INNER JOIN (SELECT machine_id, MAX(id) AS max_id FROM readings GROUP BY machine_id) latest
            ON r.id = latest.max_id ORDER BY r.machine_id""").fetchall()
    return [dict(r) for r in rows]

@app.get("/api/alerts")
def list_alerts(limit: int = Query(50, ge=1, le=500), open_only: bool = False):
    with connection() as conn:
        sql = "SELECT * FROM alerts"
        if open_only:
            sql += " WHERE acknowledged = 0"
        sql += " ORDER BY id DESC LIMIT ?"
        rows = conn.execute(sql, (limit,)).fetchall()
    return [dict(r) for r in rows]

@app.patch("/api/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int):
    with connection() as conn:
        cur = conn.execute("UPDATE alerts SET acknowledged = 1 WHERE id = ?", (alert_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Alert not found")
        row = conn.execute("SELECT * FROM alerts WHERE id = ?", (alert_id,)).fetchone()
    return dict(row)
