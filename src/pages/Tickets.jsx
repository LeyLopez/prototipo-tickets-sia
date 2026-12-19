import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { MAIN_FLOW, SIDE_STATES, STATES, TIPOS, PRIORIDADES, RIESGOS, ticketComponents } from '../domain/workflow.js';
import { computeSla, hotspotCounts, slaColor, ticketFlags } from '../domain/metrics.js';
import { EstadoBadge, Flags, Meter, PrioBadge, RiesgoBadge, TipoBadge } from '../components/ui.jsx';

const EMPTY = { tipo: '', estado: '', prioridad: '', riesgo: '', q: '' };

function readView() {
  try { return localStorage.getItem('sia-view') || 'tabla'; } catch { return 'tabla'; }
}

export default function Tickets() {
  const { state } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState(EMPTY);
  const [view, setView] = useState(readView);
  const hot = hotspotCounts(state);
  const changeView = (v) => { setView(v); try { localStorage.setItem('sia-view', v); } catch { /* ignore */ } };

  const rows = useMemo(() => state.tickets
    .filter((t) => (!f.tipo || t.tipo === f.tipo) && (!f.estado || t.estado === f.estado) && (!f.prioridad || t.prioridad === f.prioridad) && (!f.riesgo || t.riesgo === f.riesgo))
    .filter((t) => !f.q || `${t.id} ${t.titulo} ${ticketComponents(t, state.components).map((c) => c.clase).join(' ')}`.toLowerCase().includes(f.q.toLowerCase()))
    .map((t) => ({ t, sla: computeSla(t, state.clock), flags: ticketFlags(t, state, hot), comps: ticketComponents(t, state.components) }))
    .sort((a, b) => a.t.prioridad.localeCompare(b.t.prioridad) || a.t.id.localeCompare(b.t.id)), [state, f]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const active = Object.values(f).some(Boolean);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Bandeja de tickets</h1>
          <p className="muted">Flujo BPMN del Taller 2 · triaje del Taller 1 · {rows.length} de {state.tickets.length} tickets</p>
        </div>
        <div className="row gap">
          <div className="seg" role="tablist">
            <button className={view === 'tabla' ? 'on' : ''} onClick={() => changeView('tabla')}>☰ Lista</button>
            <button className={view === 'kanban' ? 'on' : ''} onClick={() => changeView('kanban')}>▦ Kanban</button>
          </div>
          <Link className="btn btn-primary" to="/nuevo">+ Registrar ticket</Link>
        </div>
      </div>

      <div className="filters card">
        <input placeholder="Buscar por ID, título o clase…" value={f.q} onChange={set('q')} />
        <select value={f.tipo} onChange={set('tipo')} aria-label="Tipo ISO">
          <option value="">Tipo ISO: todos</option>
          {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={f.estado} onChange={set('estado')} aria-label="Estado">
          <option value="">Estado: todos</option>
          {[...MAIN_FLOW, ...SIDE_STATES].map((s) => <option key={s} value={s}>{STATES[s].short}</option>)}
        </select>
        <select value={f.prioridad} onChange={set('prioridad')} aria-label="Prioridad SLA">
          <option value="">Prioridad SLA: todas</option>
          {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={f.riesgo} onChange={set('riesgo')} aria-label="Nivel de riesgo">
          <option value="">Riesgo: todos</option>
          {RIESGOS.map((r) => <option key={r}>{r}</option>)}
        </select>
        {active && <button className="btn btn-ghost-dark" onClick={() => setF(EMPTY)}>Limpiar filtros</button>}
      </div>

      {view === 'tabla' ? (
        <div className="card table-wrap">
          <table className="table clickable">
            <thead>
              <tr><th>ID</th><th>Título</th><th>Tipo ISO</th><th>Componente</th><th>Prioridad</th><th>Riesgo</th><th>Estado</th><th>SLA consumido</th><th>Gobernanza</th></tr>
            </thead>
            <tbody>
              {rows.map(({ t, sla, flags, comps }) => (
                <tr key={t.id} onClick={() => nav(`/ticket/${t.id}`)}>
                  <td><Link to={`/ticket/${t.id}`} className="mono strong">{t.id}</Link></td>
                  <td className="title-cell">{t.titulo}</td>
                  <td><TipoBadge tipo={t.tipo} /></td>
                  <td className="small">{comps.map((c) => <div key={c.id}>{c.clase}</div>)}</td>
                  <td><PrioBadge p={t.prioridad} /></td>
                  <td><RiesgoBadge r={t.riesgo} /></td>
                  <td><EstadoBadge e={t.estado} /></td>
                  <td className="sla-cell">
                    {sla && (<><Meter pct={sla.pct} status={slaColor(sla.pct)} /><span className="small">{sla.pct} %{sla.paused ? ' · pausa' : ''}{sla.closed ? ' · final' : ''}</span></>)}
                  </td>
                  <td><Flags f={flags} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="empty">Ningún ticket coincide con los filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="kanban">
          {[...MAIN_FLOW, ...SIDE_STATES].map((s) => {
            const col = rows.filter((r) => r.t.estado === s);
            return (
              <div key={s} className={`kcol ${SIDE_STATES.includes(s) ? 'kcol-side' : ''}`}>
                <h3>{STATES[s].short} <span className="count">{col.length}</span></h3>
                {col.map(({ t, sla, flags }) => (
                  <Link key={t.id} to={`/ticket/${t.id}`} className={`kcard border-${t.prioridad?.toLowerCase()}`}>
                    <div className="row between"><span className="mono strong">{t.id}</span><PrioBadge p={t.prioridad} /></div>
                    <p>{t.titulo}</p>
                    <div className="row wrap gap-s"><TipoBadge tipo={t.tipo} /><RiesgoBadge r={t.riesgo} /></div>
                    {sla && <Meter pct={sla.pct} status={slaColor(sla.pct)} />}
                    <Flags f={flags} />
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
