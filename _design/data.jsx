/* global React */
// Mock data + helpers for the prototype.
// Three top-level states: 'ok' | 'incidents' | 'firstrun'

const HMEQ_FEATURES = [
  { name: "LOAN",    label: "Сумма кредита",        unit: "$"    },
  { name: "MORTDUE", label: "Остаток по ипотеке",   unit: "$"    },
  { name: "VALUE",   label: "Стоимость залога",     unit: "$"    },
  { name: "YOJ",     label: "Стаж на работе",       unit: "лет"  },
  { name: "DEROG",   label: "Просрочки в БКИ",      unit: ""     },
  { name: "DELINQ",  label: "Текущие просрочки",    unit: ""     },
  { name: "CLAGE",   label: "Возраст счетов",       unit: "мес"  },
  { name: "NINQ",    label: "Запросы за 6 мес",     unit: ""     },
  { name: "CLNO",    label: "Кол-во счетов",        unit: ""     },
  { name: "DEBTINC", label: "Долг / доход",         unit: "%"    },
  { name: "REASON",  label: "Назначение",           unit: ""     },
  { name: "JOB",     label: "Категория занятости",  unit: ""     },
];

function genSpark(n, seed, base, vola, drift = 0) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const arr = [];
  let v = base;
  for (let i = 0; i < n; i++) {
    v = v + (rand() - 0.5) * vola + drift;
    arr.push(v);
  }
  return arr;
}

const STATE_DATA = {
  ok: {
    banner: null,
    pulse: [
      { label: "MODELS / PROD",    value: "3",      unit: "активны",  delta: { dir: "up",   text: "+1 за 7д" }, spark: genSpark(24, 11, 3, 0.02) },
      { label: "REQUESTS / 24Ч",  value: "184.2k", unit: "запр.",   delta: { dir: "up",   text: "+12.4%" },   spark: genSpark(24, 22, 50, 8) },
      { label: "P95 LATENCY",      value: "84",     unit: "мс",      delta: { dir: "down", text: "−6 мс" },     spark: genSpark(24, 33, 90, 4, -0.2) },
      { label: "DRIFT (PSI)",      value: "0.07",   unit: "stable",  delta: { dir: "flat", text: "0.0" },        spark: genSpark(24, 44, 0.08, 0.01) },
      { label: "DAG SUCCESS",      value: "100",    unit: "%",       delta: { dir: "flat", text: "0 fail" },     spark: genSpark(24, 55, 1, 0) },
      { label: "STORAGE (MinIO)",  value: "412",    unit: "ГБ",       delta: { dir: "up",   text: "+18.2 ГБ" }, spark: genSpark(24, 66, 380, 4, 1.2) },
    ],
  },
  incidents: {
    banner: {
      kind: "err",
      title: "Дрейф данных в hmeq-credit-scoring v7 — PSI 0.31, превышен порог 0.20",
      sub:   "DETECTED 14:32 МСК · monitoring_pipeline run 2026-05-04T14:30 · auto-retrain поставлен в очередь",
      actions: ["Открыть отчёт", "Запустить переобучение"],
    },
    pulse: [
      { label: "MODELS / PROD",    value: "3",      unit: "активны",  delta: { dir: "flat", text: "0" },          spark: genSpark(24, 11, 3, 0.02) },
      { label: "REQUESTS / 24Ч",  value: "171.8k", unit: "запр.",   delta: { dir: "down", text: "−7.2%" },     spark: genSpark(24, 22, 60, 6, -0.5) },
      { label: "P95 LATENCY",      value: "246",    unit: "мс",      delta: { dir: "up",   text: "+162 мс", warn: true }, spark: genSpark(24, 33, 80, 6, 6) },
      { label: "DRIFT (PSI)",      value: "0.31",   unit: "drift",   delta: { dir: "up",   text: "+0.24", err: true }, spark: genSpark(24, 44, 0.08, 0.02, 0.012) },
      { label: "DAG SUCCESS",      value: "92",     unit: "%",       delta: { dir: "down", text: "2 fail" },     spark: genSpark(24, 55, 1, 0.1, -0.01) },
      { label: "STORAGE (MinIO)",  value: "489",    unit: "ГБ",       delta: { dir: "up",   text: "+76 ГБ", warn: true }, spark: genSpark(24, 66, 410, 6, 3.5) },
    ],
  },
  firstrun: {
    banner: {
      kind: "info",
      title: "Платформа развёрнута. Запустите первое обучение, чтобы зарегистрировать модель в Registry.",
      sub:   "11/11 СЕРВИСОВ ГОТОВЫ · MLflow ✓ · Airflow ✓ · MinIO ✓ · Postgres ✓",
      actions: ["Запустить ct_pipeline"],
    },
    pulse: [
      { label: "MODELS / PROD",    value: "0",      unit: "—",       delta: { dir: "flat", text: "ожидание" },    spark: [] },
      { label: "REQUESTS / 24Ч",  value: "0",      unit: "запр.",  delta: { dir: "flat", text: "—" },             spark: [] },
      { label: "P95 LATENCY",      value: "—",      unit: "",         delta: { dir: "flat", text: "—" },             spark: [] },
      { label: "DRIFT (PSI)",      value: "—",      unit: "",         delta: { dir: "flat", text: "—" },             spark: [] },
      { label: "DAG SUCCESS",      value: "—",      unit: "",         delta: { dir: "flat", text: "—" },             spark: [] },
      { label: "STORAGE (MinIO)",  value: "1.2",    unit: "ГБ",      delta: { dir: "flat", text: "init" },          spark: [] },
    ],
  },
};

const MODELS = {
  ok: [
    {
      name: "hmeq-credit-scoring",
      version: 6,
      stage: "Production",
      framework: "scikit-learn / GradientBoosting",
      author: "a.kuznetsov",
      updated: "2 дня назад",
      auc: 0.842, ks: 0.547, f1: 0.731,
      requests24h: 142_640,
      latencyP95: 78,
      driftPsi: 0.07,
      shadow: { version: 7, auc: 0.851, status: "validating" },
      spark: genSpark(48, 7, 0.84, 0.005),
    },
    {
      name: "hmeq-collections-priority",
      version: 3,
      stage: "Production",
      framework: "lightgbm",
      author: "m.orlova",
      updated: "11 дней назад",
      auc: 0.789, ks: 0.481, f1: 0.692,
      requests24h: 28_410,
      latencyP95: 62,
      driftPsi: 0.04,
      shadow: null,
      spark: genSpark(48, 17, 0.79, 0.003),
    },
    {
      name: "fraud-anomaly-iforest",
      version: 12,
      stage: "Production",
      framework: "scikit-learn / IsolationForest",
      author: "d.sokolov",
      updated: "вчера",
      auc: 0.812, ks: null, f1: 0.611,
      requests24h: 13_180,
      latencyP95: 41,
      driftPsi: 0.11,
      shadow: { version: 13, auc: 0.829, status: "champion-vs-challenger" },
      spark: genSpark(48, 27, 0.81, 0.006),
    },
  ],
  incidents: [
    {
      name: "hmeq-credit-scoring",
      version: 7,
      stage: "Production",
      framework: "scikit-learn / GradientBoosting",
      author: "a.kuznetsov",
      updated: "5 часов назад",
      auc: 0.798, ks: 0.488, f1: 0.682,
      requests24h: 138_220,
      latencyP95: 246,
      driftPsi: 0.31,
      alert: "drift",
      shadow: { version: 8, auc: 0.836, status: "auto-retrain" },
      spark: genSpark(48, 7, 0.84, 0.006, -0.0009),
    },
    {
      name: "hmeq-collections-priority",
      version: 3,
      stage: "Production",
      framework: "lightgbm",
      author: "m.orlova",
      updated: "11 дней назад",
      auc: 0.789, ks: 0.481, f1: 0.692,
      requests24h: 26_980,
      latencyP95: 71,
      driftPsi: 0.09,
      spark: genSpark(48, 17, 0.79, 0.004),
    },
    {
      name: "fraud-anomaly-iforest",
      version: 12,
      stage: "Production",
      framework: "scikit-learn / IsolationForest",
      author: "d.sokolov",
      updated: "вчера",
      auc: 0.812, ks: null, f1: 0.611,
      requests24h: 6_590,
      latencyP95: 41,
      driftPsi: 0.13,
      alert: "latency",
      spark: genSpark(48, 27, 0.81, 0.006),
    },
  ],
  firstrun: [],
};

const RUNS = {
  ok: [
    { id: "9c2f4b1a", model: "hmeq-credit-scoring", v: 6, status: "success", time: "2д", auc: 0.842, dur: "4м 12с", commit: "a3f9e21" },
    { id: "7d1e88c0", model: "hmeq-credit-scoring", v: 7, status: "running", time: "—",  auc: null,  dur: "live",   commit: "b8c0114" },
    { id: "4e0a3199", model: "fraud-anomaly-iforest", v: 12, status: "success", time: "вчера", auc: 0.812, dur: "1м 48с", commit: "f44e902" },
    { id: "2b9c50a8", model: "hmeq-collections-priority", v: 3, status: "success", time: "11д", auc: 0.789, dur: "3м 02с", commit: "9112dd0" },
    { id: "1a8b772c", model: "hmeq-credit-scoring", v: 5, status: "success", time: "12д", auc: 0.836, dur: "4м 08с", commit: "7e22ab1" },
  ],
  incidents: [
    { id: "e83c1f02", model: "hmeq-credit-scoring", v: 8, status: "running", time: "—", auc: null, dur: "live", commit: "auto-retrain", reason: "drift" },
    { id: "9c2f4b1a", model: "hmeq-credit-scoring", v: 7, status: "success", time: "5ч", auc: 0.798, dur: "4м 32с", commit: "c1d2ee5" },
    { id: "5b6e1a44", model: "hmeq-collections-priority", v: 4, status: "failed", time: "9ч", auc: null,   dur: "0м 41с", commit: "d44e918", reason: "data validation: NULL > 5%" },
    { id: "7d1e88c0", model: "fraud-anomaly-iforest", v: 13, status: "failed", time: "вчера", auc: null, dur: "0м 22с", commit: "f44e902", reason: "OOM in trainer" },
    { id: "2b9c50a8", model: "hmeq-collections-priority", v: 3, status: "success", time: "11д", auc: 0.789, dur: "3м 02с", commit: "9112dd0" },
  ],
  firstrun: [],
};

const DAGS = {
  ok: [
    { name: "ct_pipeline",          last: "success", next: "через 2 ч 14 м", schedule: "0 */6 * * *", duration: "4м 12с", lane: [{s: 5,  d: 70, t: "ok"}] },
    { name: "monitoring_pipeline",  last: "success", next: "через 38 м",     schedule: "*/30 * * * *",duration: "0м 48с", lane: [
        {s: 0, d: 6, t: "ok"}, {s: 16, d: 6, t: "ok"}, {s: 33, d: 6, t: "ok"}, {s: 50, d: 6, t: "ok"}, {s: 66, d: 6, t: "ok"}, {s: 83, d: 6, t: "ok"} ] },
    { name: "data_validation",      last: "success", next: "ежедневно 02:00", schedule: "0 2 * * *",  duration: "1м 36с", lane: [{s: 8,  d: 4, t: "ok"}] },
    { name: "drift_report_weekly",  last: "success", next: "через 4 д",       schedule: "0 9 * * 1",  duration: "2м 14с", lane: [{s: 20, d: 8, t: "ok"}] },
  ],
  incidents: [
    { name: "ct_pipeline",          last: "running", next: "auto-retrain",     schedule: "triggered", duration: "live",   lane: [{s: 78, d: 22, t: "running"}] },
    { name: "monitoring_pipeline",  last: "warn",    next: "через 38 м",       schedule: "*/30 * * * *",duration: "0м 52с", lane: [
        {s: 0, d: 6, t: "ok"}, {s: 16, d: 6, t: "ok"}, {s: 33, d: 6, t: "warn"}, {s: 50, d: 6, t: "warn"}, {s: 66, d: 6, t: "err"}, {s: 83, d: 6, t: "err"} ] },
    { name: "data_validation",      last: "failed",  next: "вручную",          schedule: "0 2 * * *", duration: "0м 41с", lane: [{s: 8, d: 4, t: "err"}] },
    { name: "drift_report_weekly",  last: "success", next: "через 4 д",        schedule: "0 9 * * 1", duration: "2м 14с", lane: [{s: 20, d: 8, t: "ok"}] },
  ],
  firstrun: [
    { name: "ct_pipeline",          last: "never",   next: "не запланирован", schedule: "0 */6 * * *", duration: "—", lane: [] },
    { name: "monitoring_pipeline",  last: "never",   next: "не запланирован", schedule: "*/30 * * * *", duration: "—", lane: [] },
    { name: "data_validation",      last: "never",   next: "не запланирован", schedule: "0 2 * * *",  duration: "—", lane: [] },
  ],
};

const FEATURES_DRIFT = HMEQ_FEATURES.slice(0, 10).map((f, i) => ({
  name: f.name,
  // 14 days × ranged drift
  cells: Array.from({ length: 14 }, (_, d) => {
    const seed = (i + 1) * (d + 3) * 31;
    const r = ((seed * 9301 + 49297) % 233280) / 233280;
    return r;
  }),
}));

function feedItems(state) {
  if (state === "firstrun") {
    return [
      { kind: "info", time: "сейчас", icon: "info", text: <span><b>Платформа готова к работе.</b> 11 сервисов запущены, MLflow и MinIO связаны.</span>, sub: "deploy/up · 0 ошибок" },
      { kind: "info", time: "1 м",    icon: "info", text: <span>База данных <b>postgres:mlflow</b> инициализирована, миграции применены</span>, sub: "alembic · 47 ревизий" },
      { kind: "info", time: "2 м",    icon: "info", text: <span>Бакеты MinIO созданы: <b>mlflow</b>, <b>data</b>, <b>reports</b></span>, sub: "minio · 3 buckets" },
      { kind: "info", time: "3 м",    icon: "info", text: <span>Airflow scheduler стартовал. DAG'и загружены, но не запускались</span>, sub: "airflow · 4 dags found" },
    ];
  }
  if (state === "incidents") {
    return [
      { kind: "err",  time: "12 м",  icon: "err",  text: <span><b>Drift alert</b> · hmeq-credit-scoring v7 — PSI <span className="mono">0.31</span> по фичам <span className="mono">DEBTINC, DEROG, CLAGE</span></span>, sub: "monitoring_pipeline · run e83c1f02" },
      { kind: "warn", time: "16 м",  icon: "warn", text: <span><b>Auto-retrain</b> поставлен в очередь — целевая версия v8</span>, sub: "ct_pipeline · queued" },
      { kind: "err",  time: "9 ч",   icon: "err",  text: <span><b>data_validation</b> упал — null-values > 5% в колонке <span className="mono">VALUE</span></span>, sub: "run 5b6e1a44 · код 1" },
      { kind: "warn", time: "9 ч",   icon: "warn", text: <span>P95 latency вырос до <span className="mono">246 мс</span> на <b>/predict/hmeq-credit-scoring</b></span>, sub: "prometheus alert" },
      { kind: "info", time: "вчера", icon: "info", text: <span>Шадоу-версия v8 обучена на свежем срезе, AUC <span className="mono">0.836</span></span>, sub: "run 7d1e88c0" },
      { kind: "ok",   time: "2 д",   icon: "ok",   text: <span>Backup MinIO bucket <b>mlflow</b> успешно завершён, <span className="mono">412 ГБ</span></span>, sub: "snapshot weekly" },
    ];
  }
  return [
    { kind: "info", time: "12 м",  icon: "info", text: <span>Запрос <b>/predict</b> от <span className="mono">api-client/v2</span> · ответ <span className="mono">0.81</span></span>, sub: "p50 64ms · p95 84ms" },
    { kind: "ok",   time: "2 ч",   icon: "ok",   text: <span><b>monitoring_pipeline</b> прошёл успешно — drift PSI <span className="mono">0.07</span>, в норме</span>, sub: "run 4e0a3199 · 48с" },
    { kind: "info", time: "5 ч",   icon: "info", text: <span>Шадоу-версия <b>v7</b> hmeq-credit-scoring набрала AUC <span className="mono">0.851</span></span>, sub: "run 7d1e88c0 · validating" },
    { kind: "ok",   time: "вчера", icon: "ok",   text: <span><b>fraud-anomaly-iforest</b> v12 повышен до Production</span>, sub: "promote · @d.sokolov" },
    { kind: "info", time: "2 д",   icon: "info", text: <span>Снапшот данных <b>hmeq-train-v6</b> создан в MinIO</span>, sub: "5 960 строк · 12 фичей · 4.2 МБ" },
    { kind: "ok",   time: "3 д",   icon: "ok",   text: <span>Backup PostgreSQL завершён, <span className="mono">2.1 ГБ</span></span>, sub: "weekly snapshot" },
  ];
}

function infraServices(state) {
  const base = [
    { name: "fastapi-gateway",   port: 8000, ver: "0.115.0", uptime: "12д 04ч", cpu: 12, mem: 312, status: "ok" },
    { name: "mlflow-tracking",   port: 5000, ver: "2.16.2",  uptime: "12д 04ч", cpu: 6,  mem: 412, status: "ok" },
    { name: "airflow-webserver", port: 8080, ver: "2.10.3",  uptime: "12д 04ч", cpu: 4,  mem: 280, status: "ok" },
    { name: "airflow-scheduler", port: null, ver: "2.10.3",  uptime: "12д 04ч", cpu: 22, mem: 612, status: "ok" },
    { name: "airflow-worker",    port: null, ver: "2.10.3",  uptime: "12д 04ч", cpu: 38, mem: 1024,status: "ok" },
    { name: "postgres-mlflow",   port: 5432, ver: "15.4",    uptime: "12д 04ч", cpu: 3,  mem: 220, status: "ok" },
    { name: "postgres-airflow",  port: 5433, ver: "15.4",    uptime: "12д 04ч", cpu: 4,  mem: 240, status: "ok" },
    { name: "minio",             port: 9000, ver: "RELEASE.2024-08-29", uptime: "12д 04ч", cpu: 8, mem: 480, status: "ok" },
    { name: "redis",             port: 6379, ver: "7.4.1",   uptime: "12д 04ч", cpu: 1,  mem: 84,  status: "ok" },
    { name: "prometheus",        port: 9090, ver: "2.55.0",  uptime: "12д 04ч", cpu: 5,  mem: 360, status: "ok" },
    { name: "grafana",           port: 3001, ver: "11.3.0",  uptime: "12д 04ч", cpu: 2,  mem: 180, status: "ok" },
  ];
  if (state === "incidents") {
    base[4].cpu = 84; base[4].mem = 1820; base[4].status = "warn";
    base[1].status = "ok"; base[1].cpu = 14;
  }
  if (state === "firstrun") {
    return base.map(s => ({ ...s, uptime: "только что", cpu: 1, mem: Math.max(40, s.mem * 0.2 | 0) }));
  }
  return base;
}

window.MOCK = {
  HMEQ_FEATURES,
  STATE_DATA,
  MODELS,
  RUNS,
  DAGS,
  FEATURES_DRIFT,
  feedItems,
  infraServices,
};
