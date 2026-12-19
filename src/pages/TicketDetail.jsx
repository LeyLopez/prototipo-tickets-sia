import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { ROLES, DEVELOPERS } from '../data/seed.js';
import { GATES, GATE_BY_STATE, MAIN_FLOW, STATES, TIPOS, SUBCAUSAS, CANALES, MOTIVOS_RECHAZO, gateItems, governance } from '../domain/workflow.js';
import { computeSla, fmtDate, hotspotCounts, slaColor } from '../domain/metrics.js';
import { Card, CoverageCell, EstadoBadge, Meter, PrioBadge, RiesgoBadge, TipoBadge } from '../components/ui.jsx';

const sha = () => Array.from({ length: 40 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean).slice(0, 4).join('-');

function Stepper({ t }) {
  const side = !MAIN_FLOW.includes(t.estado);
  const ref = side ? (t.estado === 'BLOQUEADO' ? t.estado_previo : t.estado === 'ROLLBACK' ? 'DESPLIEGUE' : [...t.historial].reverse().find((h) => MAIN_FLOW.includes(h.desde))?.desde) : t.estado;
  const idx = MAIN_FLOW.indexOf(ref);
  return (
    <ol className="stepper">
      {MAIN_FLOW.map((s, i) => {
        const gate = Object.entries(GATES).find(([, g]) => g.to === s)?.[0];
        const cls = i < idx || t.estado === 'CERRADO' ? 'done' : i === idx ? (side ? 'side' : 'current') : '';
        return (
          <li key={s} className={cls}>
            {gate && <span className="gate-tag">{gate}</span>}
            <span className="dot">{i < idx || t.estado === 'CERRADO' ? '✓' : i + 1}</span>
            <span className="lbl">{STATES[s].short}</span>
            {i === idx && side && <span className={`side-tag side-${t.estado.toLowerCase()}`}>{STATES[t.estado].short}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, children, hint }) {
  return <label className="field">{label}{children}{hint && <span className="hint">{hint}</span>}</label>;
}

function GatePanel({ t, g }) {
  const { dispatch } = useStore();
  const [mode, setMode] = useState(null);
  const [form, setForm] = useState({ motivo: MOTIVOS_RECHAZO[0], justificacion: '', dueno: '', fecha_limite: '', resolucion: '', fallidos: 3 });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const gateId = GATE_BY_STATE[t.estado];

  const createSub = (regla) => {
    const comps = regla === 'R2' ? g.lowCov.map((c) => ({ id: c.id, tipo_impacto: 'DIRECTO' })) : t.componentes;
    const nombres = (regla === 'R2' ? g.lowCov : g.comps).map((c) => c.clase).join(', ');
    dispatch({ type: 'CREATE_SUB', parentId: t.id, regla, componentes: comps, nombres });
  };

  if (t.estado === 'CERRADO') {
    return (
      <Card title="Ticket cerrado y auditado" className="gate gate-done">
        <p>Cerrado el <strong>{fmtDate(t.fecha_cierre, true)}</strong> · solicitante notificado · smoke test OK.</p>
        <p className="small muted">Esfuerzo {t.esfuerzo_estimado_h} h estimado vs {t.esfuerzo_real_h} h real · {t.num_reaperturas} reapertura(s) · deuda generada: {t.deuda_tecnica_generada ? 'sí (R4)' : 'no'}</p>
      </Card>
    );
  }
  if (t.estado === 'RECHAZADO') {
    return <Card title="Ticket rechazado (estado terminal)" className="gate gate-rej"><p>Motivo: <strong>{t.motivo_rechazo}</strong>. Justificación registrada en el historial y solicitante notificado.</p></Card>;
  }
  if (t.estado === 'BLOQUEADO') {
    const b = t.bloqueos[t.bloqueos.length - 1] || {};
    return (
      <Card title="⏸ Bloqueado · T9" subtitle="El reloj del SLA está en pausa (causa externa documentada)" className="gate gate-block">
        <dl className="kv">
          <dt>Causa</dt><dd>{b.motivo}</dd><dt>Dueño</dt><dd>{b.dueno}</dd>
          <dt>Fecha límite</dt><dd>{b.fecha_limite}</dd><dt>Desde</dt><dd>{fmtDate(b.fecha_inicio, true)}</dd>
          <dt>Vuelve a</dt><dd>{STATES[t.estado_previo]?.short}</dd>
        </dl>
        <Field label="Evidencia de que el impedimento se resolvió"><textarea rows={2} value={form.resolucion} onChange={set('resolucion')} placeholder="p. ej. Infraestructura validó el driver 42.7.3 con PostgreSQL 10" /></Field>
        <button className="btn btn-primary" disabled={!form.resolucion.trim()} onClick={() => dispatch({ type: 'UNBLOCK', id: t.id, resolucion: form.resolucion })}>Reanudar (T10)</button>
      </Card>
    );
  }
  if (t.estado === 'ROLLBACK') {
    const items = gateItems('T14', t, g);
    return (
      <Card title="↩ Rollback ejecutado · T13" subtitle="Smoke test o health check fallido" className="gate gate-rollback">
        <Checklist t={t} gateId="T14" items={items} />
        <button className="btn btn-primary" disabled={items.some((i) => !i.ok)} onClick={() => dispatch({ type: 'T14', id: t.id })}>Volver a ejecución (T14 retrabajo)</button>
      </Card>
    );
  }

  const gate = GATES[gateId];
  const items = gateItems(gateId, t, g);
  const pending = items.filter((i) => !i.ok);
  const canReject = ['NUEVO', 'TRIAJE', 'ANALISIS'].includes(t.estado);
  const canBlock = ['EN_EJECUCION', 'REVISION_QA', 'DESPLIEGUE'].includes(t.estado);

  return (
    <Card className="gate" title={`${gateId} · ${STATES[gate.from].short} → ${STATES[gate.to].short}`} subtitle={gate.titulo}
      right={<div className="raci" title="Matriz RACI">{Object.entries(gate.raci).map(([r, v]) => <span key={r} className={`raci-${v.includes('A') ? 'a' : v.includes('R') ? 'r' : 'x'}`}><b>{r}</b>{v}</span>)}</div>}>
      <Checklist t={t} gateId={gateId} items={items} onAction={createSub} />
      {pending.length > 0 ? (
        <p className="blocked-msg">🔒 <strong>Compuerta bloqueada:</strong> faltan {pending.length} condición(es). {pending.some((p) => p.hard) && 'Hay una regla de gobernanza que impide el paso.'}</p>
      ) : (
        <p className="ok-msg">✓ Todas las condiciones verificadas · ejecuta: {ROLES[gate.ejecuta]}</p>
      )}
      <div className="gate-actions">
        <button className="btn btn-primary" disabled={pending.length > 0} onClick={() => dispatch({ type: 'ADVANCE', id: t.id, gate: gateId })}>{gate.boton}</button>
        {gateId === 'QG6' && <button className="btn btn-danger" onClick={() => setMode(mode === 'T11' ? null : 'T11')}>✗ Regresión fallida (T11)</button>}
        {gateId === 'QG7' && <button className="btn btn-danger" onClick={() => dispatch({ type: 'T13', id: t.id })}>✗ Smoke fallido → Rollback (T13)</button>}
        {canReject && <button className="btn btn-ghost-dark" onClick={() => setMode(mode === 'reject' ? null : 'reject')}>{gateId === 'QG2' ? 'No procede → Rechazar' : 'Rechazar'}</button>}
        {canBlock && <button className="btn btn-ghost-dark" onClick={() => setMode(mode === 'block' ? null : 'block')}>⏸ Bloquear (T9)</button>}
      </div>

      {mode === 'reject' && (
        <div className="subform">
          <Field label="Motivo válido"><select value={form.motivo} onChange={set('motivo')}>{MOTIVOS_RECHAZO.map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Justificación escrita (visto bueno del Líder)"><textarea rows={2} value={form.justificacion} onChange={set('justificacion')} /></Field>
          <button className="btn btn-danger" disabled={!form.justificacion.trim()} onClick={() => dispatch({ type: 'REJECT', id: t.id, motivo: form.motivo, justificacion: form.justificacion })}>Confirmar rechazo y notificar</button>
        </div>
      )}
      {mode === 'block' && (
        <div className="subform">
          <Field label="Causa del bloqueo"><input value={form.justificacion} onChange={set('justificacion')} placeholder="p. ej. Credenciales del proveedor pendientes" /></Field>
          <div className="two">
            <Field label="Dueño del impedimento"><input value={form.dueno} onChange={set('dueno')} /></Field>
            <Field label="Fecha límite"><input type="date" value={form.fecha_limite} onChange={set('fecha_limite')} /></Field>
          </div>
          <button className="btn btn-primary" disabled={!form.justificacion.trim() || !form.dueno.trim() || !form.fecha_limite} onClick={() => dispatch({ type: 'BLOCK', id: t.id, motivo: form.justificacion, dueno: form.dueno, fecha_limite: form.fecha_limite })}>Registrar bloqueo</button>
        </div>
      )}
      {mode === 'T11' && (
        <div className="subform">
          <Field label="Casos de regresión fallidos (de 140)"><input type="number" min="1" value={form.fallidos} onChange={set('fallidos')} /></Field>
          <p className="small muted">Vuelve a «En ejecución», suma una reapertura y limpia QG5–QG6. Si es P2 sube a P1; con 2 reaperturas se activa R5.</p>
          <button className="btn btn-danger" onClick={() => { dispatch({ type: 'T11', id: t.id, fallidos: Number(form.fallidos) || 1 }); setMode(null); }}>Registrar regresión fallida</button>
        </div>
      )}
    </Card>
  );
}

function Checklist({ t, gateId, items, onAction }) {
  const { dispatch } = useStore();
  return (
    <ul className="checklist">
      {items.map((it) => (
        <li key={it.id} className={`${it.ok ? 'ok' : 'no'} ${it.rule ? 'rule-item' : ''} ${it.hard ? 'hard' : ''}`}>
          {it.auto ? (
            <span className="auto-ind" title="Verificación automática con los datos del ticket">{it.ok ? '✓' : it.hard ? '⛔' : '✗'}</span>
          ) : (
            <input type="checkbox" checked={it.ok} onChange={() => dispatch({ type: 'TOGGLE_CHECK', id: t.id, gate: gateId, item: it.id })} aria-label={it.label} />
          )}
          <span className="it-label">
            {it.rule && <span className="rule">{it.rule}</span>}
            {it.label}
            {it.auto && <span className="auto-tag">{it.hard ? 'bloqueo' : 'auto'}</span>}
            {!it.ok && it.field && <span className="hint"> → complete «{it.field}» en Datos del ticket</span>}
          </span>
          {it.action && onAction && <button className="btn btn-small" onClick={() => onAction(it.action)}>{it.action === 'R2' ? 'Crear sub-ticket preventivo' : 'Crear ticket de deuda'}</button>}
        </li>
      ))}
    </ul>
  );
}

function ExecForm({ t, g }) {
  const { dispatch } = useStore();
  const up = (k, num = false) => (e) => dispatch({ type: 'UPDATE', id: t.id, patch: { [k]: e.target.type === 'checkbox' ? e.target.checked : num ? Number(e.target.value) : e.target.value } });
  const fill = (patch) => dispatch({ type: 'UPDATE', id: t.id, patch });
  const ro = !['NUEVO', 'TRIAJE', 'ANALISIS', 'PRIORIZADO', 'EN_EJECUCION', 'REVISION_QA', 'DESPLIEGUE', 'BLOQUEADO', 'ROLLBACK'].includes(t.estado);
  const prefix = t.tipo === 'CORRECTIVO' ? 'bugfix' : 'feature';
  return (
    <Card title="Datos del ticket" subtitle="Se guardan al escribir · alimentan las verificaciones automáticas">
      <fieldset disabled={ro} className="exec">
        <h4>Registro (QG1)</h4>
        <Field label="Evidencia adjunta"><input value={t.evidencia} onChange={up('evidencia')} placeholder="Captura, log o pasos de reproducción" /></Field>
        <h4>Análisis de impacto (QG3)</h4>
        <Field label="Riesgos técnicos / impacto"><textarea rows={2} value={t.riesgos_tecnicos} onChange={up('riesgos_tecnicos')} /></Field>
        <div className="two">
          <Field label="Radio de impacto (nº componentes)"><input type="number" min="0" value={t.radio_impacto} onChange={up('radio_impacto', true)} /></Field>
          <Field label="Esfuerzo estimado (h)"><input type="number" min="0" value={t.esfuerzo_estimado_h} onChange={up('esfuerzo_estimado_h', true)} /></Field>
        </div>
        <Field label="Plan de rollback"><textarea rows={2} value={t.plan_rollback} onChange={up('plan_rollback')} /></Field>
        <h4>Priorización (QG4)</h4>
        <div className="two">
          <Field label="Desarrollador"><select value={t.desarrollador} onChange={up('desarrollador')}><option value="">—</option>{DEVELOPERS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Sprint"><select value={t.sprint} onChange={up('sprint')}><option value="">—</option><option>Sprint 14</option><option>Sprint 15</option></select></Field>
        </div>
        {g.busLow.length > 0 && (
          <Field label="Aprendiz co-responsable (bus factor = 1)" hint={`Custodio principal: ${g.busLow[0].custodio_principal}`}>
            <select value={t.aprendiz} onChange={up('aprendiz')}><option value="">—</option>{DEVELOPERS.filter((d) => d !== g.busLow[0].custodio_principal).map((d) => <option key={d}>{d}</option>)}</select>
          </Field>
        )}
        <h4>Control de configuración (QG4–QG7)</h4>
        <Field label="Rama Git">
          <div className="with-btn"><input className="mono" value={t.rama_git} onChange={up('rama_git')} /><button type="button" className="btn btn-small" onClick={() => fill({ rama_git: `${prefix}/${t.id}-${slug(t.titulo)}` })}>Generar</button></div>
        </Field>
        <Field label="ID commit (SHA)">
          <div className="with-btn"><input className="mono" value={t.id_commit} onChange={up('id_commit')} /><button type="button" className="btn btn-small" onClick={() => fill({ id_commit: sha() })}>Simular commit</button></div>
        </Field>
        <Field label="URL pull request">
          <div className="with-btn"><input className="mono" value={t.url_pr} onChange={up('url_pr')} /><button type="button" className="btn btn-small" onClick={() => fill({ url_pr: `https://git.empresa.com/sia-academico/pull/${200 + Math.floor(Math.random() * 99)}` })}>Abrir PR</button></div>
        </Field>
        <h4>Esfuerzo y cierre (QG7)</h4>
        <div className="two">
          <Field label="Esfuerzo real (h)"><input type="number" min="0" step="0.5" value={t.esfuerzo_real_h} onChange={up('esfuerzo_real_h', true)} /></Field>
          <label className="check"><input type="checkbox" checked={t.deuda_tecnica_generada} onChange={up('deuda_tecnica_generada')} /> El arreglo generó deuda técnica (R4)</label>
        </div>
        <Field label="Lecciones aprendidas"><textarea rows={2} value={t.lecciones} onChange={up('lecciones')} /></Field>
      </fieldset>
    </Card>
  );
}

export default function TicketDetail() {
  const { id } = useParams();
  const { state } = useStore();
  const t = state.tickets.find((x) => x.id === id);
  if (!t) return <div className="page"><Card title="Ticket no encontrado"><Link to="/tickets">← Volver a la bandeja</Link></Card></div>;
  const hot = hotspotCounts(state);
  const g = governance(t, state, hot);
  const sla = computeSla(t, state.clock);
  const parent = t.padre && state.tickets.find((x) => x.id === t.padre);
  const children = g.children;

  const banners = [];
  g.hotModules.forEach((m) => banners.push({ s: 'crit', r: 'R1', txt: `${m} es hotspot: ${hot[m]} correctivos en 30 días.` }));
  g.lowCov.forEach((c) => banners.push({ s: 'crit', r: 'R2', txt: `${c.clase}: cobertura ${c.cobertura_est} % (< 20 %)${c.tiene_pruebas_auto ? '' : ', sin pruebas automáticas'}. Exige pruebas de caracterización.` }));
  g.busLow.forEach((c) => banners.push({ s: 'alert', r: 'Bus factor', txt: `${c.clase} solo lo conoce ${c.custodio_principal} (bus factor ${c.bus_factor}). Trabajo en pareja obligatorio.` }));
  g.bigClass.forEach((c) => banners.push({ s: 'watch', r: 'R6', txt: `${c.clase}: ${c.lineas} líneas, CC ${c.complejidad}. El PR no puede aumentar el tamaño neto de la clase.` }));
  if (t.num_reaperturas >= 2) banners.push({ s: 'crit', r: 'R5', txt: `${t.num_reaperturas} reaperturas: causa raíz (5 porqués) obligatoria.` });

  return (
    <div className="page">
      <Link to="/tickets" className="back">← Bandeja de tickets</Link>
      <Card className="detail-head">
        <div className="row between wrap gap">
          <div>
            <p className="mono strong big-id">{t.id} {t.origen_regla && <span className="rule">creado por {t.origen_regla}</span>}</p>
            <h1>{t.titulo}</h1>
            <div className="row wrap gap-s">
              <EstadoBadge e={t.estado} /><TipoBadge tipo={t.tipo} /><PrioBadge p={t.prioridad} /><RiesgoBadge r={t.riesgo} />
              <span className="badge">{SUBCAUSAS[t.subcausa] || t.subcausa}</span>
            </div>
          </div>
          {sla && (
            <div className="sla-panel">
              <p className="small muted">SLA {sla.pol.nombre} · {sla.pol.cobertura}</p>
              <p className={`sla-pct txt-${slaColor(sla.pct)}`}>{sla.pct} %<span className="small muted"> consumido{sla.paused ? ' · en pausa' : ''}{sla.closed ? ' · final' : ''}</span></p>
              <Meter pct={sla.pct} status={slaColor(sla.pct)} />
              <p className="small">{Math.round(sla.usedH)} h de {Math.round(sla.totalH)} h · {sla.esc ? <strong>Escalado {sla.esc.nivel}: {sla.esc.quien}</strong> : 'Nivel N1 · sin escalamiento'}</p>
              <p className="small muted">{sla.regla}</p>
            </div>
          )}
        </div>
        <p className="desc">{t.descripcion}</p>
        <Stepper t={t} />
      </Card>

      {banners.length > 0 && (
        <div className="banners">
          {banners.map((b, i) => <div key={i} className={`banner banner-${b.s}`}><span className="rule">{b.r}</span>{b.txt}</div>)}
        </div>
      )}

      <div className="detail-grid">
        <div className="col">
          <GatePanel key={t.estado + t.historial.length} t={t} g={g} />
          <ExecForm t={t} g={g} />
        </div>
        <div className="col">
          <Card title="Control de configuración (SCM)" subtitle="Trazabilidad ticket – rama – commit – PR – despliegue">
            <dl className="kv git">
              <dt>Rama</dt><dd className="mono">{t.rama_git || <span className="txt-crit">sin rama</span>}</dd>
              <dt>Commit</dt><dd className="mono">{t.id_commit ? t.id_commit.slice(0, 10) : '—'}</dd>
              <dt>Pull request</dt><dd className="mono">{t.url_pr ? <span className="pr">⇅ {t.url_pr.replace('https://', '')}</span> : '—'}</dd>
              <dt>Plan de rollback</dt><dd>{t.plan_rollback || <span className="txt-crit">no definido</span>}</dd>
              <dt>Smoke test</dt><dd>{t.smoke_test_ok === null ? 'pendiente' : t.smoke_test_ok ? '✓ OK' : '✗ fallido'}</dd>
              <dt>Rollback ejecutado</dt><dd>{t.rollback_ejecutado ? 'sí' : 'no'}</dd>
              <dt>Reaperturas</dt><dd>{t.num_reaperturas}</dd>
            </dl>
          </Card>

          <Card title="Componentes afectados" subtitle="COMPONENTE_SISTEMA · criticidad, cobertura y custodios">
            <table className="table compact">
              <thead><tr><th>Clase</th><th>Impacto</th><th>Cobertura</th><th>Bus f.</th><th>Líneas / CC</th></tr></thead>
              <tbody>
                {g.comps.map((c) => (
                  <tr key={c.id}>
                    <td><div className="mono small strong">{c.clase}</div><div className="small muted">{c.modulo} · {c.criticidad} · {c.custodio_principal}{c.custodio_secundario ? ` / ${c.custodio_secundario}` : ''}</div></td>
                    <td className="small">{c.tipo_impacto}</td>
                    <td><CoverageCell value={c.cobertura_est} /></td>
                    <td className={c.bus_factor < 2 ? 'txt-crit strong' : ''}>{c.bus_factor}</td>
                    <td className={(c.lineas ?? 0) > 2500 || (c.complejidad ?? 0) > 50 ? 'txt-alert small' : 'small'}>{c.lineas ?? '—'} / {c.complejidad ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Ficha de metadatos" subtitle="Dimensiones del modelo ER">
            <dl className="kv">
              <dt>Solicitante</dt><dd>{t.solicitante} · {CANALES[t.canal]}{t.origen_externo ? ' · origen externo' : ''}</dd>
              <dt>Creado</dt><dd>{fmtDate(t.fecha_creacion, true)}{t.fecha_limite && ` · límite ${fmtDate(t.fecha_limite)}`}</dd>
              <dt>Versión</dt><dd>{t.version_sistema}</dd>
              <dt>Tipo ISO 14764</dt><dd>{TIPOS[t.tipo]?.label} — {t.justificacion_tipo || TIPOS[t.tipo]?.def}</dd>
              <dt>Severidad / riesgo</dt><dd>{t.severidad} · {t.probabilidad} × {t.impacto} = {t.probabilidad * t.impacto} ({t.riesgo})</dd>
              <dt>Evidencia</dt><dd>{t.evidencia || <span className="txt-crit">sin evidencia</span>}</dd>
              <dt>Dependencias</dt><dd>{t.dependencias_externas || '—'}</dd>
              <dt>Asignación</dt><dd>{t.desarrollador || '—'}{t.aprendiz && ` + aprendiz ${t.aprendiz}`} · {t.sprint || 'sin sprint'}</dd>
              {(parent || children.length > 0) && (<><dt>Vinculados</dt><dd>{parent && <>padre <Link to={`/ticket/${parent.id}`}>{parent.id}</Link> </>}{children.map((c) => <Link key={c.id} to={`/ticket/${c.id}`} className="chip">{c.id} · {STATES[c.estado].short}</Link>)}</dd></>)}
            </dl>
          </Card>

          {t.pruebas.length > 0 && (
            <Card title="Evidencia de pruebas">
              <table className="table compact">
                <thead><tr><th>Tipo</th><th>Casos</th><th>Fallidos</th><th>Resultado</th></tr></thead>
                <tbody>
                  {t.pruebas.map((p, i) => (
                    <tr key={i}><td>{p.tipo}</td><td>{p.total}</td><td className={p.fallidos ? 'txt-crit' : ''}>{p.fallidos}</td><td className="small">{p.aprobada === false ? '✗ ' : p.aprobada ? '✓ ' : ''}{p.nota || (p.cobertura ? `cobertura ${p.cobertura} %` : '')}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          <Card title="Historial de estados" subtitle="HISTORIAL_ESTADOS · código de transición, rol y fecha">
            <ol className="timeline">
              {[...t.historial].reverse().map((h, i) => (
                <li key={i} className={h.codigo.startsWith('T') ? 'alt' : ''}>
                  <span className="code">{h.codigo}</span>
                  <div>
                    <strong>{h.desde ? `${STATES[h.desde]?.short} → ` : ''}{STATES[h.hacia]?.short}</strong>
                    <span className="small muted"> · {ROLES[h.rol]} · {fmtDate(h.fecha, true)}</span>
                    {h.comentario && <p className="small">{h.comentario}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
