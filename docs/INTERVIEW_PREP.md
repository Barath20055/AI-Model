# Interview preparation notes

## 60-second English explanation
My project is the AIoT Smart Industry Platform. It combines sensor data collection, machine-learning-based anomaly detection, a REST API, a database, and a web dashboard. In this prototype, a simulator sends temperature, vibration, and humidity readings to a FastAPI backend. The backend stores each reading and flags unusual patterns. The dashboard displays machine status and alerts, and an operator can acknowledge an alert. I chose this project because it connects AI and IoT to a practical industrial problem. A limitation is that the current sensor readings are simulated, so the model needs validation using representative real-world data before any industrial use.

## Simple Japanese explanation (around JLPT N4)
私のプロジェクトは、AIoTを使った工場の管理システムです。
センサーのデータを集めて、AIで異常を見つけます。ウェブ画面で、機械の状態やアラートを確認できます。
このプロジェクトを通して、Python、ウェブ開発、データ分析について学びました。今はシミュレーションのデータを使っています。将来は、本物のセンサーを使って、もっとよくしたいです。

### Romaji
Watashi no purojekuto wa, AIoT o tsukatta koujou no kanri shisutemu desu.
Sensor no deeta o atsumete, AI de ijou o mitsukemasu. Web gamen de, kikai no joutai ya araato o kakunin dekimasu.
Kono purojekuto o tooshite, Python, web kaihatsu, deeta bunseki ni tsuite manabimashita. Ima wa shimyureeshon no deeta o tsukatte imasu. Shourai wa, honmono no sensaa o tsukatte, motto yoku shitai desu.

### English meaning
My project is a factory management system using AIoT. It collects sensor data and uses AI to find abnormalities. On the web screen, users can check machine status and alerts. Through this project, I learned Python, web development, and data analysis. Currently, I use simulated data. In the future, I want to use real sensors and improve the system.

## Likely interview questions
1. Why did you choose this project?
2. What exactly did you implement yourself?
3. Why did you use FastAPI and React?
4. How does anomaly detection work?
5. How did you test the system?
6. What are the model's limitations?
7. How would you connect a real ESP32 sensor?
8. What would you improve next?
9. How did you handle a technical problem?
10. How would this system help a company?

## Important honesty note
Do not claim real hardware integration, predictive accuracy, cost savings, or reduced downtime unless you actually implement and measure those results. Explain that this is a student prototype and identify its next validation steps.
