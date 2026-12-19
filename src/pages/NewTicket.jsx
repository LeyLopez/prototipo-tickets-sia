import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { TICKETS } from '../data/seed.js';
import { SLA } from '../data/seed.js';
import { CANALES, CRITERIOS_PRIORIDAD, IMPACTO, PROBABILIDAD, SEVERIDADES, SUBCAUSAS, TIPOS, riskLevel, PRIORIDADES } from '../domain/workflow.js';
import { hotspotCounts } from '../domain/metrics.js';
import { Card, CoverageCell, PrioBadge, RiesgoBadge } from '../components/ui.jsx';

const blank = {
  titulo: '', descripcion: '', solicitante: '', canal: '', origen_externo: false, fecha_limite: '', evidencia: '',
  componentes: [], tipo: '', justificacion_tipo: '', subcausa: '', severidad: '', criterio: '', prioridadManual: '',
  probabilidad: 2, impacto: 2, esfuerzo_estimado_h: '',
};

// Ejemplo para la demo: correctivo en LiquidacionFinanciera.java (dispara R1, R2 y bus factor)
const EJEMPLO = {
  ...blank, titulo: 'Liquidación de matrícula aplica dos veces el recargo por pago extemporáneo',
  descripcion: 'Estudiantes que pagan después de la fecha ordinaria reciben el recargo del 10 % duplicado en la orden de pago.',
  solicitante: 'Tesorería', canal: 'portal', evidencia: 'Orden de pago 88213 + pasos de reproducción',
  componentes: [{ id: 'C01', tipo_impacto: 'DIRECTO' }], tipo: 'CORRECTIVO', subcausa: 'defecto', severidad: 'Alta',
  justificacion_tipo: 'Corrige un defecto que produce valores incorrectos en producción.', criterio: 'P1', probabilidad: 3, impacto: 4, esfuerzo_estimado_h: 12,
};

export default function NewTicket() {
  const { state, dispatch } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const hot = hotspotCounts(state);

  useEffect(() => {
    if (submitted && state.lastCreated) nav(`/ticket/${state.lastCreated}`);
  }, [submitted, state.lastCreated, nav]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const selComps = f.componentes.map((c) => state.components.find((x) => x.id === c.id));
  const hotspotFactor = selComps.some((c) => c.cobertura_est < 20 || c.bus_factor < 2);
  const probEff = Math.min(4, Number(f.probabilidad) + (hotspotFactor ? 1 : 0));
  const score = probEff * Number(f.impacto);
  const riesgo = riskLevel(score);
  const sugerida = f.criterio || '';
  const prioridad = f.prioridadManual || sugerida;

  const warnings = useMemo(() => {
    const w = [];
    selComps.forEach((c) => {
      if (c.cobertura_est < 20 || !c.tiene_pruebas_auto) w.push({ rule: 'R2', text: `${c.clase} tiene cobertura del ${c.cobertura_est} %: QG4 exigirá un sub-ticket Preventivo y QG5 una prueba de caracterización.` });
      if (c.criticidad === 'Alta' && c.bus_factor < 2) w.push({ rule: 'Bus factor', text: `${c.clase} solo lo conoce ${c.custodio_principal}: se exigirá un aprendiz co-responsable y revisión por otra persona.` });
      if ((c.lineas ?? 0) > 2500 || (c.complejidad ?? 0) > 50) w.push({ rule: 'R6', text: `${c.clase} tiene ${c.lineas} líneas y CC ${c.complejidad}: el PR requerirá revisión del Arquitecto.` });
      if (f.tipo === 'PERFECTIVO' && (hot[c.modulo] ?? 0) >= 3) w.push({ rule: 'R1', text: `${c.modulo} es hotspot (${hot[c.modulo]} correctivos en 30 días): QG4 rechazará este perfectivo hasta priorizar su Preventivo.` });
      if (f.tipo === 'CORRECTIVO' && (hot[c.modulo] ?? 0) + 1 >= 3) w.push({ rule: 'R1', text: `Con este ticket ${c.modulo} suma ${(hot[c.modulo] ?? 0) + 1} correctivos en 30 días: se mantiene/activa la regla R1.` });
    });
    if (prioridad === 'P1' && f.tipo === 'CORRECTIVO') w.push({ rule: 'SLA (a)', text: 'P1 correctivo: al cerrar se exigirá análisis de causa raíz.' });
    return w;
  }, [f, selComps, hot, prioridad]);

  const toggleComp = (id) => {
    const has = f.componentes.some((c) => c.id === id);
    setF({ ...f, componentes: has ? f.componentes.filter((c) => c.id !== id) : [...f.componentes, { id, tipo_impacto: 'DIRECTO' }] });
  };
  const setImpacto = (id, tipo_impacto) => setF({ ...f, componentes: f.componentes.map((c) => (c.id === id ? { ...c, tipo_impacto } : c)) });

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!f.titulo.trim()) err.titulo = 'Obligatorio';
    if (!f.descripcion.trim()) err.descripcion = 'Obligatorio';
    if (!f.solicitante.trim()) err.solicitante = 'Obligatorio';
    if (!f.canal) err.canal = 'Seleccione el canal';
    if (!f.evidencia.trim()) err.evidencia = 'QG1 exige evidencia (captura, log o pasos)';
    if (!f.componentes.length) err.componentes = 'Seleccione al menos un componente afectado';
    if (!f.tipo) err.tipo = 'Clasifique según ISO/IEC/IEEE 14764';
    if (!f.severidad) err.severidad = 'Obligatorio';
    if (!prioridad) err.prioridad = 'Seleccione el criterio de impacto o la prioridad';
    if (f.prioridadManual && f.prioridadManual !== sugerida && !f.justificacion_tipo.trim()) err.justificacion_tipo = 'Justifique el cambio de prioridad sugerida';
    setErrors(err);
    if (Object.keys(err).length) {
      dispatch({ type: 'TOAST', text: `QG1: faltan ${Object.keys(err).length} campos obligatorios` });
      return;
    }
    const { criterio, prioridadManual, ...data } = f;
    dispatch({ type: 'CREATE', ticket: { ...TICKETS[0], ...data, ...resetExec, prioridad, riesgo, probabilidad: probEff, impacto: Number(f.impacto), esfuerzo_estimado_h: Number(f.esfuerzo_estimado_h) || 0 } });
    setSubmitted(true);
  };

  const E = ({ k }) => (errors[k] ? <span className="err">{errors[k]}</span> : null);

  return (
    <form className="page" onSubmit={submit} noValidate>
      <div className="page-head">
        <div>
          <h1>Registrar ticket</h1>
          <p className="muted">Campos del modelo de datos (Taller 2, Parte B) · al guardar entra en «Nuevo» y debe pasar QG1</p>
        </div>
        <div className="row gap">
          <button type="button" className="btn btn-ghost-dark" onClick={() => { setF(EJEMPLO); setErrors({}); }}>Cargar ejemplo de demo</button>
          <button type="button" className="btn btn-ghost-dark" onClick={() => { setF(blank); setErrors({}); }}>Limpiar</button>
        </div>
      </div>

      <div className="form-grid">
        <div className="col">
          <Card title="1 · Identificación y origen" subtitle="Mesa de Ayuda · QG1">
            <label>Título <input value={f.titulo} onChange={set('titulo')} placeholder="Resumen del problema o solicitud" /><E k="titulo" /></label>
            <label>Descripción <textarea rows={3} value={f.descripcion} onChange={set('descripcion')} /><E k="descripcion" /></label>
            <div className="two">
              <label>Solicitante <input value={f.solicitante} onChange={set('solicitante')} placeholder="Área o persona" /><E k="solicitante" /></label>
              <label>Canal
                <select value={f.canal} onChange={set('canal')}>
                  <option value="">Seleccione…</option>
                  {Object.entries(CANALES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select><E k="canal" />
              </label>
            </div>
            <div className="two">
              <label>Versión del sistema <input value="v3.4" readOnly /></label>
              <label>Fecha límite externa (opcional) <input type="date" value={f.fecha_limite} onChange={set('fecha_limite')} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={f.origen_externo} onChange={set('origen_externo')} /> Origen externo (proveedor o tercero)</label>
            <label>Evidencia adjunta <input value={f.evidencia} onChange={set('evidencia')} placeholder="Captura, log o pasos de reproducción" /><E k="evidencia" /></label>
          </Card>

          <Card title="2 · Componente afectado" subtitle="Trazabilidad arquitectónica (COMPONENTE_SISTEMA, N:M)">
            <E k="componentes" />
            <table className="table compact comp-pick">
              <thead><tr><th /><th>Clase / componente</th><th>Módulo</th><th>Cobertura</th><th>Bus factor</th><th>Impacto</th></tr></thead>
              <tbody>
                {state.components.map((c) => {
                  const sel = f.componentes.find((x) => x.id === c.id);
                  return (
                    <tr key={c.id} className={sel ? 'sel' : ''}>
                      <td><input type="checkbox" checked={!!sel} onChange={() => toggleComp(c.id)} aria-label={c.clase} /></td>
                      <td className="mono small">{c.clase}{(hot[c.modulo] ?? 0) >= 3 && <span className="flag flag-crit">🔥</span>}</td>
                      <td>{c.modulo}</td>
                      <td><CoverageCell value={c.cobertura_est} /></td>
                      <td className={c.bus_factor < 2 ? 'txt-crit strong' : ''}>{c.bus_factor}</td>
                      <td>{sel && (
                        <select value={sel.tipo_impacto} onChange={(e) => setImpacto(c.id, e.target.value)}>
                          <option>DIRECTO</option><option>INDIRECTO</option>
                        </select>)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="col">
          <Card title="3 · Clasificación ISO/IEC/IEEE 14764" subtitle="Líder de Triaje · QG2">
            <div className="tipo-grid">
              {Object.entries(TIPOS).map(([k, v]) => (
                <label key={k} className={`tipo-opt tipo-${k.toLowerCase()} ${f.tipo === k ? 'on' : ''}`}>
                  <input type="radio" name="tipo" value={k} checked={f.tipo === k} onChange={set('tipo')} />
                  <strong>{v.label}</strong>
                  <span>{v.def}</span>
                </label>
              ))}
            </div>
            <E k="tipo" />
            <div className="two">
              <label>Subcausa raíz
                <select value={f.subcausa} onChange={set('subcausa')}>
                  <option value="">Seleccione…</option>
                  {Object.entries(SUBCAUSAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label>Severidad
                <select value={f.severidad} onChange={set('severidad')}>
                  <option value="">Seleccione…</option>
                  {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
                </select><E k="severidad" />
              </label>
            </div>
            <label>Justificación técnica <textarea rows={2} value={f.justificacion_tipo} onChange={set('justificacion_tipo')} placeholder="¿Por qué es este tipo de mantenimiento? (causa, no síntoma)" /><E k="justificacion_tipo" /></label>
          </Card>

          <Card title="4 · Prioridad SLA y nivel de riesgo" subtitle="Matriz SLA (Parte C.1) · riesgo = probabilidad × impacto">
            <p className="label">Criterio de impacto en el negocio</p>
            <div className="crit-list">
              {CRITERIOS_PRIORIDAD.map((c) => (
                <label key={c.p} className={`crit-opt ${f.criterio === c.p ? 'on' : ''}`}>
                  <input type="radio" name="criterio" value={c.p} checked={f.criterio === c.p} onChange={set('criterio')} />
                  <PrioBadge p={c.p} /> <span>{c.texto}</span>
                </label>
              ))}
            </div>
            <div className="two">
              <label>Prioridad final {sugerida && <span className="muted small">(sugerida: {sugerida})</span>}
                <select value={f.prioridadManual} onChange={set('prioridadManual')}>
                  <option value="">Usar la sugerida</option>
                  {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
                </select><E k="prioridad" />
              </label>
              <label>Esfuerzo estimado (h) <input type="number" min="0" value={f.esfuerzo_estimado_h} onChange={set('esfuerzo_estimado_h')} /></label>
            </div>
            {prioridad && (
              <div className="sla-box">
                <strong>{SLA[prioridad].nombre}</strong> · 1.ª respuesta {SLA[prioridad].primera} · diagnóstico {SLA[prioridad].diagnostico} · resolución {SLA[prioridad].resolucion} · cobertura {SLA[prioridad].cobertura}
              </div>
            )}

            <div className="risk">
              <div>
                <label>Probabilidad de falla al intervenir
                  <select value={f.probabilidad} onChange={set('probabilidad')}>
                    {PROBABILIDAD.map((p, i) => <option key={p} value={i + 1}>{i + 1} · {p}</option>)}
                  </select>
                </label>
                <label>Impacto si falla
                  <select value={f.impacto} onChange={set('impacto')}>
                    {IMPACTO.map((p, i) => <option key={p} value={i + 1}>{i + 1} · {p}</option>)}
                  </select>
                </label>
                {hotspotFactor && <p className="small txt-alert">Factor hotspot: el componente tiene cobertura &lt; 20 % o bus factor 1 → probabilidad +1 (efectiva: {probEff}).</p>}
              </div>
              <div className="matrix" aria-label="Matriz de riesgo">
                {[4, 3, 2, 1].map((p) => [1, 2, 3, 4].map((i) => {
                  const lvl = riskLevel(p * i);
                  return <span key={`${p}${i}`} className={`cell r-${lvl === 'Crítico' ? 'crit' : lvl === 'Alto' ? 'alert' : lvl === 'Medio' ? 'watch' : 'ok'} ${p === probEff && i === Number(f.impacto) ? 'me' : ''}`}>{p * i}</span>;
                }))}
                <span className="axis-y">Probabilidad ↑</span><span className="axis-x">Impacto →</span>
              </div>
            </div>
            <p className="result">Resultado: <strong>{probEff} × {f.impacto} = {score}</strong> <RiesgoBadge r={riesgo} /> {prioridad && <PrioBadge p={prioridad} />}</p>
          </Card>

          {warnings.length > 0 && (
            <Card title="Reglas de gobernanza que se activarán" className="warn-card">
              <ul className="rules">{warnings.map((w, i) => <li key={i}><span className="rule">{w.rule}</span>{w.text}</li>)}</ul>
            </Card>
          )}

          <div className="actions">
            <button type="button" className="btn btn-ghost-dark" onClick={() => nav('/tickets')}>Cancelar</button>
            <button type="submit" className="btn btn-primary">Registrar ticket</button>
          </div>
        </div>
      </div>
    </form>
  );
}

const resetExec = {
  id: '', fecha_cierre: '', decision_triaje: null, motivo_rechazo: '', radio_impacto: 0, dependencias_externas: '', riesgos_tecnicos: '',
  posicion_backlog: null, desarrollador: '', aprendiz: '', sprint: '', bloqueos: [], estado_previo: null, rama_git: '', id_commit: '', url_pr: '',
  plan_rollback: '', num_reaperturas: 0, smoke_test_ok: null, rollback_ejecutado: false, pruebas: [], esfuerzo_real_h: 0, deuda_tecnica_generada: false,
  lecciones: '', notificado_solicitante: false, vinculados: [], padre: null, origen_regla: null, checks: {}, cerrado_en_demo: false, version_sistema: 'v3.4',
};
