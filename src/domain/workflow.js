// Ciclo de vida del ticket (BPMN del Taller 2) y compuertas de calidad QG1–QG7
// con las reglas de gobernanza R1–R6 y el protocolo de bus factor (Parte C).
import { CORE_MODULES } from '../data/seed.js';

export const STATES = {
  NUEVO: { label: 'Nuevo / Recibido', short: 'Nuevo' },
  TRIAJE: { label: 'Triaje ISO 14764', short: 'Triaje' },
  ANALISIS: { label: 'Análisis de impacto y riesgo', short: 'Análisis' },
  PRIORIZADO: { label: 'Priorizado en backlog', short: 'Priorizado' },
  EN_EJECUCION: { label: 'En ejecución (rama Git + pruebas)', short: 'En ejecución' },
  REVISION_QA: { label: 'Revisión técnica y QA', short: 'Revisión QA' },
  DESPLIEGUE: { label: 'Despliegue y control de configuración', short: 'Despliegue' },
  CERRADO: { label: 'Cerrado (auditado)', short: 'Cerrado' },
  BLOQUEADO: { label: 'Bloqueado', short: 'Bloqueado' },
  ROLLBACK: { label: 'Rollback', short: 'Rollback' },
  RECHAZADO: { label: 'Rechazado', short: 'Rechazado' },
};

export const MAIN_FLOW = ['NUEVO', 'TRIAJE', 'ANALISIS', 'PRIORIZADO', 'EN_EJECUCION', 'REVISION_QA', 'DESPLIEGUE', 'CERRADO'];
export const SIDE_STATES = ['BLOQUEADO', 'ROLLBACK', 'RECHAZADO'];
export const OPEN = (t) => !['CERRADO', 'RECHAZADO'].includes(t.estado);

export const TIPOS = {
  CORRECTIVO: { label: 'Correctivo', def: 'Corrige defectos descubiertos después de la entrega (reactivo).' },
  ADAPTATIVO: { label: 'Adaptativo', def: 'Ajusta el sistema a cambios del entorno: proveedores, normas, plataforma.' },
  PERFECTIVO: { label: 'Perfectivo', def: 'Mejora rendimiento, mantenibilidad o agrega capacidades solicitadas.' },
  PREVENTIVO: { label: 'Preventivo', def: 'Detecta y corrige fallas latentes o deuda antes de que se manifiesten.' },
};

export const SUBCAUSAS = {
  defecto: 'Defecto en producción', cambio_externo_proveedor: 'Cambio externo / proveedor', nueva_funcion: 'Nueva función',
  rendimiento: 'Rendimiento', deuda_tecnica: 'Deuda técnica', pruebas_caracterizacion: 'Pruebas de caracterización',
  seguridad: 'Seguridad / vulnerabilidad', normativo: 'Cambio normativo',
};

export const CANALES = { portal: 'Portal', correo: 'Correo', proveedor: 'Proveedor', monitoreo: 'Monitoreo' };
export const PRIORIDADES = ['P1', 'P2', 'P3', 'P4'];
export const RIESGOS = ['Crítico', 'Alto', 'Medio', 'Bajo'];
export const SEVERIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];
export const MOTIVOS_RECHAZO = ['Duplicado', 'No reproducible', 'Fuera de alcance', 'Sin respuesta del solicitante'];

// Matriz RACI y transición de cada compuerta (Parte A del Taller 2)
export const GATES = {
  QG1: { from: 'NUEVO', to: 'TRIAJE', titulo: 'Registrar y validar ticket', ejecuta: 'MA', raci: { MA: 'R', LT: 'A', DEV: 'I', QA: '–', GC: '–' }, boton: 'Validar registro → Triaje' },
  QG2: { from: 'TRIAJE', to: 'ANALISIS', titulo: 'Triaje y clasificación ISO 14764 · ¿Procede?', ejecuta: 'LT', raci: { MA: 'C', LT: 'A/R', DEV: 'C', QA: 'I', GC: 'I' }, boton: 'Sí, procede → Análisis' },
  QG3: { from: 'ANALISIS', to: 'PRIORIZADO', titulo: 'Analizar impacto y riesgo', ejecuta: 'DEV', raci: { MA: 'I', LT: 'A', DEV: 'R', QA: 'C', GC: 'C' }, boton: 'Impacto analizado → Backlog' },
  QG4: { from: 'PRIORIZADO', to: 'EN_EJECUCION', titulo: 'Priorizar y pasar a ejecución', ejecuta: 'LT', raci: { MA: 'C', LT: 'A/R', DEV: 'C', QA: 'I', GC: 'I' }, boton: 'Iniciar ejecución' },
  QG5: { from: 'EN_EJECUCION', to: 'REVISION_QA', titulo: 'Entregar a revisión QA', ejecuta: 'DEV', raci: { MA: 'I', LT: 'A', DEV: 'R', QA: 'C', GC: 'I' }, boton: 'Enviar a revisión QA' },
  QG6: { from: 'REVISION_QA', to: 'DESPLIEGUE', titulo: 'Revisión técnica · ¿Regresión aprobada?', ejecuta: 'QA', raci: { MA: '–', LT: 'I', DEV: 'C', QA: 'A/R', GC: 'I' }, boton: 'Regresión aprobada → Desplegar' },
  QG7: { from: 'DESPLIEGUE', to: 'CERRADO', titulo: 'Desplegar · ¿Smoke test OK? · Auditar y cerrar', ejecuta: 'GC', raci: { MA: 'R', LT: 'A', DEV: 'I', QA: 'C', GC: 'R' }, boton: 'Smoke OK · Auditar y cerrar' },
};
export const GATE_BY_STATE = Object.fromEntries(Object.entries(GATES).map(([k, g]) => [g.from, k]));

// ---------- Contexto de gobernanza de un ticket ----------
export function ticketComponents(t, components) {
  return t.componentes.map((c) => ({ ...components.find((x) => x.id === c.id), tipo_impacto: c.tipo_impacto })).filter((c) => c.id);
}

export function governance(t, state, hotspots) {
  const comps = ticketComponents(t, state.components);
  const lowCov = comps.filter((c) => c.cobertura_est < 20 || !c.tiene_pruebas_auto);
  const busLow = comps.filter((c) => c.criticidad === 'Alta' && c.bus_factor < 2);
  const bigClass = comps.filter((c) => (c.lineas ?? 0) > 2500 || (c.complejidad ?? 0) > 50);
  const modules = [...new Set(comps.map((c) => c.modulo))];
  const hotModules = modules.filter((m) => (hotspots[m] ?? 0) >= 3);
  const children = state.tickets.filter((x) => x.padre === t.id);
  const linkedPreventive = t.tipo === 'PREVENTIVO' || children.some((x) => x.tipo === 'PREVENTIVO' && x.estado !== 'RECHAZADO');
  const debtTicket = children.find((x) => x.origen_regla === 'R4');
  // R1: hay un preventivo del módulo ya priorizado (o más avanzado)?
  const preventivePrioritized = (mod) => state.tickets.some((x) =>
    x.tipo === 'PREVENTIVO' && x.id !== t.id &&
    ['PRIORIZADO', 'EN_EJECUCION', 'REVISION_QA', 'DESPLIEGUE', 'CERRADO', 'BLOQUEADO'].includes(x.estado) &&
    ticketComponents(x, state.components).some((c) => c.modulo === mod));
  const r1Block = t.tipo === 'PERFECTIVO' ? hotModules.filter((m) => !preventivePrioritized(m)) : [];
  const core = modules.some((m) => CORE_MODULES.includes(m));
  return { comps, lowCov, busLow, bigClass, modules, hotModules, linkedPreventive, debtTicket, r1Block, core, children };
}

const names = (arr) => arr.map((c) => c.clase).join(', ');

// Condiciones verificables de cada compuerta. auto = el sistema la evalúa con los datos; si no, la marca el rol.
export function gateItems(gateId, t, g) {
  const items = [];
  const add = (id, label, opts = {}) => items.push({ id, label, ...opts });
  if (gateId === 'QG1') {
    add('id', 'ID único asignado (TK-nn)', { auto: true, value: !!t.id });
    add('datos', 'Descripción, canal, solicitante y fecha completos', { auto: true, value: !!(t.titulo && t.descripcion && t.solicitante && t.canal && t.fecha_creacion), field: 'descripcion' });
    add('evidencia', 'Evidencia adjunta (captura, log o pasos de reproducción)', { auto: true, value: !!t.evidencia, field: 'evidencia' });
    add('duplicados', 'Duplicados descartados');
  }
  if (gateId === 'QG2') {
    add('tipo', 'Tipo ISO 14764 asignado', { auto: true, value: !!t.tipo });
    add('severidad', 'Severidad identificada', { auto: true, value: !!t.severidad });
    add('modulo', 'Módulo / componente identificado', { auto: true, value: t.componentes.length > 0 });
    add('reproducido', 'Defecto reproducido o requerimiento validado');
  }
  if (gateId === 'QG3') {
    add('impacto', 'Impacto documentado (módulos, dependencias, datos)', { auto: true, value: !!t.riesgos_tecnicos && t.radio_impacto > 0, field: 'riesgos_tecnicos' });
    add('riesgo', 'Riesgo evaluado (probabilidad × impacto)', { auto: true, value: !!t.riesgo });
    add('esfuerzo', 'Esfuerzo estimado (h)', { auto: true, value: t.esfuerzo_estimado_h > 0, field: 'esfuerzo_estimado_h' });
    add('pruebas', 'Estrategia de pruebas definida');
    add('rollback', 'Plan de rollback definido', { auto: true, value: !!t.plan_rollback, field: 'plan_rollback' });
  }
  if (gateId === 'QG4') {
    add('modulo_riesgo', 'No pasa sin módulo identificado ni evaluación de riesgo', { auto: true, value: t.componentes.length > 0 && !!t.riesgo });
    add('asignacion', 'Prioridad, desarrollador y sprint asignados', { auto: true, value: !!(t.prioridad && t.desarrollador && t.sprint), field: 'desarrollador' });
    if (['Crítico', 'Alto'].includes(t.riesgo)) add('ccb', `Aprobación del CCB (riesgo ${t.riesgo})`);
    add('rama', 'Rama Git creada desde la línea base', { auto: true, value: !!t.rama_git, field: 'rama_git' });
    if (g.lowCov.length) add('r2', `R2 · Sub-ticket Preventivo vinculado (cobertura baja en ${names(g.lowCov)})`, { auto: true, value: g.linkedPreventive, rule: 'R2', action: g.linkedPreventive ? null : 'R2' });
    if (g.busLow.length) add('aprendiz', `Bus factor = 1 en ${names(g.busLow)}: co-responsable aprendiz asignado`, { auto: true, value: !!t.aprendiz, rule: 'Bus factor', field: 'aprendiz' });
    g.r1Block.forEach((m) => add('r1_' + m, `R1 · ${m} es hotspot (≥ 3 correctivos/30 d): QG4 rechaza perfectivos hasta priorizar su Preventivo`, { auto: true, value: false, rule: 'R1', hard: true }));
  }
  if (gateId === 'QG5') {
    add('commits', 'Commits con referencia al ticket', { auto: true, value: !!t.id_commit, field: 'id_commit' });
    add('pr', 'Pull request abierto con documentación actualizada', { auto: true, value: !!t.url_pr, field: 'url_pr' });
    add('ci', 'Pruebas unitarias y CI en verde');
    add('estatico', 'Análisis estático sin hallazgos críticos');
    if (g.lowCov.length) add('caracterizacion', `R2 · Prueba de caracterización que reproduce el caso antes de modificar ${names(g.lowCov)}`, { rule: 'R2' });
    if (g.busLow.length) add('aprendiz_commit', `El aprendiz (${t.aprendiz || 'sin asignar'}) hizo al menos un commit del cambio`, { rule: 'Bus factor' });
    if (g.bigClass.length) add('r6', `R6 · Revisión obligatoria del Arquitecto (${g.bigClass.map((c) => `${c.clase}: ${c.lineas ?? '—'} líneas, CC ${c.complejidad ?? '—'}`).join('; ')})`, { rule: 'R6' });
    if (t.num_reaperturas >= 2) add('r5', `R5 · ${t.num_reaperturas} reaperturas: análisis de causa raíz (5 porqués) revisado por el Arquitecto`, { rule: 'R5' });
  }
  if (gateId === 'QG6') {
    add('regresion', 'Evidencia de prueba de regresión (informe adjunto)');
    add('defectos', 'Sin defectos críticos o altos abiertos');
    add('review', g.busLow.length ? `Revisión de código aprobada por alguien distinto al custodio principal (${g.busLow[0].custodio_principal})` : 'Revisión de código aprobada', { rule: g.busLow.length ? 'Bus factor' : null });
    add('plan', 'Plan de despliegue y rollback validado', { auto: true, value: !!t.plan_rollback, field: 'plan_rollback' });
  }
  if (gateId === 'QG7') {
    add('smoke', 'Smoke test exitoso en producción');
    add('baseline', 'Etiqueta y línea base registradas');
    add('aceptacion', 'Aceptación del solicitante');
    add('trazabilidad', 'Trazabilidad ticket – PR – build – release verificada', { auto: true, value: !!(t.rama_git && t.id_commit && t.url_pr) });
    add('esfuerzo_real', 'Esfuerzo real registrado', { auto: true, value: t.esfuerzo_real_h > 0, field: 'esfuerzo_real_h' });
    add('auditoria', 'Lista de auditoría firmada');
    if (t.deuda_tecnica_generada) add('r4', 'R4 · deuda_tecnica_generada = true: ticket Preventivo de deuda creado y vinculado', { auto: true, value: !!g.debtTicket, rule: 'R4', action: g.debtTicket ? null : 'R4' });
    if (t.prioridad === 'P1' && t.tipo === 'CORRECTIVO') add('rca', 'Análisis de causa raíz obligatorio (P1 correctivo)', { rule: 'SLA (a)' });
    if (g.busLow.length) add('ficha', `Ficha de ${names(g.busLow)} actualizada (runbook, reglas de negocio) y pruebas como documentación`, { rule: 'Bus factor' });
  }
  if (gateId === 'T14') {
    add('restaurada', 'Producción restaurada y verificada');
    add('incidente', 'Incidente y causa raíz registrados');
  }
  return items.map((it) => ({ ...it, ok: it.auto ? !!it.value : !!t.checks?.[gateId]?.[it.id] }));
}

// ---------- Riesgo y prioridad (formulario de registro) ----------
export const PROBABILIDAD = ['Rara', 'Posible', 'Probable', 'Casi segura'];
export const IMPACTO = ['Menor', 'Moderado', 'Mayor', 'Severo'];
export function riskLevel(score) {
  if (score >= 12) return 'Crítico';
  if (score >= 8) return 'Alto';
  if (score >= 4) return 'Medio';
  return 'Bajo';
}
export const CRITERIOS_PRIORIDAD = [
  { p: 'P1', texto: 'Servicio caído, bloqueo de proceso masivo (matrícula, pagos, notas), pérdida de datos o incumplimiento legal/proveedor inminente' },
  { p: 'P2', texto: 'Función importante degradada para un grupo amplio, con alternativa manual costosa' },
  { p: 'P3', texto: 'Falla parcial con alternativa razonable o mejora perfectiva solicitada por un área' },
  { p: 'P4', texto: 'Cosmético, consulta, mejora menor o deuda técnica sin impacto visible' },
];
