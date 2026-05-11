"""Простые smoke-тесты для FastAPI бэкенда."""
import pytest
from fastapi.testclient import TestClient

import sys
sys.path.insert(0, "/app")
from main import app  # noqa: E402

client = TestClient(app)


def test_root():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "MLOps Platform API"


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "mlflow" in data
    assert "timestamp" in data


def test_metrics():
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "mlops_api_requests_total" in response.text


def test_models_list():
    """Список моделей всегда отдаётся (даже если пустой)."""
    response = client.get("/models")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_predict_no_model():
    """Запрос инференса по несуществующей модели должен вернуть 404."""
    response = client.post(
        "/predict/nonexistent-model",
        json={"features": {"LOAN": 1000}},
    )
    assert response.status_code == 404
