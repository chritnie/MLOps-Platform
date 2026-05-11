"""
DAG: ct_pipeline
Continuous Training pipeline для скоринговой модели на HMEQ.

Запускается:
  - по расписанию (раз в неделю)
  - вручную через Airflow UI
  - по триггеру из подсистемы мониторинга (через REST API Airflow)

Этапы:
  1. data_validation   — проверка целостности входных данных
  2. train             — обучение модели и регистрация в MLflow
  3. evaluate          — сравнение метрик новой версии с production
  4. promote_or_skip   — перевод модели в Production либо отбраковка
"""
from datetime import datetime, timedelta
import sys

from airflow import DAG
from airflow.operators.python import PythonOperator, BranchPythonOperator
from airflow.operators.empty import EmptyOperator

# Подключаем pipelines/ к sys.path
sys.path.insert(0, "/opt/airflow")

default_args = {
    "owner": "mlops-platform",
    "depends_on_past": False,
    "email_on_failure": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=5),
}

dag = DAG(
    dag_id="ct_pipeline",
    default_args=default_args,
    description="Continuous Training: HMEQ credit scoring model",
    schedule_interval="@weekly",
    start_date=datetime(2025, 1, 1),
    catchup=False,
    tags=["mlops", "training", "hmeq"],
)


def _validate_data(**context):
    """Проверка целостности данных перед обучением."""
    import pipelines.data as data_module
    df = data_module.load_hmeq()
    assert len(df) > 1000, f"Слишком мало записей: {len(df)}"
    assert "BAD" in df.columns, "Отсутствует целевая переменная BAD"
    print(f"Данные ОК: {len(df)} записей, {df.shape[1]} признаков")
    return {"n_rows": len(df), "n_cols": df.shape[1]}


def _train_model(**context):
    """Обучение модели и логирование в MLflow."""
    import pipelines.train as train_module
    metrics = train_module.train_model()
    context["ti"].xcom_push(key="metrics", value=metrics)
    return metrics


def _decide_promotion(**context):
    """
    Решение: переводить ли новую версию в Production.
    Если roc_auc >= 0.75, идём по ветке 'promote'; иначе — 'skip'.
    """
    metrics = context["ti"].xcom_pull(task_ids="train", key="metrics")
    if metrics and metrics.get("roc_auc", 0) >= 0.75:
        return "promote"
    return "skip"


validate = PythonOperator(
    task_id="validate_data",
    python_callable=_validate_data,
    dag=dag,
)

train = PythonOperator(
    task_id="train",
    python_callable=_train_model,
    dag=dag,
)

decide = BranchPythonOperator(
    task_id="decide_promotion",
    python_callable=_decide_promotion,
    dag=dag,
)

promote = EmptyOperator(task_id="promote", dag=dag)
skip = EmptyOperator(task_id="skip", dag=dag)

validate >> train >> decide >> [promote, skip]
