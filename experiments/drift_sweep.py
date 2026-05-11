"""
Эксперимент 2 — серия проверок дрейфа с разной интенсивностью.
Подтверждение гипотезы 3: мониторинг удерживает метрики.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, "/opt/airflow")

from pipelines.data import load_hmeq, preprocess, simulate_drift
from pipelines.monitor import generate_drift_report, should_trigger_retraining

RESULTS_DIR = Path("/opt/airflow/experiments")
REPORTS_DIR = RESULTS_DIR / "reports"
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

DRIFT_LEVELS = [0.0, 0.2, 0.5, 0.8]


def main() -> None:
    df = load_hmeq()
    # Reference и current — один и тот же набор; дрейф применяется только к current
    reference = df.copy()

    results = []
    for strength in DRIFT_LEVELS:
        current_raw = simulate_drift(df, drift_strength=strength)

        # generate_drift_report ожидает DataFrame с исходными колонками (до preprocess)
        metrics, _ = generate_drift_report(
            reference=reference,
            current=current_raw,
            save_html=False,
        )
        metrics["trigger_retraining"] = should_trigger_retraining(metrics)

        # Сохраняем HTML отдельно
        html_path = REPORTS_DIR / f"drift_{strength}.html"
        from evidently.metric_preset import DataDriftPreset
        from evidently.report import Report

        report = Report(metrics=[DataDriftPreset()])
        report.run(reference_data=reference, current_data=current_raw)
        report.save_html(str(html_path))

        entry = {
            "strength": strength,
            "share_drifted": metrics["share_drifted"],
            "dataset_drift": metrics["dataset_drift"],
            "trigger_retraining": metrics["trigger_retraining"],
            "n_drifted": metrics["n_drifted"],
            "n_features": metrics["n_features"],
        }
        results.append(entry)
        print(f"drift_strength={strength}: {entry}")

    output = {"results": results}
    output_path = RESULTS_DIR / "drift_results.json"
    output_path.write_text(json.dumps(output, indent=2, ensure_ascii=False))
    print(f"\nРезультаты сохранены в {output_path}")


if __name__ == "__main__":
    main()
