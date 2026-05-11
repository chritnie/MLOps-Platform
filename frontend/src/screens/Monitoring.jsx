import React from 'react';
import { Card, Icon } from '../components/primitives.jsx';
import { DriftHeatmap, RingGauge, LineChart } from '../components/charts.jsx';
import MOCK from '../data/mock.jsx';

const MonitoringScreen = ({ state }) => {
  const noData = state === "firstrun";
  const psi = state === "incidents" ? 0.31 : 0.07;
  const kind = psi > 0.20 ? "err" : psi > 0.10 ? "warn" : "ok";

  const xL = ["−14д", "−12д", "−10д", "−8д", "−6д", "−4д", "−2д", "сегодня"];
  const driftSeries = noData ? [] : [{
    data: state === "incidents"
      ? [0.04, 0.05, 0.05, 0.06, 0.08, 0.12, 0.18, 0.31]
      : [0.05, 0.06, 0.07, 0.05, 0.06, 0.07, 0.08, 0.07],
    color: kind === "err" ? "var(--err)" : kind === "warn" ? "var(--warn)" : "var(--accent)",
    area: true, fill: kind === "err" ? "var(--err-dim)" : "var(--accent-dim)",
  }, { data: Array(8).fill(0.20), color: "var(--fg-4)", dashed: true }];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Мониторинг</h1>
          <p className="lede">Evidently · drift, data quality, performance · обновлено каждые 30 минут</p>
        </div>
        <div className="row gap-8">
          <div className="tabs"><button aria-selected="true">Drift</button><button>Quality</button><button>Performance</button></div>
          <button className="btn btn--ghost btn--sm"><Icon name="external" size={12} /> Evidently отчёт</button>
        </div>
      </div>

      <div className="grid grid-3">
        <Card title="Текущий PSI" sub="hmeq-credit-scoring">
          <RingGauge value={psi} max={0.40} kind={kind} label={kind === "err" ? "Дрейф зафиксирован" : kind === "warn" ? "Внимание" : "В норме"} sub={`порог ${0.20}`} />
        </Card>
        <Card title="Затронутых фичей" sub="ИЗ 12">
          <RingGauge value={state === "incidents" ? 4 : 1} max={12} kind={state === "incidents" ? "err" : "ok"} label={state === "incidents" ? "DEBTINC, DEROG, CLAGE, NINQ" : "только NINQ"} sub="выше порога" />
        </Card>
        <Card title="Качество данных" sub="DAILY">
          <RingGauge value={state === "incidents" ? 0.92 : 0.998} max={1} kind={state === "incidents" ? "warn" : "ok"} label={state === "incidents" ? "Снижено" : "Высокое"} sub={`null ${state === "incidents" ? "5.8" : "0.2"}% · dup ${state === "incidents" ? "1.4" : "0.0"}%`} />
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="PSI · 14 дней" sub="порог 0.20" right={<div className="row gap-8 mono" style={{ fontSize: 10.5, color: "var(--fg-3)" }}><span>текущий</span><span style={{ width: 8, height: 1, background: "var(--fg-4)", display: "inline-block" }} /><span>SLO</span></div>}>
          {noData ? <div className="empty"><div className="empty__icon"><Icon name="activity" size={18}/></div><h3>Нет baseline</h3><div>Зафиксируется после первого обучения</div></div>
            : <LineChart series={driftSeries} xLabels={xL} height={200} width={600} />}
        </Card>

        <Card title="Дрейф по фичам" sub="14Д · PSI">
          {noData ? <div className="empty"><div className="empty__icon"><Icon name="activity" size={18}/></div><h3>Нет baseline</h3></div>
            : <DriftHeatmap rows={MOCK.FEATURES_DRIFT} days={14} />}
        </Card>
      </div>

      <div className="grid">
        <Card title="Распределения признаков · референс vs текущее" sub="HMEQ" flush>
          <table className="t">
            <thead>
              <tr><th>Фича</th><th>Тип</th><th>PSI</th><th>Wasserstein</th><th>Mean reference</th><th>Mean current</th><th>Δ %</th><th>Статус</th></tr>
            </thead>
            <tbody>
              {[
                { n: "DEBTINC", t: "num", psi: state === "incidents" ? 0.42 : 0.04, w: state === "incidents" ? 0.18 : 0.02, ref: 33.78, cur: state === "incidents" ? 41.22 : 33.91, st: state === "incidents" ? "drift" : "ok" },
                { n: "DEROG",   t: "num", psi: state === "incidents" ? 0.28 : 0.06, w: state === "incidents" ? 0.14 : 0.03, ref: 0.25,  cur: state === "incidents" ? 0.62 : 0.27, st: state === "incidents" ? "drift" : "ok" },
                { n: "CLAGE",   t: "num", psi: state === "incidents" ? 0.22 : 0.08, w: state === "incidents" ? 0.11 : 0.04, ref: 179.7, cur: state === "incidents" ? 142.3 : 181.4, st: state === "incidents" ? "drift" : "ok" },
                { n: "NINQ",    t: "num", psi: state === "incidents" ? 0.18 : 0.11, w: 0.07, ref: 1.18, cur: state === "incidents" ? 2.04 : 1.34, st: state === "incidents" ? "warn" : "warn" },
                { n: "LOAN",    t: "num", psi: 0.07, w: 0.04, ref: 18608, cur: 18790, st: "ok" },
                { n: "VALUE",   t: "num", psi: 0.05, w: 0.02, ref: 101776, cur: 102450, st: "ok" },
                { n: "MORTDUE", t: "num", psi: 0.06, w: 0.03, ref: 73761, cur: 74122, st: "ok" },
                { n: "YOJ",     t: "num", psi: 0.04, w: 0.02, ref: 8.92, cur: 9.04, st: "ok" },
                { n: "JOB",     t: "cat", psi: 0.03, w: null, ref: "Other (45%)", cur: "Other (44%)", st: "ok" },
                { n: "REASON",  t: "cat", psi: 0.02, w: null, ref: "DebtCon (69%)", cur: "DebtCon (70%)", st: "ok" },
              ].map((r, i) => (
                <tr key={i}>
                  <td><span className="mono">{r.n}</span></td>
                  <td><span className="tag mono">{r.t}</span></td>
                  <td className="tnum" style={{ color: r.psi > 0.20 ? "var(--err)" : r.psi > 0.10 ? "var(--warn)" : undefined }}>{r.psi.toFixed(3)}</td>
                  <td className="tnum muted">{r.w !== null ? r.w.toFixed(3) : "—"}</td>
                  <td className="tnum muted">{typeof r.ref === "number" ? r.ref.toLocaleString("ru-RU") : r.ref}</td>
                  <td className="tnum">{typeof r.cur === "number" ? r.cur.toLocaleString("ru-RU") : r.cur}</td>
                  <td className="tnum" style={{ color: r.st === "drift" ? "var(--err)" : r.st === "warn" ? "var(--warn)" : "var(--fg-3)" }}>
                    {typeof r.ref === "number" && typeof r.cur === "number" ? `${(((r.cur - r.ref) / r.ref) * 100).toFixed(1)}%` : "—"}
                  </td>
                  <td>{r.st === "drift" ? <span className="pill pill--err"><span className="dot err" />drift</span> : r.st === "warn" ? <span className="pill pill--warn"><span className="dot warn" />warn</span> : <span className="pill pill--ok"><span className="dot ok" />ok</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
};

export default MonitoringScreen;
