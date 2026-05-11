import React from 'react';
import { Card, Icon, StatusPill } from '../components/primitives.jsx';
import MOCK from '../data/mock.jsx';

const PipelinesScreen = ({ state }) => {
  const dags = MOCK.DAGS[state];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Пайплайны</h1>
          <p className="lede">Apache Airflow · {dags.length} DAG'ов · scheduler healthy</p>
        </div>
        <div className="row gap-8">
          <button className="btn btn--ghost btn--sm"><Icon name="external" size={12} /> Airflow UI</button>
          <button className="btn btn--primary btn--sm"><Icon name="plus" size={12} /> Новый DAG</button>
        </div>
      </div>

      <Card title="DAG'и" sub="REGISTERED" flush>
        <table className="t">
          <thead>
            <tr><th>Имя</th><th>Расписание</th><th>Последний запуск</th><th>Статус</th><th>Длит.</th><th>Следующий</th><th></th></tr>
          </thead>
          <tbody>
            {dags.length === 0 ? <tr><td colSpan={7}><div className="empty"><div className="empty__icon"><Icon name="git" size={18}/></div><h3>DAG'и не загружены</h3><div>Поместите .py файл в <span className="mono">airflow/dags/</span> и перезапустите scheduler</div></div></td></tr> :
              dags.map((d, i) => (
                <tr key={i}>
                  <td>
                    <div className="row gap-8">
                      <Icon name="git" size={13} />
                      <div>
                        <div style={{ fontWeight: 500 }}>{d.name}</div>
                        <div className="mono muted-2" style={{ fontSize: 10.5 }}>airflow/dags/{d.name}.py</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="tag mono">{d.schedule}</span></td>
                  <td className="muted">{d.last === "never" ? "—" : (d.last === "running" ? "выполняется" : (state === "incidents" ? (d.last === "failed" ? "9 ч назад" : "недавно") : "недавно"))}</td>
                  <td><StatusPill status={d.last} /></td>
                  <td className="tnum muted">{d.duration}</td>
                  <td className="muted">{d.next}</td>
                  <td><div className="row gap-4"><button className="btn btn--sm btn--ghost"><Icon name="play" size={11} /></button><button className="btn btn--sm btn--ghost"><Icon name="more" size={12} /></button></div></td>
                </tr>
              ))}
          </tbody>
        </table>
      </Card>

      <div className="grid">
        <Card title="ct_pipeline · граф задач" sub="LATEST RUN">
          <div className="arch">
            {[
              { n: "fetch_hmeq",       v: "data.py:24",    s: state === "firstrun" ? "idle" : "ok" },
              { n: "validate_schema",  v: "data.py:67",    s: state === "firstrun" ? "idle" : (state === "incidents" ? "warn" : "ok") },
              { n: "split_train_test", v: "data.py:104",   s: state === "firstrun" ? "idle" : "ok" },
              { n: "train_gbm",        v: "train.py:18",   s: state === "firstrun" ? "idle" : (state === "incidents" ? "running" : "ok") },
              { n: "evaluate",         v: "train.py:96",   s: state === "firstrun" ? "idle" : (state === "incidents" ? "idle" : "ok") },
              { n: "log_mlflow",       v: "train.py:142",  s: state === "firstrun" ? "idle" : (state === "incidents" ? "idle" : "ok") },
              { n: "register_model",   v: "train.py:188",  s: state === "firstrun" ? "idle" : (state === "incidents" ? "idle" : "ok") },
              { n: "promote_prod",     v: "train.py:226",  s: state === "firstrun" ? "idle" : (state === "incidents" ? "idle" : "ok") },
            ].map((t, i) => (
              <div key={i} className="arch__node">
                <span className={`dot ${t.s === "ok" ? "ok" : t.s === "running" ? "live" : t.s === "warn" ? "warn" : "idle"}`} />
                <div className="flex1">
                  <b>{t.n}</b>
                  <small>{t.v}</small>
                </div>
                {t.s === "running" && <span className="mono" style={{ fontSize: 10.5, color: "var(--accent)" }}>live</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
};

export default PipelinesScreen;
