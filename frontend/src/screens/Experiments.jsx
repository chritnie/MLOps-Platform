import React from 'react';
import { Card, Icon, StatusPill } from '../components/primitives.jsx';
import MOCK from '../data/mock.jsx';

const ExperimentsScreen = ({ state }) => {
  const runs = MOCK.RUNS[state];
  const experiments = state === "firstrun" ? [] : [
    { id: "1", name: "hmeq-credit-scoring", runs: 28, last: "5 ч назад", best: 0.851 },
    { id: "2", name: "hmeq-collections-priority", runs: 14, last: "11 дн назад", best: 0.789 },
    { id: "3", name: "fraud-anomaly-iforest", runs: 42, last: "вчера", best: 0.829 },
    { id: "4", name: "_default", runs: 6, last: "1 мес назад", best: null },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Эксперименты</h1>
          <p className="lede">MLflow Tracking · {experiments.length} экспериментов · {runs.length} runs за 30 дней</p>
        </div>
        <div className="row gap-8">
          <div className="search"><Icon name="search" size={12} /> <span>params, metrics, tags…</span><kbd>⌘K</kbd></div>
          <button className="btn btn--ghost btn--sm"><Icon name="external" size={12} /> MLflow UI</button>
        </div>
      </div>

      {experiments.length === 0 ? (
        <Card title="Эксперименты"><div className="empty"><div className="empty__icon"><Icon name="flask" size={18}/></div><h3>Экспериментов нет</h3><div>Создайте experiment в MLflow или запустите DAG</div></div></Card>
      ) : (
        <div className="grid grid-2-1">
          <Card title="Сравнение runs" sub="ВЫБРАНО 3" right={<button className="btn btn--ghost btn--sm">Сбросить</button>} flush>
            <table className="t">
              <thead>
                <tr><th style={{ width: 28 }}></th><th>Run</th><th>Эксперимент</th><th>Статус</th><th>AUC</th><th>F1</th><th>n_estimators</th><th>max_depth</th><th>learning_rate</th><th>Длит.</th></tr>
              </thead>
              <tbody>
                {[
                  { id: "9c2f4b1a", exp: "hmeq-credit-scoring", st: "success", auc: 0.842, f1: 0.731, ne: 200, md: 5, lr: 0.05, dur: "4м 12с", sel: true },
                  { id: "7d1e88c0", exp: "hmeq-credit-scoring", st: state === "ok" ? "running" : "success", auc: state === "ok" ? null : 0.851, f1: state === "ok" ? null : 0.748, ne: 300, md: 4, lr: 0.03, dur: state === "ok" ? "live" : "5м 04с", sel: true },
                  { id: "1a8b772c", exp: "hmeq-credit-scoring", st: "success", auc: 0.836, f1: 0.722, ne: 150, md: 6, lr: 0.05, dur: "4м 08с", sel: true },
                  { id: "4e0a3199", exp: "fraud-anomaly-iforest", st: "success", auc: 0.812, f1: 0.611, ne: 100, md: null, lr: null, dur: "1м 48с" },
                  { id: "2b9c50a8", exp: "hmeq-collections-priority", st: "success", auc: 0.789, f1: 0.692, ne: 250, md: 5, lr: 0.05, dur: "3м 02с" },
                  { id: "ee44c019", exp: "hmeq-credit-scoring", st: "failed", auc: null, f1: null, ne: 500, md: 8, lr: 0.10, dur: "0м 22с" },
                  { id: "112bc908", exp: "hmeq-credit-scoring", st: "success", auc: 0.821, f1: 0.711, ne: 200, md: 5, lr: 0.07, dur: "4м 02с" },
                ].map((r, i) => (
                  <tr key={i} style={{ background: r.sel ? "var(--bg-2)" : undefined }}>
                    <td><input type="checkbox" defaultChecked={r.sel} style={{ accentColor: "oklch(0.86 0.20 128)" }} /></td>
                    <td><span className="mono" style={{ fontSize: 11 }}>{r.id}</span></td>
                    <td>{r.exp}</td>
                    <td><StatusPill status={r.st} /></td>
                    <td className="tnum">{r.auc ? r.auc.toFixed(3) : "—"}</td>
                    <td className="tnum">{r.f1 ? r.f1.toFixed(3) : "—"}</td>
                    <td className="tnum muted">{r.ne}</td>
                    <td className="tnum muted">{r.md ?? "—"}</td>
                    <td className="tnum muted">{r.lr ?? "—"}</td>
                    <td className="tnum muted">{r.dur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Эксперименты" sub="REGISTRY" flush>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {experiments.map((e, i) => (
                <div key={i} style={{ padding: "10px 14px", borderBottom: "1px solid var(--line-soft)", display: "flex", alignItems: "center", gap: 10 }}>
                  <Icon name="flask" size={13} />
                  <div className="flex1">
                    <div style={{ fontWeight: 500, fontSize: 12.5 }}>{e.name}</div>
                    <div className="mono muted-2" style={{ fontSize: 10.5 }}>id: {e.id} · {e.runs} runs · {e.last}</div>
                  </div>
                  {e.best ? <span className="tag mono">AUC {e.best.toFixed(3)}</span> : <span className="muted-2 mono" style={{ fontSize: 10.5 }}>—</span>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
};

export default ExperimentsScreen;
