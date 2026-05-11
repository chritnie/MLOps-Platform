"""
DAG: monitoring_pipeline
Ежедневная проверка дрейфа данных через Evidently.
Если обнаружен дрейф выше порога — триггерит ct_pipeline (переобучение).
"""
from datetime import datetime, timedelta
import sys

from airflow import DAG
from airflow.operators.python import PythonOperator, BranchPythonOperator
from airflow.operators.empty import EmptyOperator
from airflow.operators.trigger_dagrun import TriggerDagRunOperator

sys.path.insert(0, "/opt/airflow")

default_args = {
    "owner": "mlops-platform",
    "depends_on_past": False,
    "email_on_failure": False,
    "retries": 1,
    "retry_delay": timedelta(minutes=5),
}

dag = DAG(
    dag_id="monitoring_pipeline",
    default_args=default_args,
    description="Drift monitoring + auto-trigger CT",
    schedule_interval="@daily",
    start_date=datetime(2025, 1, 1),
    catchup=False,
    tags=["mlops", "monitoring", "drift"],
)


def _check_drift(**context):
    """Запуск проверки дрейфа через Evidently."""
    import pipelines.monitor as monitor_module
    metrics = monitor_module.run_monitoring_check()
    context["ti"].xcom_push(key="drift_metrics", value=metrics)
    return metrics


def _decide_action(**context):
    """Решение: триггерить переобучение или нет."""
    metrics = context["ti"].xcom_pull(task_ids="check_drift", key="drift_metrics")
    if metrics and metrics.get("trigger_retraining"):
        return "trigger_ct"
    return "no_action"


check = PythonOperator(
    task_id="check_drift",
    python_callable=_check_drift,
    dag=dag,
)

decide = BranchPythonOperator(
    task_id="decide_action",
    python_callable=_decide_action,
    dag=dag,
)

trigger_ct = TriggerDagRunOperator(
    task_id="trigger_ct",
    trigger_dag_id="ct_pipeline",
    wait_for_completion=False,
    dag=dag,
)

no_action = EmptyOperator(task_id="no_action", dag=dag)

check >> decide >> [trigger_ct, no_action]
