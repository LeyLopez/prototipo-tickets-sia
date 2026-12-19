import { TIPOS, STATES } from '../domain/workflow.js';

export const STATUS_TEXT = { crit: '▲ CRÍTICO', alert: '▲ ALERTA', watch: '● VIGILAR', ok: '✓ OK' };

export function Semaforo({ status, children }) {
  return <span className={`sem sem-${status}`}>{children || STATUS_TEXT[status]}</span>;
}

export function TipoBadge({ tipo }) {
  if (!tipo) return <span className="badge">Sin tipo</span>;
  return <span className={`badge tipo-${tipo.toLowerCase()}`}>{TIPOS[tipo]?.label}</span>;
}

export function PrioBadge({ p }) {
  return p ? <span className={`badge prio-${p.toLowerCase()}`}>{p}</span> : null;
}

const RIESGO_CLS = { 'Crítico': 'crit', Alto: 'alert', Medio: 'watch', Bajo: 'ok' };
export function RiesgoBadge({ r }) {
  return r ? <span className={`badge riesgo-${RIESGO_CLS[r]}`}>Riesgo {r}</span> : null;
}

export function EstadoBadge({ e }) {
  return <span className={`badge estado estado-${e.toLowerCase()}`}>{STATES[e]?.short || e}</span>;
}

export function Meter({ pct, status, label }) {
  return (
    <div className="meter" title={label}>
      <div className={`meter-fill bg-${status}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

export function CoverageCell({ value }) {
  const status = value < 20 ? 'crit' : value < 50 ? 'watch' : 'ok';
  return (
    <div className="cov">
      <Meter pct={value} status={status} />
      <span className={`txt-${status}`}>{value} %</span>
    </div>
  );
}

export function Flags({ f }) {
  return (
    <span className="flags">
      {f.hotspot && <span className="flag flag-crit" title="Módulo hotspot (R1: ≥ 3 correctivos en 30 días)">🔥 Hotspot</span>}
      {f.lowCov && <span className="flag flag-crit" title="Cobertura < 20 % (R2)">Cob. {f.minCov} %</span>}
      {f.busLow && <span className="flag flag-alert" title="Bus factor = 1 en componente crítico">Bus factor 1</span>}
      {f.blocked && <span className="flag flag-watch" title="Bloqueado: SLA en pausa">⏸ Bloqueado</span>}
      {f.slaBreach && <span className="flag flag-crit" title="SLA vencido">SLA vencido</span>}
    </span>
  );
}

export function Card({ title, subtitle, children, className = '', right }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && (
        <header className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}
