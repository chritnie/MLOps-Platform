# Инвентаризация прототипа MLOps-платформы

Дата аудита: 2026-05-11
Цель: разделение реально функционирующих компонентов и дизайн-демо (mock) для ВКР.

---

## 1. Сервисы инфраструктуры

| Сервис | Контейнер | Статус | Проверка |
|---|---|---|---|
| PostgreSQL 15 | mlops-postgres | Up 6d (healthy) | `psql -c 'SELECT 1'` — OK |
| MinIO | mlops-minio | Up 6d (healthy) | `curl /minio/health/live` — OK |
| MLflow 2.16 | mlops-mlflow | Up 6d | `curl :5500/health` — `OK` |
| Airflow webserver | mlops-airflow-webserver | Up 6d (healthy) | `curl :8080/health` — scheduler healthy, metadatabase healthy |
| Airflow scheduler | mlops-airflow-scheduler | Up 6d | Задачи выполняются (LocalExecutor) — OK |
| FastAPI | mlops-api | Up 6d | `curl :8000/health` — `{"status":"ok","mlflow":"ok"}` |
| React frontend | mlops-frontend | Up 6d | `curl :3000` — HTML отдаётся, Vite dev server |
| Prometheus | mlops-prometheus | Up 6d | `curl :9090/-/healthy` — `Prometheus Server is Healthy.` |
| Grafana | mlops-grafana | Up 6d | `curl :3001/api/health` — OK |

**Итого: 9/9 контейнеров работают. Redis и airflow-worker удалены (переход на LocalExecutor).**

---

## 2. API эндпоинты (FastAPI)

| Эндпоинт | Метод | Статус | Ответ |
|---|---|---|---|
| `/health` | GET | **Работает** | `{"status":"ok","mlflow":"ok","timestamp":...}` |
| `/models` | GET | **Работает** | 2 модели: `hmeq-credit-scoring`, `hmeq-credit-scoring-manual-baseline` |
| `/experiments` | GET | **Работает** | 3 эксперимента: `hmeq-scoring`, `hmeq-scoring-manual-baseline`, `Default` |
| `/models/{name}/versions` | GET | **Работает** | 12 версий hmeq-credit-scoring, v12 в Production |
| `/predict/{model_name}` | POST | **Работает** | `{"prediction":0.0,"model_version":"12","latency_ms":40.55}` |
| `/metrics` | GET | **Работает** | Prometheus-метрики (request counters, predict latency histogram) |
| `/` | GET | **Работает** | `{"service":"MLOps Platform API","version":"0.1.0","docs":"/docs"}` |
| `/monitoring/check` | POST | **Отсутствует** | 404 — эндпоинт упоминается в docstring main.py, но не реализован |

### Отсутствующие эндпоинты (упоминаются как TODO в коде фронтенда):
- `/api/dags` — нет, DAG-данные моковые
- `/api/drift` — нет, drift-данные моковые
- `/api/infra` — нет, инфраструктурные метрики моковые

---

## 3. Сквозной сценарий (End-to-End)

| Шаг | Команда | Результат |
|---|---|---|
| 1. Триггер обучения | `airflow dags trigger ct_pipeline` | **ПРОШЁЛ** — run_id inventory_e2e |
| 2. validate_data | — | **success** (5960 записей, 13 признаков) |
| 3. train | — | **success** (accuracy=0.903, roc_auc=0.946) |
| 4. decide_promotion | — | **success** (roc_auc ≥ 0.75 → ветка promote) |
| 5. promote | — | **success** |
| 6. Новый run в MLflow | `search_runs` | **ПРОШЁЛ** — run 1ff72421a57d, status=FINISHED |
| 7. Новая версия в Registry | `search_model_versions` | **ПРОШЁЛ** — v12 в стадии Production |
| 8. Инференс через API | `POST /predict/hmeq-credit-scoring` | **ПРОШЁЛ** — prediction=0.0, latency=40.5 мс |
| 9. Мониторинг дрейфа | `pipelines/monitor.py` | **ПРОШЁЛ** — share_drifted=69%, HTML-отчёт сгенерирован |

**Все 9 шагов сквозного сценария прошли успешно.**

---

## 4. Экраны UI: реальное vs моковое

### App.jsx (shell)

| Блок | Источник | Классификация |
|---|---|---|
| Health-индикатор в topbar (`API ok`) | `fetch /health` каждые 10с | **REAL** |
| Навигация — счётчики (модели: 3, пайплайны: 4) | `MOCK.MODELS[state].length` | **MOCK** |
| Навигация — пульс на «Мониторинг» | `state === "incidents"` | **MOCK** |
| Env-чип (production/init) | `tweaks.systemState` | **MOCK** (tweaks-panel) |
| Drawer деталей модели | `openModel` object из MOCK.MODELS | **MOCK** |

### Обзор (Overview)

| Блок | Источник | Классификация |
|---|---|---|
| Заголовок + lede | Текст зависит от state | **MOCK** |
| Banner (дрейф / первый запуск) | `MOCK.STATE_DATA[state].banner` | **MOCK** |
| Pulse strip (6 метрик: Models, Requests, P95, PSI, DAG, Storage) | `MOCK.STATE_DATA[state].pulse` | **MOCK** |
| Таблица активных моделей | `MOCK.MODELS[state]` | **MOCK** |
| Лента событий | `MOCK.feedItems(state)` | **MOCK** |
| График «Запросы /predict» | Хардкоженный массив данных | **MOCK** |
| График «Latency P50/P95/P99» | Хардкоженный массив данных | **MOCK** |
| Дрейф-heatmap | `MOCK.FEATURES_DRIFT` | **MOCK** |
| Сводка дня (KV-список) | Хардкоженные значения per state | **MOCK** |
| Gantt DAG runs | `MOCK.DAGS[state]` | **MOCK** |
| Инфраструктура (storage bars) | Хардкоженные проценты per state | **MOCK** |
| Таблица экспериментов MLflow | `MOCK.RUNS[state]` | **MOCK** |

### Модели (Models)

| Блок | Источник | Классификация |
|---|---|---|
| Карточки моделей | `MOCK.MODELS[state]` | **MOCK** |
| Метрики (AUC, KS, F1, PSI) | Поля объектов MOCK.MODELS | **MOCK** |
| Сервинг (requests, latency) | `requests24h`, `latencyP95` из MOCK | **MOCK** |
| Sparkline AUC | `genSpark()` — генератор из mock.jsx | **MOCK** |
| Shadow-версии | `m.shadow` из MOCK | **MOCK** |
| Авторы (a.kuznetsov, m.orlova) | Хардкод | **MOCK** |

### Эксперименты (Experiments)

| Блок | Источник | Классификация |
|---|---|---|
| Список экспериментов | Хардкоженный массив (4 штуки) | **MOCK** |
| Таблица сравнения runs | Хардкоженный массив (7 runs) | **MOCK** |
| Параметры (n_estimators, max_depth) | Хардкод в таблице | **MOCK** |

### Пайплайны (Pipelines)

| Блок | Источник | Классификация |
|---|---|---|
| Таблица DAG'ов | `MOCK.DAGS[state]` | **MOCK** |
| Расписание, статусы, длительность | Поля объектов MOCK.DAGS | **MOCK** |
| Граф задач ct_pipeline | Хардкоженный массив 8 задач | **MOCK** |

### Мониторинг (Monitoring)

| Блок | Источник | Классификация |
|---|---|---|
| Ring gauge PSI | `state === "incidents" ? 0.31 : 0.07` | **MOCK** |
| Ring gauge затронутых фичей | Хардкод per state | **MOCK** |
| Ring gauge качества данных | Хардкод per state | **MOCK** |
| Line chart PSI 14 дней | Хардкоженный массив | **MOCK** |
| Heatmap дрейфа | `MOCK.FEATURES_DRIFT` | **MOCK** |
| Таблица распределений фичей | Хардкоженный массив 10 строк | **MOCK** |

### Инфраструктура (Infra)

| Блок | Источник | Классификация |
|---|---|---|
| Таблица сервисов (CPU, RAM, uptime) | `MOCK.infraServices(state)` | **MOCK** |
| Топология архитектуры | Хардкоженная сетка 12 нод | **MOCK** |
| Таблица связности (healthchecks) | Хардкоженная таблица 7 строк | **MOCK** |

---

## 5. Что работает сквозно (реальный функционал)

1. **Оркестрация ML-пайплайна**: Airflow DAG `ct_pipeline` (validate → train → decide → promote) — полный цикл
2. **Обучение модели**: GradientBoostingClassifier на HMEQ, логирование в MLflow (параметры, метрики, артефакты)
3. **Model Registry**: автоматическая регистрация версий, перевод в Production, архивация старых
4. **Инференс API**: `POST /predict/hmeq-credit-scoring` — загрузка модели из Registry, предсказание, Prometheus-метрики
5. **REST API**: 7 из 8 заявленных эндпоинтов работают (health, models, experiments, versions, predict, metrics, root)
6. **Мониторинг дрейфа**: `pipelines/monitor.py` — Evidently отчёт, детекция drift, логика trigger retraining
7. **Monitoring DAG**: `monitoring_pipeline` — автоматический запуск проверки дрейфа с триггером переобучения
8. **Хранилище артефактов**: MinIO (S3-совместимое) — модели, метаданные, отчёты
9. **Метрики платформы**: Prometheus собирает метрики FastAPI, Grafana подключена
10. **Экспериментальные замеры**: ct_timing.json, drift_results.json, load_results.json — реальные данные для ВКР

## 6. Что НЕ работает или mock

### Отсутствующие API эндпоинты
- `/monitoring/check` — упоминается в docstring, не реализован
- `/api/dags` — нет API для данных Airflow DAG runs
- `/api/drift` — нет API для данных Evidently drift
- `/api/infra` — нет API для метрик Docker-контейнеров

### Моковые данные фронтенда (mock.jsx)
- **STATE_DATA** — pulse-метрики для 3 состояний (ok/incidents/firstrun)
- **MODELS** — 3 фиктивных модели с вымышленными авторами, shadow-версиями, метриками
- **RUNS** — 5 фиктивных MLflow runs с хардкожеными AUC/commit
- **DAGS** — 4 DAG'а с Gantt-таймлайнами
- **FEATURES_DRIFT** — heatmap из 10 фичей × 14 дней (псевдослучайные PSI)
- **feedItems()** — лента событий (6 записей per state)
- **infraServices()** — 11 сервисов с CPU/RAM/uptime

### UI без реального бэкенда
- Все 6 экранов отображают **только моковые данные** из mock.jsx
- Единственное подключение к реальному API — health-индикатор в topbar
- Tweaks-панель переключает состояния (ok/incidents/firstrun) — это дизайн-демо, не реальные инциденты
- Кнопки «Запустить ct_pipeline», «Открыть отчёт», «Зарегистрировать» — не подключены (noop)
- Поиск (⌘K) — не функционирует

---

## 7. Обоснование для ВКР

Прототип демонстрирует **два слоя**:

**Слой 1 — реально работающий ML-пайплайн** (бэкенд):
- Полный цикл CT: данные → обучение → валидация → регистрация → продакшен
- Инференс API с кэшированием модели
- Мониторинг дрейфа с автоматическим триггером переобучения
- 9 контейнеров в Docker Compose, все здоровы

**Слой 2 — UI-прототип для демонстрации** (фронтенд):
- Показывает, как платформа **выглядит** при эксплуатации
- 3 сценария (норма / инцидент / первый запуск) для скриншотов ВКР
- Моковые данные имитируют production-нагрузку, которую невозможно показать на прототипе

Такое разделение **типично для MVP/прототипа**: бэкенд подтверждает работоспособность архитектуры (гипотезы Г1–Г4), а UI демонстрирует пользовательский опыт будущей системы.
