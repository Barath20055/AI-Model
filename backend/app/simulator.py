"""Synthetic IoT sensor simulator. Run: python -m app.simulator"""
import random
import time
from datetime import datetime, timezone
import requests

API_URL = "http://127.0.0.1:8000/api/readings"
MACHINES = ["MACHINE-01", "MACHINE-02", "MACHINE-03"]


def main():
    print(f"Sending simulated sensor data to {API_URL}; Ctrl+C to stop.")
    while True:
        machine = random.choice(MACHINES)
        abnormal = random.random() < 0.08
        payload = {
            "machine_id": machine,
            "temperature": round(random.uniform(88, 105) if abnormal else random.gauss(54, 5), 2),
            "vibration": round(random.uniform(1.9, 3.4) if abnormal else max(0.05, random.gauss(0.38, 0.12)), 3),
            "humidity": round(random.uniform(30, 65), 2),
            "status": random.choices(["running", "idle", "maintenance"], weights=[88, 9, 3])[0],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        try:
            response = requests.post(API_URL, json=payload, timeout=3)
            response.raise_for_status()
            result = response.json()
            marker = "[ANOMALY]" if result["is_anomaly"] else "[OK]"
            print(f"{marker} {machine} temp={payload['temperature']} vibration={payload['vibration']}")
        except requests.RequestException as exc:
            print(f"Could not send reading: {exc}. Is the API running?")
        time.sleep(2)

if __name__ == "__main__":
    main()
