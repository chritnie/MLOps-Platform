import React from 'react';
import { Card, PulseCell, Banner, Icon, StatusPill, Sparkline } from '../components/primitives.jsx';
import { LineChart, DriftHeatmap } from '../components/charts.jsx';
import MOCK from '../data/mock.jsx';

const OverviewScreen = ({ state, onOpenModel, onNavigate }) => {
  const data = MOCK.STATE_DATA[state];
  const models = MOCK.MODELS[state];
  const runs = MOCK.RUNS[state];
  const dags = MOCK.DAGS[state];
  const feed = MOCK.feedItems(state);

  // Latency series (24h)
  const xL = ["00", "04", "08", "12", "16", "20", "сейчас"];
  const reqSeries = state === "firstrun" ? [] : [{
    data: state === "incidents"
      ? [42, 51, 68, 80, 92, 78, 64, 71, 88, 96, 84, 67]
      : [38, 45, 52, 60, 72, 84, 96, 102, 88, 76, 82, 90],
    color: "var(--accent)",
    area: true,
    fill: "var(--accent-dim)",
  }];
  const latSeries = state === "firstrun" ? [] : [
    {
      data: state === "incidents"
        ? [78, 82, 88, 96, 112, 138, 168, 196, 224, 246, 232, 218]
        : [82, 78, 84, 80, 86, 80, 78, 82, 88, 84, 80, 84],
      color: state === "incidents" ? "var(--err)" : "var(--accent)",
    },
    { data: Array(12).fill(state === "incidents" ? 200 : 150), color: "var(--fg-4)", dashed: true },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Обзор платформы</h1>
          <p className="lede">
            {state === "firstrun" && "Платформа развёрнута. Запустите первый ct_pipeline, чтобы зарегистрировать модель."}
            {state === "ok" && "Все системы в норме. 3 модели в Production, 184k запросов за сутки."}
            {state === "incidents" && "Зарегистрирован дрейф данных. Auto-retrain в очереди, требуется внимание."}
          </p>
        </div>
        <div className="page-head__meta">
          <span className="dot live" />
          <span>live · обновлено 2 с назад</span>
          <span className="sep">·</span>
          <span>SLA 99.94%</span>
          <button className="btn btn--ghost btn--sm" style={{ marginLeft: 8 }}><Icon name="refresh" size={12} /></button>
        </div>
      </div>

      <Banner b={data.banner} />

      {/* PULSE STRIP */}
      <div className="pulse-strip">
        {data.pulse.map((p, i) => <PulseCell key={i} p={p} />)}
      </div>

      {/* ACTIVE MODELS */}
      <div className="grid grid-3-2">
        <Card
          title="Активные модели"
          sub={`PRODUCTION · ${models.length}`}
          right={<>
            <button className="btn btn--sm btn--ghost" onClick={() => onNavigate("models")}>Все модели <Icon name="arrow-rt" size={11} /></button>
            <button className="btn btn--sm btn--primary"><Icon name="plus" size={12} /> Зарегистрировать</button>
          </>}
          flush
        >
          {models.length === 0 ? (
            <div className="empty">
              <div className="empty__icon"><Icon name="box" size={18} /></div>
              <h3>Моделей пока нет</h3>
              <div>Запустите DAG <span className="mono">ct_pipeline</span> в Airflow, чтобы обучить и зарегистрировать первую модель.</div>
              <button className="btn btn--primary"><Icon name="play" size={12} /> Запустить ct_pipeline</button>
            </div>
          ) : (
            <table className="t">
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>Версия</th>
                  <th>AUC</th>
                  <th>Запр/24ч</th>
                  <th>P95</th>
                  <th>Drift</th>
                  <th style={{ width: 80 }}>Тренд</th>
                  <th style={{ width: 28 }}></th>
                </tr>
              </thead>
              <tbody>
                {models.map((m, i) => (
                  <tr key={i} onClick={() => onOpenModel(m)} style={{ cursor: "pointer" }}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className={`dot ${m.alert ? "err" : "ok"}`} />
                        <div>
                          <div style={{ fontWeight: 500 }}>{m.name}</div>
                          <div className="mono muted-2" style={{ fontSize: 10.5 }}>{m.framework}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="tag mono">v{m.version}</span></td>
                    <td className="tnum">{m.auc.toFixed(3)}</td>
                    <td className="tnum">{m.requests24h.toLocaleString("ru-RU")}</td>
                    <td className="tnum" style={{ color: m.latencyP95 > 200 ? "var(--err)" : m.latencyP95 > 150 ? "var(--warn)" : undefined }}>
                      {m.latencyP95}<span className="muted-2"> мс</span>
                    </td>
                    <td className="tnum" style={{ color: m.driftPsi > 0.20 ? "var(--err)" : m.driftPsi > 0.10 ? "var(--warn)" : undefined }}>
                      {m.driftPsi.toFixed(2)}
                    </td>
                    <td><Sparkline data={m.spark} width={70} height={22} stroke={m.alert === "drift" ? "var(--err)" : "var(--accent)"} /></td>
                    <td><Icon name="chevron" size={14} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        {/* RECENT FEED */}
        <Card
          title="События"
          sub="LIVE · 24Ч"
          right={<button className="btn btn--ghost btn--sm"><Icon name="filter" size={11} /> Фильтр</button>}
          flush
          style={{ maxHeight: 460, display: "flex", flexDirection: "column" }}
        >
          <div className="feed" style={{ overflowY: "auto" }}>
            {feed.map((f, i) => (
              <div key={i} className="feed__row">
                <span className={`feed__icon ${f.icon}`}>
                  <Icon name={f.icon === "ok" ? "check" : f.icon === "err" ? "alert" : f.icon === "warn" ? "alert" : "info"} size={14} stroke={2} />
                </span>
                <div>
                  <div className="feed__msg">{f.text}</div>
                  <div className="feed__sub">{f.sub}</div>
                </div>
                <span className="feed__when">{f.time}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-2">
        <Card title="Запросы /predict" sub="24Ч · QPS" right={
          <div className="tabs">
            <button aria-selected="true">1ч</button>
            <button>24ч</button>
            <button>7д</button>
            <button>30д</button>
          </div>
        }>
          {reqSeries.length === 0
            ? <div className="empty"><div className="empty__icon"><Icon name="activity" size={18} /></div><h3>Нет трафика</h3><div>Метрики появятся после первого запроса к /predict</div></div>
            : <LineChart series={reqSeries} xLabels={xL} height={180} width={600} />}
        </Card>
        <Card title="Latency P50 / P95 / P99" sub="мс · цель 200мс" right={
          <div className="row">
            <span className="row gap-4"><span className="dot" style={{ background: "var(--accent)" }} /><span className="muted mono" style={{ fontSize: 10.5 }}>P95</span></span>
            <span className="row gap-4"><span style={{ width: 8, height: 1, background: "var(--fg-4)", display: "inline-block" }}/><span className="muted mono" style={{ fontSize: 10.5 }}>SLO</span></span>
          </div>
        }>
          {latSeries.length === 0
            ? <div className="empty"><div className="empty__icon"><Icon name="clock" size={18} /></div><h3>Нет замеров</h3><div>Метрики появятся после первого запроса к /predict</div></div>
            : <LineChart series={latSeries} xLabels={xL} height={180} width={600} />}
        </Card>
      </div>

      {/* DRIFT HEATMAP + DAG TIMELINE */}
      <div className="grid grid-2-1">
        <Card
          title="Дрейф признаков · hmeq-credit-scoring"
          sub="14Д · PSI"
          right={
            <div className="row gap-12">
              <div className="row gap-4 mono" style={{ fontSize: 10.5, color: "var(--fg-3)" }}>
                <span>0.0</span>
                <div style={{ width: 80, height: 6, borderRadius: 3, background: "linear-gradient(90deg, oklch(0.30 0.02 250), oklch(0.55 0.15 165), oklch(0.78 0.16 78), oklch(0.70 0.20 24))" }} />
                <span>≥0.30</span>
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => onNavigate("monitoring")}>Подробно <Icon name="arrow-rt" size={11} /></button>
            </div>
          }
        >
          {state === "firstrun"
            ? <div className="empty"><div className="empty__icon"><Icon name="activity" size={18} /></div><h3>Эталонный распределение не зафиксировано</h3><div>monitoring_pipeline создаст baseline после первого обучения</div></div>
            : <DriftHeatmap rows={MOCK.FEATURES_DRIFT} days={14} />}
        </Card>

        <Card title="Сводка дня" sub="DAILY">
          <dl className="kv" style={{ gap: "8px 16px" }}>
            <dt>Успешных DAG runs</dt>
            <dd>{state === "firstrun" ? "—" : state === "incidents" ? <span><span style={{ color: "var(--err)" }}>2</span> / 24</span> : "24 / 24"}</dd>
            <dt>Среднее время CT-пайплайна</dt>
            <dd>{state === "firstrun" ? "—" : "4м 12с"}</dd>
            <dt>Сэкономлено vs ручной</dt>
            <dd>{state === "firstrun" ? "—" : <span style={{ color: "var(--accent)" }}>−68%</span>}</dd>
            <dt>Артефактов в MinIO</dt>
            <dd>{state === "firstrun" ? "0" : "1 247"}</dd>
            <dt>Активных experiments</dt>
            <dd>{state === "firstrun" ? "0" : "8"}</dd>
            <dt>Последнее обучение</dt>
            <dd>{state === "firstrun" ? "—" : state === "incidents" ? "5 ч назад" : "2 дня назад"}</dd>
            <dt>Шадоу-моделей</dt>
            <dd>{state === "firstrun" ? "0" : "2"}</dd>
            <dt>Открытых инцидентов</dt>
            <dd style={{ color: state === "incidents" ? "var(--err)" : undefined }}>
              {state === "firstrun" ? "0" : state === "incidents" ? "2" : "0"}
            </dd>
          </dl>
        </Card>
      </div>

      {/* DAG GANTT + INFRA */}
      <div className="grid grid-2-1">
        <Card
          title="Airflow · DAG runs"
          sub="ПОСЛЕДНИЕ 12Ч"
          right={<button className="btn btn--ghost btn--sm" onClick={() => onNavigate("pipelines")}>Все пайплайны <Icon name="arrow-rt" size={11} /></button>}
        >
          <div className="gantt">
            {dags.length === 0 ? (
              <div className="empty"><div className="empty__icon"><Icon name="git" size={18} /></div><h3>DAG'и не запускались</h3><div>Триггерните <span className="mono">ct_pipeline</span> через Airflow UI или CLI</div></div>
            ) : dags.map((d, i) => (
              <div key={i} className="gantt__row">
                <div className="gantt__name">
                  <Icon name="git" size={12} />
                  <div>
                    <div>{d.name}</div>
                    <div className="mono muted-2" style={{ fontSize: 10 }}>{d.schedule}</div>
                  </div>
                </div>
                <div className="gantt__track">
                  {d.lane.map((b, bi) => (
                    <div
                      key={bi}
                      className={`gantt__bar gantt__bar--${b.t}`}
                      style={{ left: `${b.s}%`, width: `${b.d}%` }}
                    >
                      {b.d > 10 ? d.duration : ""}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {dags.length > 0 && (
              <div className="gantt__axis">
                <div></div>
                <div className="gantt__axis-ticks">
                  {["−12ч","−10ч","−8ч","−6ч","−4ч","−2ч","сейчас"].map((t, i) => <span key={i}>{t}</span>)}
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card title="Инфраструктура" sub="11 СЕРВИСОВ" right={<button className="btn btn--ghost btn--sm" onClick={() => onNavigate("infra")}><Icon name="external" size={11} /></button>}>
          <div className="storage">
            <div className="storage__row">
              <div className="storage__head"><b>MinIO · артефакты</b><span>{state === "incidents" ? "489 / 600 ГБ" : state === "firstrun" ? "1.2 / 600 ГБ" : "412 / 600 ГБ"}</span></div>
              <div className={`storage__bar ${state === "incidents" ? "warn" : ""}`}><div style={{ width: state === "incidents" ? "82%" : state === "firstrun" ? "0.2%" : "69%" }} /></div>
            </div>
            <div className="storage__row">
              <div className="storage__head"><b>PostgreSQL · MLflow</b><span>{state === "firstrun" ? "0.04 / 50 ГБ" : "2.1 / 50 ГБ"}</span></div>
              <div className="storage__bar"><div style={{ width: state === "firstrun" ? "0.1%" : "4.2%" }} /></div>
            </div>
            <div className="storage__row">
              <div className="storage__head"><b>PostgreSQL · Airflow</b><span>{state === "firstrun" ? "0.02 / 20 ГБ" : "0.6 / 20 ГБ"}</span></div>
              <div className="storage__bar"><div style={{ width: state === "firstrun" ? "0.1%" : "3.0%" }} /></div>
            </div>
            <div className="storage__row">
              <div className="storage__head"><b>Redis · queue</b><span>{state === "incidents" ? "238 МБ · queue 14" : "84 МБ · queue 0"}</span></div>
              <div className={`storage__bar ${state === "incidents" ? "warn" : ""}`}><div style={{ width: state === "incidents" ? "32%" : "8%" }} /></div>
            </div>
          </div>
          <div style={{ borderTop: "1px solid var(--line-soft)", marginTop: 14, paddingTop: 12 }}>
            <div className="row gap-12 mono" style={{ fontSize: 10.5, color: "var(--fg-3)", flexWrap: "wrap" }}>
              <span className="row gap-4"><span className="dot ok" /> 11 healthy</span>
              {state === "incidents" && <span className="row gap-4"><span className="dot warn" /> 1 degraded</span>}
              <span className="row gap-4"><Icon name="cloud" size={11} /> on-prem · docker compose</span>
              <span className="row gap-4"><Icon name="clock" size={11} /> uptime {state === "firstrun" ? "только что" : "12д 04ч"}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* RECENT RUNS */}
      <div className="grid">
        <Card title="Эксперименты MLflow" sub="ПОСЛЕДНИЕ RUNS" right={
          <>
            <div className="search" style={{ minWidth: 180 }}><Icon name="search" size={12} /> <span>Найти run…</span></div>
            <button className="btn btn--ghost btn--sm" onClick={() => onNavigate("experiments")}>Все эксперименты <Icon name="arrow-rt" size={11} /></button>
          </>
        } flush>
          {runs.length === 0 ? (
            <div className="empty">
              <div className="empty__icon"><Icon name="flask" size={18} /></div>
              <h3>Экспериментов пока нет</h3>
              <div>Все обучающие runs MLflow появятся здесь</div>
            </div>
          ) : (
            <table className="t">
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Модель</th>
                  <th>Статус</th>
                  <th>AUC</th>
                  <th>Длительность</th>
                  <th>Commit</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <div className="row gap-8">
                        <span className={`dot ${r.status === "success" ? "ok" : r.status === "failed" ? "err" : "live"}`} />
                        <span className="mono" style={{ fontSize: 11 }}>{r.id}</span>
                      </div>
                    </td>
                    <td>{r.model} <span className="tag mono">v{r.v}</span></td>
                    <td><StatusPill status={r.status} /></td>
                    <td className="tnum">{r.auc ? r.auc.toFixed(3) : <span className="muted-2">—</span>}</td>
                    <td className="tnum muted">{r.dur}</td>
                    <td><span className="tag mono">{r.commit}</span> {r.reason ? <span className="muted-2" style={{ fontSize: 11 }}> · {r.reason}</span> : null}</td>
                    <td><span className="muted mono" style={{ fontSize: 10.5 }}>{r.time}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
};

export default OverviewScreen;
