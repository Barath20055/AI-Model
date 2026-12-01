"""Lightweight anomaly detection with a transparent threshold fallback."""
try:
    import numpy as np
    from sklearn.ensemble import IsolationForest
except Exception:  # optional fallback keeps the app usable without ML extras
    np = None
    IsolationForest = None


def detect(temperature: float, vibration: float, humidity: float) -> tuple[bool, float | None, str | None]:
    # Transparent safety baseline: easy to explain and validate in a demo.
    reasons = []
    if temperature >= 85:
        reasons.append("high temperature")
    if vibration >= 1.8:
        reasons.append("high vibration")
    if humidity >= 90 or humidity <= 5:
        reasons.append("unusual humidity")
    if reasons:
        return True, -1.0, ", ".join(reasons)

    # A small unsupervised model flags unusual combinations of readings.
    # It is intentionally conservative; real deployment needs representative training data.
    if IsolationForest is not None and np is not None:
        model = IsolationForest(n_estimators=80, contamination=0.04, random_state=42)
        baseline = np.array([
            [45, 0.25, 45], [50, 0.35, 50], [55, 0.40, 42],
            [48, 0.30, 55], [60, 0.50, 40], [52, 0.32, 48],
            [58, 0.45, 52], [47, 0.28, 46], [54, 0.38, 51],
            [51, 0.33, 43], [57, 0.42, 47], [49, 0.31, 54],
        ])
        model.fit(baseline)
        row = np.array([[temperature, vibration, humidity]])
        prediction = int(model.predict(row)[0])
        score = float(model.decision_function(row)[0])
        if prediction == -1:
            return True, score, "unusual combination of sensor readings"
        return False, score, None
    return False, None, None
