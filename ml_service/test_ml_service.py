from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ONLINE"
    assert "IsolationForest" in body["models_loaded"]
    assert "XGBoostClassifier" in body["models_loaded"]
    assert "DBSCAN" in body["models_loaded"]


def test_prometheus_metrics():
    res = client.get("/metrics")
    assert res.status_code == 200
    assert "dc_host_cpu_percent" in res.text


def test_digital_twin_ml_ensemble():
    res = client.post(
        "/ml/analyze-twin",
        json={
            "vehicle_id": "TRK-4587",
            "speed_kmh": 4.0,
            "cargo_temp_c": 13.5,
            "route_deviation_m": 950.0,
            "engine_load_pct": 92.0,
            "vibration_g": 0.41,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["vehicle_id"] == "TRK-4587"
    assert 0.0 <= body["isolation_forest_anomaly_score"] <= 1.0
    assert body["xgboost_severity"] in ["LOW", "MEDIUM", "HIGH"]
    assert len(body["explanations"]) >= 1


def test_soc_15_percent_early_warning():
    normal = client.post(
        "/ml/soc-risk-score",
        json={
            "failed_auth_attempts": 0,
            "api_requests_per_min": 40,
            "sensitive_download_mb": 0.5,
            "early_warning_threshold": 15.0,
        },
    )
    assert normal.status_code == 200
    assert normal.json()["risk_tier"] == "NORMAL"
    assert normal.json()["early_warning_triggered"] is False

    early_warn = client.post(
        "/ml/soc-risk-score",
        json={
            "failed_auth_attempts": 4,
            "unusual_login_location": True,
            "api_requests_per_min": 120,
            "sensitive_download_mb": 14.0,
            "early_warning_threshold": 15.0,
        },
    )
    assert early_warn.status_code == 200
    body = early_warn.json()
    assert body["risk_score"] >= 15.0
    assert body["early_warning_triggered"] is True
    assert len(body["explainable_contributions"]) >= 2
