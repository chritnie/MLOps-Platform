/* global React */
// Charts module: line chart (latency / requests), area chart, drift heatmap.

const LineChart = ({ series, width = 600, height = 180, yLabel = "", xLabels = [] }) => {
  const padL = 32, padR = 12, padT = 12, padB = 22;
  const w = width - padL - padR, h = height - padT - padB;
  const all = series.flatMap(s => s.data);
  const min = 0;
  const max = Math.max(...all) * 1.1;
  const sx = (i, n) => padL + (i / (n - 1)) * w;
  const sy = (v) => padT + h - (v / (max - min || 1)) * h;
  const yticks = 4;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <g className="chart-grid">
        {Array.from({ length: yticks + 1 }).map((_, i) => {
          const y = padT + (i / yticks) * h;
          return <line key={i} x1={padL} x2={width - padR} y1={y} y2={y} />;
        })}
      </g>
      <g className="chart-axis">
        {Array.from({ length: yticks + 1 }).map((_, i) => {
          const v = (max - min) * (1 - i / yticks);
          const y = padT + (i / yticks) * h;
          return <text key={i} x={padL - 6} y={y + 3} textAnchor="end">{Math.round(v)}</text>;
        })}
      </g>
      {xLabels.map((lab, i) => (
        <text key={i} className="chart-axis" x={sx(i, xLabels.length)} y={height - 6} textAnchor="middle">{lab}</text>
      ))}
      {series.map((s, si) => {
        const n = s.data.length;
        const d = s.data.map((v, i) => `${i === 0 ? "M" : "L"}${sx(i, n).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
        const area = `${d} L${sx(n - 1, n).toFixed(1)},${padT + h} L${sx(0, n).toFixed(1)},${padT + h} Z`;
        return (
          <g key={si}>
            {s.area ? <path d={area} fill={s.fill || "var(--accent-dim)"} /> : null}
            <path d={d} fill="none" stroke={s.color || "var(--accent)"} strokeWidth="1.6" strokeLinecap="round" strokeDasharray={s.dashed ? "3 3" : "0"} />
          </g>
        );
      })}
    </svg>
  );
};

const DriftHeatmap = ({ rows, days = 14, alertThreshold = 0.20 }) => {
  const cellColor = (v) => {
    if (v < 0.05) return "oklch(0.30 0.02 250)";
    if (v < 0.10) return "oklch(0.55 0.15 165 / 0.55)";
    if (v < 0.15) return "oklch(0.70 0.16 130 / 0.6)";
    if (v < 0.20) return "oklch(0.78 0.16 78 / 0.7)";
    if (v < 0.30) return "oklch(0.74 0.18 50 / 0.8)";
    return           "oklch(0.70 0.20 24 / 0.9)";
  };
  const dayLabels = Array.from({ length: days }, (_, i) => i === days - 1 ? "сегодня" : `−${days - 1 - i}д`);
  return (
    <div className="heatmap" style={{ gridTemplateColumns: `120px repeat(${days}, 1fr)` }}>
      <div></div>
      {dayLabels.map((d, i) => <div key={i} className="heatmap__col-label">{d}</div>)}
      {rows.map((r, ri) => (
        <React.Fragment key={ri}>
          <div className="heatmap__hlabel">{r.name}</div>
          {r.cells.slice(0, days).map((v, ci) => (
            <div
              key={ci}
              className="heatmap__cell"
              style={{ background: cellColor(v) }}
              title={`${r.name} · ${dayLabels[ci]} · PSI ${v.toFixed(3)}`}
            />
          ))}
        </React.Fragment>
      ))}
    </div>
  );
};

const RingGauge = ({ value, max = 1, label, sub, kind = "ok", size = 92 }) => {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / max);
  const colors = { ok: "var(--ok)", warn: "var(--warn)", err: "var(--err)", info: "var(--info)", accent: "var(--accent)" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--bg-3)" strokeWidth="6" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={colors[kind]}
          strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size/2} ${size/2})`} />
        <text x={size/2} y={size/2 + 4} textAnchor="middle" fontFamily="var(--mono)" fontSize="16" fontWeight="500" fill="var(--fg)">
          {typeof value === "number" ? value.toFixed(2) : value}
        </text>
      </svg>
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 500 }}>{label}</div>
        <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{sub}</div>
      </div>
    </div>
  );
};

Object.assign(window, { LineChart, DriftHeatmap, RingGauge });
