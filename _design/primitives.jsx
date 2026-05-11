/* global React */
// Small icon set + reusable UI primitives.

const Icon = ({ name, size = 14, stroke = 1.6, ...rest }) => {
  const s = size, sw = stroke;
  const common = { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round", ...rest };
  switch (name) {
    case "home":     return <svg {...common}><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>;
    case "box":      return <svg {...common}><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg>;
    case "flask":    return <svg {...common}><path d="M9 3h6"/><path d="M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6A2 2 0 0 0 20 19l-6-10V3"/></svg>;
    case "git":      return <svg {...common}><circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M8 7v3a3 3 0 0 0 3 3h2a3 3 0 0 0 3-3V7"/><path d="M12 13v3"/></svg>;
    case "activity": return <svg {...common}><path d="M3 12h4l3-9 4 18 3-9h4"/></svg>;
    case "server":   return <svg {...common}><rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><circle cx="7" cy="7.5" r=".4"/><circle cx="7" cy="16.5" r=".4"/></svg>;
    case "search":   return <svg {...common}><circle cx="11" cy="11" r="6.5"/><path d="M21 21l-5.5-5.5"/></svg>;
    case "bell":     return <svg {...common}><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>;
    case "plus":     return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>;
    case "play":     return <svg {...common}><path d="M6 4l14 8-14 8z"/></svg>;
    case "chevron":  return <svg {...common}><path d="M9 18l6-6-6-6"/></svg>;
    case "check":    return <svg {...common}><path d="M5 12l5 5L20 7"/></svg>;
    case "x":        return <svg {...common}><path d="M6 6l12 12M18 6L6 18"/></svg>;
    case "alert":    return <svg {...common}><path d="M12 3l10 18H2z"/><path d="M12 10v5"/><circle cx="12" cy="18" r=".4"/></svg>;
    case "info":     return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 8v.5M12 11v6"/></svg>;
    case "cloud":    return <svg {...common}><path d="M7 18a4 4 0 0 1-.6-7.96 6 6 0 0 1 11.66 1.5A4 4 0 0 1 17 18z"/></svg>;
    case "external": return <svg {...common}><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>;
    case "filter":   return <svg {...common}><path d="M3 5h18l-7 9v6l-4-2v-4z"/></svg>;
    case "refresh":  return <svg {...common}><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>;
    case "more":     return <svg {...common}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>;
    case "arrow-up": return <svg {...common}><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>;
    case "arrow-dn": return <svg {...common}><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg>;
    case "arrow-rt": return <svg {...common}><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>;
    case "minus":    return <svg {...common}><path d="M5 12h14"/></svg>;
    case "clock":    return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;
    case "db":       return <svg {...common}><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>;
    case "tag":      return <svg {...common}><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.2"/></svg>;
    case "copy":     return <svg {...common}><rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/></svg>;
    case "diamond":  return <svg {...common}><path d="M12 3l9 9-9 9-9-9z"/></svg>;
    default:         return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
  }
};

const Pill = ({ kind = "neutral", children, dot = false }) => (
  <span className={`pill ${kind === "neutral" ? "" : `pill--${kind}`}`}>
    {dot ? <span className={`dot ${kind === "ok" ? "ok" : kind === "err" ? "err" : kind === "warn" ? "warn" : kind === "accent" ? "live" : "idle"}`} /> : null}
    {children}
  </span>
);

const StatusPill = ({ status }) => {
  const map = {
    Production: { kind: "accent", dot: true,  label: "Production" },
    Staging:    { kind: "info",   dot: false, label: "Staging" },
    Archived:   { kind: "neutral", dot: false, label: "Archived" },
    success:    { kind: "ok",    dot: true,  label: "success" },
    failed:     { kind: "err",   dot: true,  label: "failed" },
    running:    { kind: "accent",dot: true,  label: "running" },
    warn:       { kind: "warn",  dot: true,  label: "warn" },
    queued:     { kind: "info",  dot: false, label: "queued" },
    never:      { kind: "neutral", dot: false, label: "не запускался" },
    ok:         { kind: "ok",    dot: true,  label: "ok" },
  };
  const cfg = map[status] || { kind: "neutral", dot: false, label: status };
  return <Pill kind={cfg.kind} dot={cfg.dot}>{cfg.label}</Pill>;
};

const Sparkline = ({ data, width = 64, height = 28, stroke = "var(--accent)" }) => {
  if (!data || !data.length) return <svg width={width} height={height} />;
  const min = Math.min(...data), max = Math.max(...data);
  const r = max - min || 1;
  const sx = (i) => (i / (data.length - 1)) * width;
  const sy = (v) => height - ((v - min) / r) * (height - 4) - 2;
  const d = data.map((v, i) => `${i === 0 ? "M" : "L"}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg width={width} height={height}>
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={sx(data.length - 1)} cy={sy(last)} r="1.8" fill={stroke} />
    </svg>
  );
};

const Delta = ({ d }) => {
  if (!d) return null;
  const cls = d.err ? "down" : d.warn ? "down" : d.dir;
  const ic = d.dir === "up" ? "arrow-up" : d.dir === "down" ? "arrow-dn" : "minus";
  return (
    <span className={`pulse-cell__delta ${cls}`}>
      <Icon name={ic} size={10} stroke={2} />
      {d.text}
    </span>
  );
};

const PulseCell = ({ p }) => (
  <div className="pulse-cell">
    <div className="pulse-cell__label">
      <span className={`dot ${p.delta?.err ? "err" : p.delta?.warn ? "warn" : "ok"}`} />
      {p.label}
    </div>
    <div className="pulse-cell__value">
      <span className="tabular">{p.value}</span>
      {p.unit ? <span className="unit">{p.unit}</span> : null}
    </div>
    <Delta d={p.delta} />
    {p.spark && p.spark.length > 0
      ? <div className="pulse-cell__spark"><Sparkline data={p.spark} stroke={p.delta?.err ? "var(--err)" : p.delta?.warn ? "var(--warn)" : "var(--accent)"} /></div>
      : null}
  </div>
);

const Card = ({ title, sub, right, children, flush, style }) => (
  <div className="card" style={style}>
    {(title || sub || right) && (
      <div className="card__head">
        {title ? <span className="card__title">{title}</span> : null}
        {sub ? <span className="card__sub">{sub}</span> : null}
        {right ? <div className="right">{right}</div> : null}
      </div>
    )}
    <div className={`card__body ${flush ? "card__body--flush" : ""}`}>{children}</div>
  </div>
);

const Banner = ({ b }) => {
  if (!b) return null;
  const ic = b.kind === "err" ? "alert" : b.kind === "warn" ? "alert" : "info";
  return (
    <div className={`banner banner--${b.kind}`}>
      <span className="banner__icon"><Icon name={ic} size={18} /></span>
      <div className="flex1">
        <div className="banner__title">{b.title}</div>
        <div className="banner__sub">{b.sub}</div>
      </div>
      <div className="banner__actions">
        {(b.actions || []).map((a, i) => (
          <button key={i} className={`btn btn--sm ${i === 0 ? (b.kind === "err" ? "btn--danger" : "btn--primary") : ""}`}>{a}</button>
        ))}
      </div>
    </div>
  );
};

Object.assign(window, { Icon, Pill, StatusPill, Sparkline, PulseCell, Card, Banner });
