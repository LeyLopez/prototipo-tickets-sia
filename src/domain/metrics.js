// SLA, hotspots, KPIs (Parte D del Taller 2) y alertas automáticas.
import { SLA, KPI_BASE, HOTSPOT_BASE, MODULE_COVERAGE, CORE_MODULES } from '../data/seed.js';
import { governance, OPEN, ticketComponents } from './workflow.js';

const HOUR = 3600 * 1000;
const ms = (d) => new Date(d).getTime();

export function blockedHours(t, now) {
  return t.bloqueos.reduce((acc, b) => acc + Math.max(0, (ms(b.fecha_fin || now) - ms(b.fecha_inicio)) / HOUR), 0);
}

export function computeSla(t, now) {
  const pol = SLA[t.prioridad];
  if (!pol) return null;
  const end = t.fecha_cierre || now;
  let totalH = pol.horas;
  let regla = `Resolución ${pol.resolucion}`;
  // Adaptativo P1 con fecha externa: 240 h y nunca después de fecha_limite − 15 días
  if (t.prioridad === 'P1' && t.tipo === 'ADAPTATIVO' && t.fecha_limite) {
    const tope = ms(t.fecha_limite) - 15 * 24 * HOUR;
    totalH = (tope - ms(t.fecha_creacion)) / HOUR;
    regla = `Adaptativo con fecha externa: tope ${fmtDate(new Date(tope).toISOString())} (fecha límite − 15 días)`;
  }
  const usedH = Math.max(0, (ms(end) - ms(t.fecha_creacion)) / HOUR - blockedHours(t, end));
  const pct = Math.round((usedH / totalH) * 100);
  const reached = pol.escalamiento.filter((e) => pct >= e.pct);
  const esc = reached[reached.length - 1] || null;
  return { pol, pct, usedH, totalH, regla, esc, paused: t.estado === 'BLOQUEADO', closed: !OPEN(t) };
}

export function slaColor(pct) {
  if (pct >= 100) return 'crit';
  if (pct >= 80) return 'alert';
  if (pct >= 50) return 'watch';
  return 'ok';
}

// Correctivos en 30 días por módulo: base histórica + correctivos registrados en el prototipo
export function hotspotCounts(state) {
  const counts = { ...HOTSPOT_BASE };
  state.tickets.filter((t) => t.creado_en_demo && t.tipo === 'CORRECTIVO').forEach((t) => {
    [...new Set(ticketComponents(t, state.components).map((c) => c.modulo))].forEach((m) => { counts[m] = (counts[m] ?? 0) + 1; });
  });
  return counts;
}

const demoEvents = (state, codigo, filter = () => true) =>
  state.tickets.flatMap((t) => t.historial.filter((h) => h.demo && h.codigo === codigo).map(() => t)).filter(filter);

export function computeKpis(state) {
  const closedDemo = state.tickets.filter((t) => t.cerrado_en_demo);
  const d = KPI_BASE.dic;
  const cerrados = d.cerrados + closedDemo.length;
  const correctivos = d.correctivos + closedDemo.filter((t) => t.tipo === 'CORRECTIVO').length;
  const reactivo = (correctivos / cerrados) * 100;

  const isCore = (t) => governance(t, state, {}).core;
  const regresiones = KPI_BASE.regresiones.regresiones + demoEvents(state, 'T11', isCore).length + demoEvents(state, 'T13', isCore).length;
  const desplegados = KPI_BASE.regresiones.desplegadosCore + demoEvents(state, 'QG6', isCore).length;
  const densidad = (regresiones / desplegados) * 100;

  const mttr = ((KPI_BASE.mttrPagos.actual - KPI_BASE.mttrPagos.anterior) / KPI_BASE.mttrPagos.anterior) * 100;

  const deuda = d.deudaGenerada + closedDemo.filter((t) => t.deuda_tecnica_generada).length;
  const pagada = d.preventivosDeudaCerrados + closedDemo.filter((t) => t.tipo === 'PREVENTIVO' && t.subcausa === 'deuda_tecnica').length;
  const icnd = ((deuda - pagada) / cerrados) * 100;

  const fallidos = KPI_BASE.cambios.fallidos + demoEvents(state, 'T13').length;
  const despliegues = KPI_BASE.cambios.despliegues + demoEvents(state, 'QG6').length;
  const cfr = (fallidos / despliegues) * 100;

  const criticos = state.components.filter((c) => c.criticidad === 'Alta');
  const minBus = Math.min(...criticos.map((c) => c.bus_factor));

  return {
    reactivo: { valor: reactivo, correctivos, cerrados, status: reactivo > 45 ? 'crit' : reactivo > 40 ? 'watch' : 'ok' },
    densidad: { valor: densidad, regresiones, desplegados, status: densidad > 10 ? 'crit' : densidad > 7 ? 'watch' : 'ok' },
    mttr: { valor: mttr, ...KPI_BASE.mttrPagos, status: mttr > 25 ? 'alert' : mttr > 10 ? 'watch' : 'ok' },
    icnd: { valor: icnd, deuda, pagada, cerrados, status: icnd > 10 ? 'crit' : icnd > 0 ? 'watch' : 'ok' },
    cfr: { valor: cfr, fallidos, despliegues, status: cfr > 15 ? 'crit' : 'ok' },
    bus: { valor: minBus, status: minBus < 2 ? 'alert' : 'ok' },
    serie: [...KPI_BASE.serieReactivo, { mes: 'Dic', valor: Math.round(reactivo * 10) / 10 }],
  };
}

export function hotspotRows(state) {
  const counts = hotspotCounts(state);
  return Object.entries(counts)
    .map(([modulo, n]) => ({ modulo, n, cobertura: MODULE_COVERAGE[modulo] ?? '—', r1: n >= 3 }))
    .sort((a, b) => b.n - a.n);
}

const SEV = { crit: 0, alert: 1, watch: 2, ok: 3 };

export function computeAlerts(state) {
  const alerts = [];
  const counts = hotspotCounts(state);
  const now = state.clock;
  Object.entries(counts).filter(([, n]) => n >= 3).forEach(([m, n]) => {
    const prev = state.tickets.find((t) => t.tipo === 'PREVENTIVO' && OPEN(t) && ticketComponents(t, state.components).some((c) => c.modulo === m));
    alerts.push({ status: 'crit', titulo: `R1 · ${m}: ${n} correctivos en 30 días`, accion: prev ? `Sub-ticket preventivo ${prev.id} vinculado` : 'Pendiente crear sub-ticket preventivo', link: prev?.id });
  });
  const touched = new Set(state.tickets.filter(OPEN).flatMap((t) => t.componentes.map((c) => c.id)));
  const low = state.components.filter((c) => touched.has(c.id) && c.cobertura_est < 20).sort((a, b) => a.cobertura_est - b.cobertura_est);
  const liq = low.find((c) => c.id === 'C01');
  if (liq) alerts.push({ status: 'crit', titulo: `R2 · ${liq.clase}: cobertura ${liq.cobertura_est} %`, accion: 'QG4 exige preventivo vinculado y QG5 prueba de caracterización' });
  const others = low.filter((c) => c !== liq);
  if (others.length) alerts.push({ status: 'crit', titulo: `R2 · ${others.length} componentes más con cobertura < 20 % en tickets abiertos`, accion: others.map((c) => `${c.clase.replace('.java', '')} ${c.cobertura_est} %`).join(' · ') });
  state.components.filter((c) => c.criticidad === 'Alta' && c.bus_factor < 2).forEach((c) => {
    alerts.push({ status: 'alert', titulo: `Bus factor = ${c.bus_factor} en ${c.clase}`, accion: 'Pareja obligatoria + ticket de transferencia de conocimiento (30 días)' });
  });
  state.tickets.filter(OPEN).forEach((t) => {
    const s = computeSla(t, now);
    if (s && s.pct >= 50 && s.esc) alerts.push({ status: s.pct >= 100 ? 'crit' : s.pct >= 80 ? 'alert' : 'watch', titulo: `SLA ${t.id} (${t.prioridad}) al ${s.pct} %`, accion: `Escalado ${s.esc.nivel}: ${s.esc.quien}`, link: t.id });
    if (t.estado === 'BLOQUEADO') {
      const b = t.bloqueos[t.bloqueos.length - 1];
      alerts.push({ status: 'watch', titulo: `${t.id} bloqueado: ${b?.motivo}`, accion: `Dueño: ${b?.dueno} · límite ${b?.fecha_limite} · SLA pausado`, link: t.id });
    }
  });
  const pctPrev = (KPI_BASE.sprint.preventivoH / KPI_BASE.sprint.capacidadH) * 100;
  if (pctPrev < 20) alerts.push({ status: 'watch', titulo: `Capacidad preventiva ${KPI_BASE.sprint.nombre}: ${pctPrev.toFixed(0)} % < 20 %`, accion: 'Planificación del sprint bloqueada (R3)' });
  state.tickets.filter((t) => t.esfuerzo_real_h > 0 && t.esfuerzo_estimado_h > 0).forEach((t) => {
    const dev = (Math.abs(t.esfuerzo_real_h - t.esfuerzo_estimado_h) / t.esfuerzo_estimado_h) * 100;
    if (dev > 30) alerts.push({ status: 'alert', titulo: `Desviación de estimación ${dev.toFixed(0)} % en ${t.id}`, accion: 'Módulo más complejo de lo estimado (2.ª y 5.ª Ley)', link: t.id });
  });
  const k = computeKpis(state);
  alerts.push({ status: k.cfr.status, titulo: `Tasa de fallo de cambios: ${k.cfr.valor.toFixed(0)} % (umbral 15 %)`, accion: k.cfr.status === 'ok' ? 'Sin acción' : 'Revisar efectividad de QG5–QG7' });
  return alerts.sort((a, b) => SEV[a.status] - SEV[b.status]);
}

export function ticketFlags(t, state, hotspots) {
  const g = governance(t, state, hotspots);
  const s = computeSla(t, state.clock);
  return {
    hotspot: g.hotModules.length > 0,
    lowCov: g.lowCov.length > 0,
    busLow: g.busLow.length > 0,
    bigClass: g.bigClass.length > 0,
    blocked: t.estado === 'BLOQUEADO',
    slaBreach: s && OPEN(t) && s.pct >= 100,
    minCov: g.comps.length ? Math.min(...g.comps.map((c) => c.cobertura_est)) : null,
  };
}

export function fmtDate(iso, withTime = false) {
  if (!iso) return '—';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  const date = `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
  return withTime ? `${date} ${p(d.getHours())}:${p(d.getMinutes())}` : date;
}
