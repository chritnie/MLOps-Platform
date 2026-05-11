import { useState, useEffect } from 'react';
import { Icon } from './components/primitives.jsx';
import { useTweaks, TweaksPanel, TweakSection, TweakRadio } from './components/tweaks-panel.jsx';
import MOCK from './data/mock.jsx';
import OverviewScreen from './screens/Overview.jsx';
import ModelsScreen from './screens/Models.jsx';
import ExperimentsScreen from './screens/Experiments.jsx';
import PipelinesScreen from './screens/Pipelines.jsx';
import MonitoringScreen from './screens/Monitoring.jsx';
import InfraScreen from './screens/Infra.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const TWEAK_DEFAULTS = { systemState: "ok" };

const NAV = [
  { id: "overview",   label: "Обзор",            icon: "home" },
  { id: "models",     label: "Модели",           icon: "box" },
  { id: "experiments",label: "Эксперименты",     icon: "flask" },
  { id: "pipelines",  label: "Пайплайны",        icon: "git" },
  { id: "monitoring", label: "Мониторинг",       icon: "activity" },
  { id: "infra",      label: "Инфраструктура",   icon: "server" },
];

function App() {
  const [page, setPage] = useState("overview");
  const [openModel, setOpenModel] = useState(null);
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [apiHealth, setApiHealth] = useState(null);
  const state = tweaks.systemState || "ok";

  // Poll /health every 10s
  useEffect(() => {
    const fetchHealth = () => {
      fetch(`${API_URL}/health`)
        .then(r => r.json())
        .then(d => setApiHealth(d))
        .catch(() => setApiHealth({ status: "error", mlflow: "error" }));
    };
    fetchHealth();
    const id = setInterval(fetchHealth, 10000);
    return () => clearInterval(id);
  }, []);

  const counts = {
    overview:    null,
    models:      MOCK.MODELS[state].length || null,
    experiments: state === "firstrun" ? null : 4,
    pipelines:   MOCK.DAGS[state].length || null,
    monitoring:  state === "incidents" ? "alert" : null,
    infra:       null,
  };

  const navAlertOnMonitor = state === "incidents";

  const renderScreen = () => {
    switch (page) {
      case "overview":    return <OverviewScreen state={state} onOpenModel={setOpenModel} onNavigate={setPage} />;
      case "models":      return <ModelsScreen state={state} onOpenModel={setOpenModel} />;
      case "experiments": return <ExperimentsScreen state={state} />;
      case "pipelines":   return <PipelinesScreen state={state} />;
      case "monitoring":  return <MonitoringScreen state={state} />;
      case "infra":       return <InfraScreen state={state} />;
      default:            return null;
    }
  };

  return (
    <div className="app" data-screen-label={`MLOps · ${NAV.find(n => n.id === page)?.label}`}>
      {/* TOPBAR */}
      <div className="topbar">
        <div className="topbar__brand">
          <div className="topbar__brand-mark">M</div>
          <span className="topbar__brand-name">MLOps</span>
          <span className="topbar__brand-sub">/ rikor</span>
        </div>

        <div className="topbar__crumb">
          <span>Платформа</span>
          <Icon name="chevron" size={11} />
          <b>{NAV.find(n => n.id === page)?.label}</b>
        </div>

        <div className="topbar__spacer" />

        <span className={`envchip ${state === "firstrun" ? "staging" : ""}`}>
          <span className="dot" />
          {state === "firstrun" ? "init" : "production"}
        </span>

        {apiHealth && (
          <span className="envchip" title="API Health">
            <span className={`dot ${apiHealth.status === "ok" ? "ok" : "err"}`} />
            API {apiHealth.status === "ok" ? "ok" : "err"}
          </span>
        )}

        <div className="search">
          <Icon name="search" size={12} />
          <span>Найти модель, run, метрику…</span>
          <kbd>⌘K</kbd>
        </div>

        <button className="iconbtn" title="Документация"><Icon name="info" size={14} /></button>
        <button className="iconbtn" title="Уведомления" style={{ position: "relative" }}>
          <Icon name="bell" size={14} />
          {state === "incidents" && <span style={{ position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: "50%", background: "var(--err)", boxShadow: "0 0 6px var(--err)" }} />}
        </button>
        <div className="avatar">AK</div>
      </div>

      {/* RAIL */}
      <nav className="rail">
        <div className="rail__group-label">Платформа</div>
        {NAV.map(n => (
          <button
            key={n.id}
            className="navitem"
            aria-current={page === n.id}
            onClick={() => setPage(n.id)}
          >
            <Icon name={n.icon} size={14} />
            <span>{n.label}</span>
            {n.id === "monitoring" && navAlertOnMonitor
              ? <span className="pulse" />
              : counts[n.id] != null
                ? <span className="count">{counts[n.id]}</span>
                : null}
          </button>
        ))}

        <div className="rail__group-label">Внешние</div>
        {[
          { id: "mlflow",   label: "MLflow",   icon: "flask",   port: ":5500" },
          { id: "airflow",  label: "Airflow",  icon: "git",     port: ":8080" },
          { id: "minio",    label: "MinIO",    icon: "db",      port: ":9001" },
          { id: "grafana",  label: "Grafana",  icon: "activity", port: ":3001" },
          { id: "api-docs", label: "API Docs", icon: "external", port: "/docs" },
        ].map(x => (
          <a key={x.id} className="navitem" target="_blank" rel="noopener" href="#">
            <Icon name={x.icon} size={14} />
            <span>{x.label}</span>
            <span className="count mono">{x.port}</span>
          </a>
        ))}

        <div className="rail__footer">
          <div className="kvline"><span>Кластер</span><b>on-prem · DC1</b></div>
          <div className="kvline"><span>Версия</span><b>v0.1.0</b></div>
          <div className="kvline"><span>Релиз</span><b>2026-04-28</b></div>
          <div className="kvline"><span>Лицензия</span><b>Apache 2.0</b></div>
        </div>
      </nav>

      {/* MAIN */}
      <main className="main">
        {renderScreen()}
      </main>

      {/* MODEL DETAIL DRAWER */}
      {openModel && (
        <>
          <div className="scrim" onClick={() => setOpenModel(null)} />
          <aside className="detail">
            <div className="detail__head">
              <div className="flex1">
                <div className="detail__title">{openModel.name}</div>
                <div className="detail__sub">v{openModel.version} · {openModel.framework} · {openModel.author}</div>
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => setOpenModel(null)}><Icon name="x" size={13} /></button>
            </div>
            <div className="detail__body">
              <div className="row gap-8" style={{ flexWrap: "wrap" }}>
                <span className="pill pill--accent"><span className="dot live" /> Production</span>
                {openModel.shadow ? <span className="pill pill--info">shadow v{openModel.shadow.version}</span> : null}
                {openModel.alert ? <span className="pill pill--err"><span className="dot err"/>{openModel.alert}</span> : null}
              </div>

              <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--fg-4)", marginTop: 18, marginBottom: 8 }}>Метрики качества</h4>
              <dl className="kv">
                <dt>AUC ROC</dt><dd>{openModel.auc.toFixed(3)}</dd>
                <dt>F1</dt><dd>{openModel.f1.toFixed(3)}</dd>
                <dt>KS</dt><dd>{openModel.ks ? openModel.ks.toFixed(3) : "—"}</dd>
                <dt>Drift PSI</dt><dd>{openModel.driftPsi.toFixed(3)}</dd>
              </dl>

              <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--fg-4)", marginTop: 18, marginBottom: 8 }}>Сервинг</h4>
              <dl className="kv">
                <dt>Endpoint</dt><dd>POST /predict/{openModel.name}</dd>
                <dt>Запросов / 24ч</dt><dd>{openModel.requests24h.toLocaleString("ru-RU")}</dd>
                <dt>Latency P50</dt><dd>{Math.round(openModel.latencyP95 * 0.4)} мс</dd>
                <dt>Latency P95</dt><dd>{openModel.latencyP95} мс</dd>
                <dt>Latency P99</dt><dd>{Math.round(openModel.latencyP95 * 1.5)} мс</dd>
              </dl>

              <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--fg-4)", marginTop: 18, marginBottom: 8 }}>Артефакты</h4>
              <div className="col gap-4">
                {[["model.pkl","2.4 МБ"],["requirements.txt","284 Б"],["conda.yaml","412 Б"],["MLmodel","1.2 КБ"]].map(([f,s]) => (
                  <div key={f} className="row gap-8" style={{ fontSize: 12 }}>
                    <Icon name="box" size={12} /><span className="mono">{f}</span>
                    <span className="muted-2 mono" style={{ marginLeft: "auto", fontSize: 11 }}>{s}</span>
                  </div>
                ))}
              </div>

              <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--fg-4)", marginTop: 18, marginBottom: 8 }}>Использование</h4>
              <pre style={{ background: "var(--bg-0)", border: "1px solid var(--line)", borderRadius: 6, padding: 10, fontFamily: "var(--mono)", fontSize: 11, color: "var(--fg-2)", overflowX: "auto", margin: 0 }}>
{`curl -X POST http://api/predict/${openModel.name} \\
  -H "Content-Type: application/json" \\
  -d '{
    "features": {
      "LOAN": 18000, "MORTDUE": 73000,
      "VALUE": 102000, "DEBTINC": 33.5,
      "YOJ": 8, "DEROG": 0, "CLAGE": 180
    }
  }'`}
              </pre>

              <div className="row gap-8 mt-16">
                <button className="btn btn--primary"><Icon name="play" size={12} /> Тест предсказания</button>
                <button className="btn"><Icon name="external" size={12} /> Открыть в MLflow</button>
                <button className="btn btn--ghost"><Icon name="more" size={12} /></button>
              </div>
            </div>
          </aside>
        </>
      )}

      {/* TWEAKS PANEL */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Состояние системы">
          <TweakRadio
            value={state}
            onChange={(v) => setTweak("systemState", v)}
            options={[
              { value: "ok",        label: "Всё ок" },
              { value: "incidents", label: "Инциденты" },
              { value: "firstrun",  label: "Первый запуск" },
            ]}
          />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

export default App;
