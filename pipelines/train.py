"""
Тренировочный пайплайн для скоринговой модели на датасете HMEQ.
Логирует параметры и метрики в MLflow Tracking, регистрирует модель в Model Registry.
"""
import os
from typing import Dict

import mlflow
import mlflow.sklearn
from mlflow.tracking import MlflowClient
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from pipelines.data import load_hmeq, preprocess


MODEL_NAME = os.getenv("MODEL_NAME", "hmeq-credit-scoring")
EXPERIMENT_NAME = os.getenv("EXPERIMENT_NAME", "hmeq-scoring")


def train_model(
    n_estimators: int = 200,
    max_depth: int = 4,
    learning_rate: float = 0.1,
    random_state: int = 42,
) -> Dict[str, float]:
    """
    Обучает GradientBoostingClassifier на HMEQ, логирует в MLflow,
    регистрирует модель в Model Registry. Возвращает метрики.
    """
    mlflow.set_tracking_uri(os.getenv("MLFLOW_TRACKING_URI", "http://mlflow:5000"))
    mlflow.set_experiment(EXPERIMENT_NAME)

    df = load_hmeq()
    X, y = preprocess(df)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=random_state, stratify=y,
    )

    with mlflow.start_run() as run:
        # Параметры
        params = {
            "n_estimators": n_estimators,
            "max_depth": max_depth,
            "learning_rate": learning_rate,
            "random_state": random_state,
            "model_type": "GradientBoostingClassifier",
            "dataset": "HMEQ",
            "n_train": len(X_train),
            "n_test": len(X_test),
        }
        mlflow.log_params(params)

        # Обучение
        model = GradientBoostingClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            learning_rate=learning_rate,
            random_state=random_state,
        )
        model.fit(X_train, y_train)

        # Метрики
        y_pred = model.predict(X_test)
        y_proba = model.predict_proba(X_test)[:, 1]

        metrics = {
            "accuracy": accuracy_score(y_test, y_pred),
            "precision": precision_score(y_test, y_pred),
            "recall": recall_score(y_test, y_pred),
            "f1": f1_score(y_test, y_pred),
            "roc_auc": roc_auc_score(y_test, y_proba),
        }
        mlflow.log_metrics(metrics)

        # Регистрация модели
        mlflow.sklearn.log_model(
            sk_model=model,
            artifact_path="model",
            registered_model_name=MODEL_NAME,
            input_example=X_train.head(5),
        )

        run_id = run.info.run_id

    # Перевод последней зарегистрированной версии в Production
    client = MlflowClient()
    latest = client.get_latest_versions(MODEL_NAME, stages=["None"])
    if latest:
        client.transition_model_version_stage(
            name=MODEL_NAME,
            version=latest[0].version,
            stage="Production",
            archive_existing_versions=True,
        )

    print(f"Run {run_id} — метрики: {metrics}")
    return metrics


if __name__ == "__main__":
    train_model()
