"""
Имитация ручного процесса ML-инженера для вывода модели в Production.
Используется как baseline для подтверждения гипотезы Г2.

Шаги:
  1. Обучение модели вызовом train_model() напрямую (без Airflow)
  2. Пауза 90 сек — инженер открывает MLflow UI, смотрит метрики, сравнивает
  3. Ручная регистрация модели через mlflow.register_model()
  4. Пауза 45 сек — инженер проверяет артефакты, принимает решение о промоушене
  5. Ручной перевод версии в Production через client.transition_model_version_stage()
"""
import json
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, "/opt/airflow")

import mlflow
from mlflow.tracking import MlflowClient

MLFLOW_URI = os.getenv("MLFLOW_TRACKING_URI", "http://mlflow:5000")
MODEL_NAME = "hmeq-credit-scoring"
EXPERIMENT_NAME = "hmeq-scoring"
RESULTS_PATH = Path("/opt/airflow/experiments/ct_timing.json")


def run_manual_process() -> float:
    """Один прогон ручного процесса. Возвращает общую длительность в секундах."""
    mlflow.set_tracking_uri(MLFLOW_URI)
    client = MlflowClient(tracking_uri=MLFLOW_URI)

    t0 = time.time()

    # === Шаг 1: обучение модели вызовом train_model() ===
    print("[Шаг 1] Запуск обучения (pipelines.train.train_model)...")
    t_train_start = time.time()

    from pipelines.train import train_model
    metrics = train_model()

    t_train_end = time.time()
    print(f"  Обучение завершено за {t_train_end - t_train_start:.1f}с")
    print(f"  Метрики: accuracy={metrics['accuracy']:.4f}, roc_auc={metrics['roc_auc']:.4f}")

    # === Шаг 2: инженер анализирует метрики в MLflow UI ===
    print("[Шаг 2] Пауза 90с — инженер открывает MLflow UI, сравнивает метрики...")
    time.sleep(90)

    # === Шаг 3: ручная регистрация модели ===
    print("[Шаг 3] Ручная регистрация модели через mlflow.register_model()...")
    t_reg_start = time.time()

    # Получаем run_id последнего run эксперимента
    experiment = client.get_experiment_by_name(EXPERIMENT_NAME)
    runs = client.search_runs(
        experiment_ids=[experiment.experiment_id],
        order_by=["start_time DESC"],
        max_results=1,
    )
    run_id = runs[0].info.run_id
    print(f"  Последний run: {run_id[:12]}...")

    # Регистрация модели (создаёт новую версию)
    model_uri = f"runs:/{run_id}/model"
    mv = mlflow.register_model(model_uri=model_uri, name=MODEL_NAME)

    t_reg_end = time.time()
    print(f"  Зарегистрирована версия v{mv.version} за {t_reg_end - t_reg_start:.1f}с")

    # === Шаг 4: инженер проверяет артефакты в UI ===
    print("[Шаг 4] Пауза 45с — инженер проверяет артефакты, принимает решение...")
    time.sleep(45)

    # === Шаг 5: ручной перевод в Production ===
    print("[Шаг 5] Перевод модели в Production...")
    t_promote_start = time.time()

    client.transition_model_version_stage(
        name=MODEL_NAME,
        version=mv.version,
        stage="Production",
        archive_existing_versions=True,
    )

    t_promote_end = time.time()
    print(f"  v{mv.version} → Production за {t_promote_end - t_promote_start:.1f}с")

    t_total = time.time() - t0
    print(f"\n  ИТОГО: {t_total:.2f}с")
    return t_total


def main() -> None:
    durations = []

    for i in range(1, 3):
        print(f"\n{'='*60}")
        print(f"  Прогон {i}/2")
        print(f"{'='*60}")
        dur = run_manual_process()
        durations.append(round(dur, 2))

    mean_dur = round(sum(durations) / len(durations), 2)
    print(f"\nДлительности: {durations}")
    print(f"Среднее: {mean_dur}с")

    # Обновляем ct_timing.json
    ct_data = json.loads(RESULTS_PATH.read_text())
    ct_mean = ct_data["ct_pipeline_mean_sec"]
    industry = 1800

    ct_data["manual_baseline_durations_sec"] = durations
    ct_data["manual_baseline_mean_sec"] = mean_dur
    ct_data["manual_estimate_sec_industry"] = industry
    ct_data["reduction_vs_baseline_pct"] = round((mean_dur - ct_mean) / mean_dur * 100, 1)
    ct_data["reduction_vs_industry_pct"] = round((industry - ct_mean) / industry * 100, 1)

    # Удаляем старые ключи если есть
    ct_data.pop("manual_estimate_sec", None)
    ct_data.pop("manual_real_sec_mean", None)

    RESULTS_PATH.write_text(json.dumps(ct_data, indent=2, ensure_ascii=False))
    print(f"\nct_timing.json обновлён")


if __name__ == "__main__":
    main()
