"""
Мониторинг дрейфа данных и качества модели через Evidently.
Сравнивает reference-выборку (train) с current-батчем (production-данные).
"""
import os
from datetime import datetime
from pathlib import Path
from typing import Dict, Tuple

import pandas as pd
from evidently.metric_preset import DataDriftPreset, TargetDriftPreset
from evidently.report import Report

from pipelines.data import load_hmeq, preprocess


REPORTS_DIR = Path(os.getenv("REPORTS_DIR", "/tmp/reports"))
DRIFT_THRESHOLD = 0.5  # доля задрейфивших колонок, при которой триггерим CT


def generate_drift_report(
    reference: pd.DataFrame,
    current: pd.DataFrame,
    save_html: bool = True,
) -> Tuple[Dict, str]:
    """
    Создаёт отчёт Evidently по дрейфу данных.
    Возвращает (metrics_dict, путь_к_html_отчёту).
    """
    report = Report(metrics=[DataDriftPreset()])
    report.run(reference_data=reference, current_data=current)

    result = report.as_dict()

    # Сохранение HTML
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    html_path = REPORTS_DIR / f"drift_report_{timestamp}.html"
    if save_html:
        report.save_html(str(html_path))

    # Извлекаем ключевые показатели
    drift_summary = result["metrics"][0]["result"]
    metrics = {
        "n_features": drift_summary.get("number_of_columns", 0),
        "n_drifted": drift_summary.get("number_of_drifted_columns", 0),
        "share_drifted": drift_summary.get("share_of_drifted_columns", 0.0),
        "dataset_drift": drift_summary.get("dataset_drift", False),
    }
    return metrics, str(html_path)


def should_trigger_retraining(metrics: Dict) -> bool:
    """
    По метрикам дрейфа определяет, нужно ли запускать переобучение.
    Соответствует требованию F-10 (триггер CT при подтверждённом дрейфе).
    """
    return (
        metrics.get("dataset_drift", False)
        or metrics.get("share_drifted", 0.0) > DRIFT_THRESHOLD
    )


def run_monitoring_check() -> Dict:
    """
    Полный цикл проверки: загружает данные, делит на reference/current,
    генерирует отчёт, определяет необходимость CT.
    Используется как функция Airflow-таска.
    """
    df = load_hmeq()
    # В реальной системе current_data приходит из продакшен-логов;
    # здесь — имитируем разделением по индексу
    reference = df.iloc[: len(df) // 2]
    current = df.iloc[len(df) // 2:]

    metrics, html_path = generate_drift_report(reference, current)
    metrics["report_path"] = html_path
    metrics["trigger_retraining"] = should_trigger_retraining(metrics)

    print(f"Drift check: {metrics}")
    return metrics


if __name__ == "__main__":
    run_monitoring_check()
