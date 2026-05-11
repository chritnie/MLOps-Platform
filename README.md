# MLOps Prototype Platform

Прототип отечественной MLOps-платформы для управления и мониторинга ML-моделей.
Реализован в рамках магистерской ВКР по теме «Разработка отечественной платформы
для обучения, развёртывания и контроля метрик ML-моделей».

## Состав платформы

| Компонент | Назначение | Порт |
| --- | --- | --- |
| FastAPI | REST-шлюз и инференс | 8000 |
| Frontend (React) | Веб-интерфейс | 3000 |
| MLflow | Tracking + Model Registry | 5500 |
| Airflow Webserver | Оркестрация пайплайнов | 8080 |
| MinIO Console | Объектное хранилище | 9001 |
| Grafana | Дашборды метрик | 3001 |
| Prometheus | Сбор метрик | 9090 |
| PostgreSQL | Метаданные | 5432 |
| Redis | Брокер Celery | 6379 |

Все сервисы — open-source, лицензии Apache 2.0 / MIT / BSD.

## Запуск

```bash
# 1. Поднять стек
make up

# Или: docker compose up -d

# 2. Проверить работоспособность
make ps         # статус контейнеров
make logs api   # логи API

# 3. Открыть веб-интерфейс
open http://localhost:3000
```

## Первое обучение

```bash
# Через Airflow UI (рекомендуется):
#   - открыть http://localhost:8080 (admin / admin)
#   - включить DAG ct_pipeline → Trigger DAG

# Или вручную из контейнера:
docker compose exec airflow-worker python -m pipelines.train
```

## Проверка мониторинга

```bash
# Запуск проверки дрейфа:
docker compose exec airflow-worker python -m pipelines.monitor

# Или через DAG monitoring_pipeline в Airflow UI
```

## Структура проекта

```
mlops_prototype/
├── docker-compose.yml         # все сервисы платформы
├── api/                       # FastAPI бэкенд
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
├── frontend/                  # React UI
│   ├── Dockerfile
│   ├── package.json
│   └── src/
├── pipelines/                 # ML-пайплайны (data, train, monitor)
│   ├── data.py                # загрузка HMEQ + предобработка
│   ├── train.py               # обучение и регистрация в MLflow
│   └── monitor.py             # детекция дрейфа через Evidently
├── airflow/
│   └── dags/
│       ├── ct_pipeline.py         # DAG обучения (CT)
│       └── monitoring_pipeline.py # DAG мониторинга
├── deploy/                    # Prometheus + Grafana конфиги
├── scripts/                   # вспомогательные shell-скрипты
└── tests/                     # автотесты
```

## Остановка и очистка

```bash
make down       # остановить сервисы (тома сохраняются)
make clean      # остановить и удалить тома (полный сброс)
```

## Соответствие требованиям ВКР

| Требование | Реализация |
| --- | --- |
| F-01 — Трекинг экспериментов | MLflow Tracking |
| F-02 — Версионирование данных | MinIO + DVC (опционально) |
| F-03 — Реестр моделей | MLflow Model Registry |
| F-04 — Пайплайны обучения как DAG | Airflow `ct_pipeline` |
| F-05 — Автоматическое CT | `@weekly` в `ct_pipeline` |
| F-06 — REST-API эндпоинты | FastAPI `/predict/{model_name}` |
| F-07 — Мониторинг дрейфа | Evidently `pipelines/monitor.py` |
| F-08 — Мониторинг качества | metrics в `pipelines/train.py` |
| F-09 — Алёрты при превышении порогов | `should_trigger_retraining` |
| F-10 — Триггер CT при дрейфе | `monitoring_pipeline → trigger_ct` |
| F-11 — Единый веб-интерфейс | Frontend на 3000 |
# MLOps-Platform
# mlops_prototype
