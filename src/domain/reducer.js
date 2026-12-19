import { TICKETS, COMPONENTS, SIM_START } from '../data/seed.js';
import { GATES, STATES } from './workflow.js';

export const initialState = () => ({ tickets: structuredClone(TICKETS), components: structuredClone(COMPONENTS), clock: SIM_START, toast: null });

const tick = (clock) => {
  const d = new Date(clock);
  d.setHours(d.getHours() + 1);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

const nextId = (tickets) => {
  const max = Math.max(...tickets.map((t) => parseInt(t.id.replace(/\D/g, ''), 10) || 0));
  return `TK-${String(max + 1).padStart(2, '0')}`;
};

function move(t, codigo, hacia, rol, fecha, comentario = '') {
  return { ...t, estado: hacia, historial: [...t.historial, { codigo, desde: t.estado, hacia, rol, fecha, comentario, demo: true }] };
}

const clearChecks = (t, gates) => ({ ...t, checks: Object.fromEntries(Object.entries(t.checks).filter(([g]) => !gates.includes(g))) });

export function reducer(state, action) {
  const upd = (id, fn) => ({ ...state, tickets: state.tickets.map((t) => (t.id === id ? fn(t) : t)) });
  const now = state.clock;
  switch (action.type) {
    case 'TOGGLE_CHECK': {
      const { id, gate, item } = action;
      return upd(id, (t) => ({ ...t, checks: { ...t.checks, [gate]: { ...(t.checks[gate] || {}), [item]: !t.checks?.[gate]?.[item] } } }));
    }
    case 'UPDATE':
      return upd(action.id, (t) => ({ ...t, ...action.patch }));
    case 'ADVANCE': {
      const g = GATES[action.gate];
      const clock = tick(now);
      let components = state.components;
      let toast = `${action.gate} aprobada: ${action.id} pasó a «${STATES[g.to].short}»`;
      const s = upd(action.id, (t) => {
        let n = move(t, action.gate, g.to, g.ejecuta, clock, action.comentario || '');
        if (action.gate === 'QG2') n.decision_triaje = true;
        if (action.gate === 'QG6') n.pruebas = [...n.pruebas, { tipo: 'REGRESION', total: 140, fallidos: 0, aprobada: true, nota: 'Regresión aprobada en QG6' }];
        if (action.gate === 'QG7') {
          n = { ...n, fecha_cierre: clock, smoke_test_ok: true, notificado_solicitante: true, cerrado_en_demo: true,
            pruebas: [...n.pruebas, { tipo: 'SMOKE', total: 8, fallidos: 0, aprobada: true, nota: 'Smoke test en producción' }] };
          // 5.ª Ley: el aprendiz que trabajó en pareja se convierte en custodio secundario
          if (n.aprendiz) {
            components = components.map((c) => {
              if (n.componentes.some((x) => x.id === c.id) && c.criticidad === 'Alta' && c.bus_factor < 2) {
                toast += ` · Bus factor de ${c.clase}: ${c.bus_factor} → ${c.bus_factor + 1}`;
                return { ...c, bus_factor: c.bus_factor + 1, custodio_secundario: n.aprendiz };
              }
              return c;
            });
          }
        }
        return n;
      });
      return { ...s, components, clock, toast };
    }
    case 'REJECT': {
      const clock = tick(now);
      return { ...upd(action.id, (t) => ({ ...move(t, 'RECH', 'RECHAZADO', 'LT', clock, `${action.motivo}: ${action.justificacion}`), decision_triaje: false, motivo_rechazo: action.motivo, fecha_cierre: clock })), clock, toast: `${action.id} rechazado · solicitante notificado` };
    }
    case 'BLOCK': {
      const clock = tick(now);
      return { ...upd(action.id, (t) => ({ ...move(t, 'T9', 'BLOQUEADO', 'DEV', clock, action.motivo), estado_previo: t.estado,
        bloqueos: [...t.bloqueos, { motivo: action.motivo, dueno: action.dueno, fecha_limite: action.fecha_limite, fecha_inicio: clock, fecha_fin: null, accion_resolucion: '' }] })), clock, toast: `${action.id} bloqueado (T9) · reloj SLA en pausa` };
    }
    case 'UNBLOCK': {
      const clock = tick(now);
      return { ...upd(action.id, (t) => {
        const bloqueos = t.bloqueos.map((b, i) => (i === t.bloqueos.length - 1 ? { ...b, fecha_fin: clock, accion_resolucion: action.resolucion } : b));
        return { ...move(t, 'T10', t.estado_previo || 'EN_EJECUCION', 'LT', clock, action.resolucion), bloqueos, estado_previo: null };
      }), clock, toast: `${action.id} reanudado (T10)` };
    }
    case 'T11': {
      const clock = tick(now);
      let toast = `Regresión fallida: ${action.id} vuelve a ejecución (T11)`;
      const s = upd(action.id, (t) => {
        let n = move(t, 'T11', 'EN_EJECUCION', 'QA', clock, `Regresión no aprobada (${action.fallidos} casos fallidos)`);
        n = clearChecks({ ...n, num_reaperturas: t.num_reaperturas + 1,
          pruebas: [...t.pruebas, { tipo: 'REGRESION', total: 140, fallidos: action.fallidos, aprobada: false, nota: 'Regresión fallida (T11 retrabajo)' }] }, ['QG5', 'QG6']);
        if (t.prioridad === 'P2') { n.prioridad = 'P1'; toast += ' · Regla (b): P2 reabierto sube a P1'; }
        if (n.num_reaperturas >= 2) toast += ' · R5: causa raíz obligatoria';
        return n;
      });
      return { ...s, clock, toast };
    }
    case 'T13': {
      const clock = tick(now);
      return { ...upd(action.id, (t) => ({ ...move(t, 'T13', 'ROLLBACK', 'GC', clock, 'Smoke test / health check fallido'), smoke_test_ok: false, rollback_ejecutado: true,
        pruebas: [...t.pruebas, { tipo: 'SMOKE', total: 8, fallidos: 2, aprobada: false, nota: 'Smoke test fallido → rollback' }] })), clock, toast: `Smoke fallido: rollback ejecutado en ${action.id} (T13)` };
    }
    case 'T14': {
      const clock = tick(now);
      return { ...upd(action.id, (t) => clearChecks({ ...move(t, 'T14', 'EN_EJECUCION', 'GC', clock, 'Producción restaurada; retrabajo'), num_reaperturas: t.num_reaperturas + 1 }, ['QG5', 'QG6', 'QG7', 'T14'])), clock, toast: `${action.id} vuelve a ejecución tras rollback (T14)` };
    }
    case 'CREATE': {
      const clock = tick(now);
      const id = nextId(state.tickets);
      const t = { ...action.ticket, id, fecha_creacion: clock, creado_en_demo: true,
        historial: [{ codigo: '—', desde: null, hacia: 'NUEVO', rol: 'MA', fecha: clock, comentario: `Registrado vía ${action.ticket.canal}`, demo: true }], estado: 'NUEVO' };
      return { ...state, tickets: [...state.tickets, t], clock, toast: `${id} registrado · pendiente QG1`, lastCreated: id };
    }
    case 'CREATE_SUB': {
      const clock = tick(now);
      const parent = state.tickets.find((t) => t.id === action.parentId);
      const id = nextId(state.tickets);
      const comps = action.componentes;
      const isDebt = action.regla === 'R4';
      const sub = {
        ...parent, id, padre: parent.id, origen_regla: action.regla, vinculados: [], checks: {}, bloqueos: [], pruebas: [],
        titulo: isDebt ? `Pagar deuda técnica generada por ${parent.id}` : `Pruebas de caracterización de ${action.nombres} (sub-ticket R2 de ${parent.id})`,
        descripcion: isDebt ? `Creado por R4 al cerrar ${parent.id}. ${parent.lecciones}` : `Creado por R2: cobertura < 20 % en ${action.nombres}. Documentar el comportamiento actual antes del cambio.`,
        tipo: 'PREVENTIVO', subcausa: isDebt ? 'deuda_tecnica' : 'pruebas_caracterizacion', prioridad: isDebt ? 'P3' : 'P2', riesgo: 'Medio', severidad: 'Media',
        probabilidad: 2, impacto: 2, solicitante: `Sistema (regla ${action.regla})`, canal: 'monitoreo', evidencia: `Generado automáticamente por la regla ${action.regla}`,
        componentes: comps, fecha_creacion: clock, fecha_cierre: '', fecha_limite: '', estado: 'TRIAJE', estado_previo: null, origen_externo: false,
        desarrollador: '', aprendiz: '', sprint: '', rama_git: '', id_commit: '', url_pr: '', plan_rollback: '', num_reaperturas: 0, smoke_test_ok: null,
        rollback_ejecutado: false, esfuerzo_estimado_h: isDebt ? 12 : 8, esfuerzo_real_h: 0, deuda_tecnica_generada: false, lecciones: '',
        cerrado_en_demo: false, creado_en_demo: true, decision_triaje: null, posicion_backlog: null,
        historial: [
          { codigo: '—', desde: null, hacia: 'NUEVO', rol: 'SYS', fecha: clock, comentario: `Creado por ${action.regla} desde ${parent.id}`, demo: true },
          { codigo: 'QG1', desde: 'NUEVO', hacia: 'TRIAJE', rol: 'SYS', fecha: clock, comentario: 'Registro automático validado', demo: true },
        ],
      };
      const tickets = state.tickets.map((t) => (t.id === parent.id ? { ...t, vinculados: [...t.vinculados, id] } : t));
      return { ...state, tickets: [...tickets, sub], clock, toast: `${action.regla}: sub-ticket preventivo ${id} creado y vinculado a ${parent.id}` };
    }
    case 'TOAST':
      return { ...state, toast: action.text };
    case 'RESET':
      return { ...initialState(), toast: 'Demo reiniciada con los datos de los Talleres 1 y 2' };
    default:
      return state;
  }
}

