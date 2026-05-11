"""
MLOps Platform — REST API.
Предоставляет:
  - GET /health                — проверка работоспособности
  - GET /models                — список моделей в Model Registry
  - GET /models/{name}/versions— версии конкретной модели
  - POST /predict/{model_name} — инференс на текущей продакшен-версии модели
  - POST /monitoring/check     — запрос отчёта Evidently по последнему батчу
  - GET /experiments           — список MLflow-экспериментов
  - GET /metrics               — Prometheus-метрики платформы
"""
import os
import time
from typing import Any, Dict, List, Optional

import mlflow
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from mlflow.tracking import MlflowClient
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST
from pydantic import BaseModel
from starlette.responses import Response

# ----------------------------------------------------------------------
# Конфигурация
# ----------------------------------------------------------------------
MLFLOW_URI = os.getenv("MLFLOW_TRACKING_URI", "http://mlflow:5000")
mlflow.set_tracking_uri(MLFLOW_URI)
client = MlflowClient(tracking_uri=MLFLOW_URI)

app = FastAPI(
    title="MLOps Platform API",
    description="REST-шлюз отечественной MLOps-платформы для управления и мониторинга ML-моделей",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------------------------------------------------
# Prometheus-метрики
# ----------------------------------------------------------------------
REQUEST_COUNT = Counter(
    "mlops_api_requests_total", "Всего запросов к API", ["endpoint", "status"]
)
PREDICT_LATENCY = Histogram(
    "mlops_predict_latency_seconds",
    "Задержка инференс-запросов",
    buckets=(0.01, 0.05, 0.1, 0.2, 0.5, 1.0, 2.0, 5.0),
)

# Кэш загруженных моделей
_model_cache: Dict[str, Any] = {}


# ----------------------------------------------------------------------
# Pydantic-схемы
# ----------------------------------------------------------------------
class HealthResponse(BaseModel):
    status: str
    mlflow: str
    timestamp: float


class ModelInfo(BaseModel):
    name: str
    description: Optional[str] = None
    latest_versions: List[Dict[str, Any]]


class PredictRequest(BaseModel):
    features: Dict[str, Any]


class PredictResponse(BaseModel):
    prediction: float
    model_name: str
    model_version: str
    latency_ms: float


# ----------------------------------------------------------------------
# Эндпоинты
# ----------------------------------------------------------------------
@app.get("/health", response_model=HealthResponse, tags=["system"])
def health() -> HealthResponse:
    """Проверка работоспособности и связности с MLflow."""
    try:
        client.search_experiments(max_results=1)
        mlflow_status = "ok"
    except Exception as exc:  # noqa: BLE001
        mlflow_status = f"error: {exc.__class__.__name__}"

    REQUEST_COUNT.labels(endpoint="/health", status="ok").inc()
    return HealthResponse(status="ok", mlflow=mlflow_status, timestamp=time.time())


@app.get("/experiments", tags=["mlflow"])
def list_experiments() -> List[Dict[str, Any]]:
    """Список экспериментов MLflow."""
    experiments = client.search_experiments()
    REQUEST_COUNT.labels(endpoint="/experiments", status="ok").inc()
    return [
        {
            "experiment_id": exp.experiment_id,
            "name": exp.name,
            "artifact_location": exp.artifact_location,
            "lifecycle_stage": exp.lifecycle_stage,
        }
        for exp in experiments
    ]


@app.get("/models", response_model=List[ModelInfo], tags=["registry"])
def list_models() -> List[ModelInfo]:
    """Список всех зарегистрированных моделей."""
    registered = client.search_registered_models()
    result = []
    for rm in registered:
        result.append(
            ModelInfo(
                name=rm.name,
                description=rm.description,
                latest_versions=[
                    {
                        "version": v.version,
                        "stage": v.current_stage,
                        "run_id": v.run_id,
                        "status": v.status,
                    }
                    for v in rm.latest_versions
                ],
            )
        )
    REQUEST_COUNT.labels(endpoint="/models", status="ok").inc()
    return result


@app.get("/models/{model_name}/versions", tags=["registry"])
def get_model_versions(model_name: str) -> List[Dict[str, Any]]:
    """Версии конкретной модели."""
    try:
        versions = client.search_model_versions(f"name='{model_name}'")
    except Exception as exc:
        REQUEST_COUNT.labels(endpoint="/models/versions", status="error").inc()
        raise HTTPException(status_code=404, detail=str(exc))

    REQUEST_COUNT.labels(endpoint="/models/versions", status="ok").inc()
    return [
        {
            "version": v.version,
            "stage": v.current_stage,
            "run_id": v.run_id,
            "creation_timestamp": v.creation_timestamp,
            "status": v.status,
        }
        for v in versions
    ]


@app.post("/predict/{model_name}", response_model=PredictResponse, tags=["inference"])
def predict(model_name: str, request: PredictRequest) -> PredictResponse:
    """
    Инференс с использованием продакшен-версии модели из Model Registry.
    Признаки передаются как dict feature_name -> value.
    """
    start = time.time()

    # Загружаем модель (или берём из кэша)
    model_uri = f"models:/{model_name}/Production"
    if model_uri not in _model_cache:
        try:
            _model_cache[model_uri] = mlflow.pyfunc.load_model(model_uri)
        except Exception as exc:
            REQUEST_COUNT.labels(endpoint="/predict", status="error").inc()
            raise HTTPException(
                status_code=404,
                detail=f"Модель {model_name} в стадии Production не найдена: {exc}",
            )

    model = _model_cache[model_uri]
    df = pd.DataFrame([request.features])

    try:
        prediction = model.predict(df)
        prediction_value = float(prediction[0])
    except Exception as exc:
        REQUEST_COUNT.labels(endpoint="/predict", status="error").inc()
        raise HTTPException(status_code=400, detail=f"Ошибка инференса: {exc}")

    # Версия модели (для лога)
    all_versions = client.search_model_versions(f"name='{model_name}'")
    prod_versions = [v for v in all_versions if v.current_stage == "Production"]
    version_str = prod_versions[0].version if prod_versions else "unknown"

    latency_s = time.time() - start
    PREDICT_LATENCY.observe(latency_s)
    REQUEST_COUNT.labels(endpoint="/predict", status="ok").inc()

    return PredictResponse(
        prediction=prediction_value,
        model_name=model_name,
        model_version=version_str,
        latency_ms=latency_s * 1000,
    )


@app.get("/metrics", tags=["system"])
def metrics() -> Response:
    """Prometheus-метрики платформы."""
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.get("/", tags=["system"])
def root() -> Dict[str, str]:
    return {
        "service": "MLOps Platform API",
        "version": "0.1.0",
        "docs": "/docs",
    }
