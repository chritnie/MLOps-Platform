import React from 'react';
import { Card, Icon } from '../components/primitives.jsx';
import MOCK from '../data/mock.jsx';

const InfraScreen = ({ state }) => {
  const services = MOCK.infraServices(state);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Инфраструктура</h1>
          <p className="lede">11 контейнеров · docker compose · on-prem</p>
        </div>
        <div className="row gap-8">
          <button className="btn btn--ghost btn--sm"><Icon name="external" size={12} /> Grafana</button>
          <button className="btn btn--ghost btn--sm"><Icon name="external" size={12} /> Prometheus</button>
          <button className="btn btn--ghost btn--sm"><Icon name="refresh" size={12} /> Обновить</button>
        </div>
      </div>

      <Card title="Сервисы" sub="DOCKER COMPOSE" flush>
        <table className="t">
          <thead>
            <tr><th>Сервис</th><th>Порт</th><th>Версия</th><th>Uptime</th><th>CPU</th><th>RAM</th><th>Статус</th><th></th></tr>
          </thead>
          <tbody>
            {services.map((s, i) => (
              <tr key={i}>
                <td>
                  <div className="row gap-8">
                    <span className={`dot ${s.status === "ok" ? "ok" : s.status === "warn" ? "warn" : "err"}`} />
                    <span className="mono">{s.name}</span>
                  </div>
                </td>
                <td><span className="tag mono">{s.port ?? "—"}</span></td>
                <td className="mono muted" style={{ fontSize: 11.5 }}>{s.ver}</td>
                <td className="muted">{s.uptime}</td>
                <td>
                  <div className="row gap-8">
                    <div style={{ width: 60, height: 4, background: "var(--bg-3)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: `${s.cpu}%`, height: "100%", background: s.cpu > 70 ? "var(--warn)" : "var(--accent)" }} />
                    </div>
                    <span className="tnum muted" style={{ fontSize: 11 }}>{s.cpu}%</span>
                  </div>
                </td>
                <td className="tnum muted">{s.mem} МБ</td>
                <td>{s.status === "ok" ? <span className="pill pill--ok"><span className="dot ok"/>healthy</span> : s.status === "warn" ? <span className="pill pill--warn"><span className="dot warn"/>degraded</span> : <span className="pill pill--err"><span className="dot err"/>down</span>}</td>
                <td><button className="btn btn--ghost btn--sm"><Icon name="more" size={12} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid grid-2">
        <Card title="Топология" sub="ARCHITECTURE">
          <div className="arch">
            <div className="arch__node"><span className="dot live" /><div><b>FastAPI</b><small>:8000 · gateway</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>MLflow</b><small>:5000 · tracking</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>Airflow</b><small>:8080 · web</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>Grafana</b><small>:3001 · viz</small></div></div>

            <div className="arch__node"><span className="dot ok" /><div><b>Postgres</b><small>:5432 · mlflow</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>Postgres</b><small>:5433 · airflow</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>MinIO</b><small>:9000 · S3 артефакты</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>Prometheus</b><small>:9090 · metrics</small></div></div>

            <div className="arch__node"><span className="dot ok" /><div><b>Redis</b><small>:6379 · queue</small></div></div>
            <div className="arch__node"><span className={`dot ${state === "incidents" ? "warn" : "ok"}`} /><div><b>Worker</b><small>celery · airflow</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>Scheduler</b><small>airflow</small></div></div>
            <div className="arch__node"><span className="dot ok" /><div><b>React UI</b><small>:3000 · vite</small></div></div>
          </div>
        </Card>

        <Card title="Связность" sub="HEALTHCHECKS">
          <table className="t">
            <thead><tr><th>Источник</th><th>→</th><th>Цель</th><th>Latency</th></tr></thead>
            <tbody>
              <tr><td className="mono">fastapi</td><td className="muted">→</td><td className="mono">mlflow</td><td className="tnum">8 мс</td></tr>
              <tr><td className="mono">fastapi</td><td className="muted">→</td><td className="mono">postgres-mlflow</td><td className="tnum">2 мс</td></tr>
              <tr><td className="mono">mlflow</td><td className="muted">→</td><td className="mono">minio</td><td className="tnum">4 мс</td></tr>
              <tr><td className="mono">airflow-scheduler</td><td className="muted">→</td><td className="mono">postgres-airflow</td><td className="tnum">1 мс</td></tr>
              <tr><td className="mono">airflow-worker</td><td className="muted">→</td><td className="mono">redis</td><td className="tnum">1 мс</td></tr>
              <tr><td className="mono">prometheus</td><td className="muted">→</td><td className="mono">fastapi</td><td className="tnum">3 мс</td></tr>
              <tr><td className="mono">grafana</td><td className="muted">→</td><td className="mono">prometheus</td><td className="tnum">2 мс</td></tr>
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
};

export default InfraScreen;
