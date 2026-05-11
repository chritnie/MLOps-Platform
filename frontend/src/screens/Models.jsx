import React from 'react';
import { Card, Icon, StatusPill, Pill, Sparkline } from '../components/primitives.jsx';
import MOCK from '../data/mock.jsx';

const ModelsScreen = ({ state, onOpenModel }) => {
  const models = MOCK.MODELS[state];
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Модели</h1>
          <p className="lede">Реестр моделей MLflow Model Registry. {models.length} зарегистрированных, фильтр Production.</p>
        </div>
        <div className="row gap-8">
          <div className="search"><Icon name="search" size={12} /> <span>Найти модель…</span><kbd>⌘F</kbd></div>
          <button className="btn btn--ghost btn--sm"><Icon name="filter" size={12} /> Фильтры</button>
          <button className="btn btn--primary btn--sm"><Icon name="plus" size={12} /> Зарегистрировать</button>
        </div>
      </div>

      {models.length === 0 ? (
        <Card title="Реестр моделей" sub="MODEL REGISTRY">
          <div className="empty">
            <div className="empty__icon"><Icon name="box" size={18} /></div>
            <h3>Реестр пуст</h3>
            <div>Запустите <span className="mono">ct_pipeline</span>, чтобы обучить и зарегистрировать первую модель.</div>
            <button className="btn btn--primary"><Icon name="play" size={12} /> Запустить ct_pipeline</button>
          </div>
        </Card>
      ) : (
        <div className="grid">
          {models.map((m, i) => (
            <Card key={i} title={m.name} sub={`v${m.version} · ${m.framework}`} right={
              <>
                <StatusPill status={m.stage} />
                {m.alert ? <Pill kind="err" dot>{m.alert === "drift" ? "drift" : "alert"}</Pill> : null}
                <button className="btn btn--ghost btn--sm" onClick={() => onOpenModel(m)}>Открыть <Icon name="arrow-rt" size={11} /></button>
              </>
            }>
              <div className="grid grid-3" style={{ gap: 14, margin: 0 }}>
                <div>
                  <div className="muted mono" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em" }}>Метрики</div>
                  <dl className="kv mt-8">
                    <dt>AUC</dt><dd>{m.auc.toFixed(3)}</dd>
                    <dt>KS</dt><dd>{m.ks ? m.ks.toFixed(3) : "—"}</dd>
                    <dt>F1</dt><dd>{m.f1.toFixed(3)}</dd>
                    <dt>Drift PSI</dt><dd style={{ color: m.driftPsi > 0.20 ? "var(--err)" : undefined }}>{m.driftPsi.toFixed(2)}</dd>
                  </dl>
                </div>
                <div>
                  <div className="muted mono" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em" }}>Сервинг</div>
                  <dl className="kv mt-8">
                    <dt>Запросов / 24ч</dt><dd>{m.requests24h.toLocaleString("ru-RU")}</dd>
                    <dt>P95 latency</dt><dd style={{ color: m.latencyP95 > 200 ? "var(--err)" : undefined }}>{m.latencyP95} мс</dd>
                    <dt>Автор</dt><dd>{m.author}</dd>
                    <dt>Обновлено</dt><dd>{m.updated}</dd>
                  </dl>
                </div>
                <div>
                  <div className="muted mono" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em" }}>AUC · 48 runs</div>
                  <div className="mt-8"><Sparkline data={m.spark} width={220} height={56} stroke={m.alert ? "var(--err)" : "var(--accent)"} /></div>
                  {m.shadow && (
                    <div className="mt-8" style={{ fontSize: 11.5 }}>
                      <span className="muted">Shadow </span>
                      <span className="tag mono">v{m.shadow.version}</span>
                      <span className="muted"> · AUC {m.shadow.auc.toFixed(3)} · </span>
                      <span style={{ color: "var(--accent)" }}>{m.shadow.status}</span>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
};

export default ModelsScreen;
