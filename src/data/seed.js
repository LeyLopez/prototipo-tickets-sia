// Datos simulados (mock) del Sistema de Gestión de Tickets de SIA-Académico Legacy v3.4.
// Fuentes: Taller 1 (TK-01..TK-06: descripción, tipo ISO 14764, prioridad y riesgo),
// Taller 2 (modelo ER, ficha de TK-02, matriz SLA, reglas R1–R6, KPIs del tablero).

// Fecha de corte de la simulación: el reloj avanza 1 h con cada transición.
export const SIM_START = '2026-12-19T09:00:00';

export const ROLES = {
  MA: 'Mesa de Ayuda',
  LT: 'Líder de Triaje / Mantenimiento',
  DEV: 'Desarrollador',
  QA: 'Revisor QA / Arquitecto',
  GC: 'Gestor de Configuración',
  SYS: 'Sistema (regla automática)',
};

// Entidad COMPONENTE_SISTEMA (+ criticidad, custodios y bus factor, Parte C.3)
export const COMPONENTS = [
  { id: 'C01', clase: 'LiquidacionFinanciera.java', modulo: 'Liquidación', tiene_pruebas_auto: false, cobertura_est: 6, lineas: 3120, complejidad: 78, criticidad: 'Alta', custodio_principal: 'M. Herrera (senior)', custodio_secundario: null, bus_factor: 1, num_cambios_12m: 41 },
  { id: 'C02', clase: 'MatriculaService.java', modulo: 'Matrícula', tiene_pruebas_auto: true, cobertura_est: 24, lineas: 2810, complejidad: 66, criticidad: 'Alta', custodio_principal: 'R. Salas', custodio_secundario: 'D. Castro', bus_factor: 2, num_cambios_12m: 27 },
  { id: 'C03', clase: 'CalificacionesController.java', modulo: 'Notas', tiene_pruebas_auto: true, cobertura_est: 9, lineas: 2650, complejidad: 58, criticidad: 'Alta', custodio_principal: 'L. Pérez', custodio_secundario: 'S. Gómez', bus_factor: 2, num_cambios_12m: 22 },
  { id: 'C04', clase: 'CertificadoNotasService.java', modulo: 'Certificados', tiene_pruebas_auto: true, cobertura_est: 11, lineas: 1480, complejidad: 34, criticidad: 'Alta', custodio_principal: 'L. Pérez', custodio_secundario: 'S. Gómez', bus_factor: 2, num_cambios_12m: 18 },
  { id: 'C05', clase: 'PaymentGatewayClient.java', modulo: 'Pagos', tiene_pruebas_auto: true, cobertura_est: 62.5, lineas: 920, complejidad: 22, criticidad: 'Alta', custodio_principal: 'D. Castro', custodio_secundario: 'R. Salas', bus_factor: 2, num_cambios_12m: 15 },
  { id: 'C06', clase: 'OAuthTokenService.java', modulo: 'Seguridad', tiene_pruebas_auto: false, cobertura_est: 0, lineas: 310, complejidad: 12, criticidad: 'Alta', custodio_principal: 'D. Castro', custodio_secundario: 'S. Gómez', bus_factor: 2, num_cambios_12m: 4 },
  { id: 'C07', clase: 'InvoiceCheckout.java', modulo: 'Facturación', tiene_pruebas_auto: true, cobertura_est: 78, lineas: 640, complejidad: 15, criticidad: 'Media', custodio_principal: 'R. Salas', custodio_secundario: 'D. Castro', bus_factor: 3, num_cambios_12m: 6 },
  { id: 'C08', clase: 'ReporteCohorteController.java', modulo: 'Reportes', tiene_pruebas_auto: true, cobertura_est: 35, lineas: 870, complejidad: 19, criticidad: 'Baja', custodio_principal: 'S. Gómez', custodio_secundario: 'J. Rojas', bus_factor: 2, num_cambios_12m: 9 },
  { id: 'C09', clase: 'SabanaCalificacionesDAO.java', modulo: 'Notas', tiene_pruebas_auto: true, cobertura_est: 18, lineas: 1150, complejidad: 27, criticidad: 'Media', custodio_principal: 'L. Pérez', custodio_secundario: 'J. Rojas', bus_factor: 2, num_cambios_12m: 11 },
  { id: 'C10', clase: 'pom.xml · dependencias (log4j, JDBC)', modulo: 'Infraestructura', tiene_pruebas_auto: true, cobertura_est: 8, lineas: null, complejidad: null, criticidad: 'Alta', custodio_principal: 'R. Salas', custodio_secundario: 'D. Castro', bus_factor: 2, num_cambios_12m: 3 },
];

export const DEVELOPERS = ['D. Castro', 'L. Pérez', 'S. Gómez', 'R. Salas', 'M. Herrera (senior)', 'J. Rojas'];

// Entidad SLA_POLITICA (Parte C.1). horas = base de cálculo del % consumido (calendario).
export const SLA = {
  P1: { nombre: 'P1 Crítica', primera: '30 min', diagnostico: '4 h', resolucion: 'Contención 8 h · definitiva 72 h', horas: 72, cobertura: '24×7',
    escalamiento: [{ pct: 50, nivel: 'N2', quien: 'Líder de Triaje' }, { pct: 80, nivel: 'N3', quien: 'Arquitecto + custodio secundario' }, { pct: 100, nivel: 'N4', quien: 'CCB / Dirección TI' }] },
  P2: { nombre: 'P2 Alta', primera: '2 h hábiles', diagnostico: '1 día hábil', resolucion: '5 días hábiles', horas: 168, cobertura: 'Hábil',
    escalamiento: [{ pct: 80, nivel: 'N2', quien: 'Líder de Triaje' }, { pct: 100, nivel: 'N3', quien: 'Arquitecto' }] },
  P3: { nombre: 'P3 Media', primera: '1 día hábil', diagnostico: '3 días hábiles', resolucion: '20 días hábiles (≈ 2 sprints)', horas: 672, cobertura: 'Hábil',
    escalamiento: [{ pct: 100, nivel: 'N2', quien: 'Líder de Triaje reprioriza o renegocia' }] },
  P4: { nombre: 'P4 Baja', primera: '2 días hábiles', diagnostico: '5 días hábiles', resolucion: 'Próximo release (máx. 60 días)', horas: 1440, cobertura: 'Hábil',
    escalamiento: [{ pct: 100, nivel: 'N2', quien: 'Revisión mensual: cerrar o reclasificar' }] },
};

// Valores históricos del tablero (wireframe del Taller 2, datos ilustrativos)
export const KPI_BASE = {
  serieReactivo: [
    { mes: 'Jul', valor: 38 }, { mes: 'Ago', valor: 41 }, { mes: 'Sep', valor: 40 },
    { mes: 'Oct', valor: 44 }, { mes: 'Nov', valor: 45 },
  ],
  dic: { cerrados: 25, correctivos: 13, deudaGenerada: 4, preventivosDeudaCerrados: 2 },
  regresiones: { desplegadosCore: 25, regresiones: 3 },
  mttrPagos: { anterior: 41, actual: 54 },
  cambios: { despliegues: 17, fallidos: 1 },
  sprint: { nombre: 'Sprint 14', capacidadH: 120, preventivoH: 20.4 },
};

// Correctivos de los últimos 30 días por módulo (incluye los tickets precargados)
export const HOTSPOT_BASE = { 'Liquidación': 5, 'Pagos': 4, 'Certificados': 3, 'Matrícula': 2, 'Reportes': 1, 'Notas': 1 };
export const MODULE_COVERAGE = { 'Liquidación': 6, 'Pagos': 62, 'Certificados': 11, 'Matrícula': 24, 'Reportes': 35, 'Notas': 41 };
export const CORE_MODULES = ['Liquidación', 'Pagos', 'Matrícula', 'Notas', 'Certificados'];

const h = (codigo, desde, hacia, rol, fecha, comentario = '') => ({ codigo, desde, hacia, rol, fecha, comentario });

const base = {
  version_sistema: 'v3.4', fecha_limite: '', fecha_cierre: '', origen_externo: false, evidencia: '',
  justificacion_tipo: '', subcausa: '', severidad: '', riesgo: '', probabilidad: 2, impacto: 2, prioridad: '',
  decision_triaje: null, motivo_rechazo: '', componentes: [], radio_impacto: 0, dependencias_externas: '', riesgos_tecnicos: '',
  posicion_backlog: null, desarrollador: '', aprendiz: '', sprint: '', bloqueos: [], estado_previo: null,
  rama_git: '', id_commit: '', url_pr: '', plan_rollback: '', num_reaperturas: 0, smoke_test_ok: null, rollback_ejecutado: false,
  pruebas: [], esfuerzo_estimado_h: 0, esfuerzo_real_h: 0, deuda_tecnica_generada: false, lecciones: '', notificado_solicitante: false,
  vinculados: [], padre: null, origen_regla: null, checks: {}, historial: [], cerrado_en_demo: false, creado_en_demo: false,
};

export const TICKETS = [
  {
    ...base, id: 'TK-01',
    titulo: 'Promedio ponderado duplica créditos electivos en estudiantes con doble programa',
    descripcion: 'Al generar el certificado de notas de estudiantes con doble programa, el promedio ponderado duplica los créditos electivos en producción.',
    fecha_creacion: '2026-12-17T10:00:00', solicitante: 'Registro y Control Académico', canal: 'portal',
    evidencia: 'Certificado PDF del estudiante 2019114032 + consulta SQL del cálculo (log adjunto)',
    tipo: 'CORRECTIVO', subcausa: 'defecto',
    justificacion_tipo: 'Soluciona un defecto en una funcionalidad operativa que genera resultados incorrectos en producción.',
    severidad: 'Alta', probabilidad: 3, impacto: 4, riesgo: 'Crítico', prioridad: 'P1', decision_triaje: true,
    componentes: [{ id: 'C04', tipo_impacto: 'DIRECTO' }, { id: 'C03', tipo_impacto: 'DIRECTO' }],
    radio_impacto: 2, riesgos_tecnicos: 'Certificados emitidos con promedio erróneo; lógica acoplada a SQL nativo en CalificacionesController.',
    dependencias_externas: 'Ninguna', posicion_backlog: 1, desarrollador: 'L. Pérez', aprendiz: 'J. Rojas', sprint: 'Sprint 14',
    rama_git: 'bugfix/TK-01-promedio-doble-programa', id_commit: '9c41e2b7d0a3f5e6c8b1a2d4e6f8091a2b3c4d5e',
    plan_rollback: 'Revertir el commit en la rama release y redesplegar el .war v3.4.0 etiquetado.',
    esfuerzo_estimado_h: 16, vinculados: ['TK-07'],
    checks: { QG5: { ci: true } },
    historial: [
      h('—', null, 'NUEVO', 'MA', '2026-12-17T10:00:00', 'Reporte de Registro Académico vía portal'),
      h('QG1', 'NUEVO', 'TRIAJE', 'MA', '2026-12-17T10:25:00'),
      h('QG2', 'TRIAJE', 'ANALISIS', 'LT', '2026-12-17T11:30:00', 'Procede: correctivo P1, defecto reproducido'),
      h('QG3', 'ANALISIS', 'PRIORIZADO', 'DEV', '2026-12-17T16:00:00'),
      h('QG4', 'PRIORIZADO', 'EN_EJECUCION', 'LT', '2026-12-18T08:30:00', 'R2: sub-ticket preventivo TK-07 vinculado'),
    ],
    estado: 'EN_EJECUCION',
  },
  {
    ...base, id: 'TK-02',
    titulo: 'Migración de pasarela de pagos a TLS 1.2+ y OAuth 2.0 con firma SHA-256',
    descripcion: 'El proveedor de la pasarela de pagos desactivará TLS 1.1 y exigirá autenticación OAuth 2.0 con firma SHA-256 a partir del 15 de enero.',
    fecha_creacion: '2026-12-01T09:15:00', fecha_limite: '2027-01-15', solicitante: 'Mesa de Ayuda (comunicado del proveedor)',
    canal: 'proveedor', origen_externo: true, evidencia: 'Comunicado oficial del proveedor (PDF) con cronograma de desactivación',
    tipo: 'ADAPTATIVO', subcausa: 'cambio_externo_proveedor',
    justificacion_tipo: 'Se modifica el sistema para ajustarlo a cambios tecnológicos impuestos por un proveedor externo.',
    severidad: 'Alta', probabilidad: 3, impacto: 4, riesgo: 'Crítico', prioridad: 'P1', decision_triaje: true,
    componentes: [{ id: 'C05', tipo_impacto: 'DIRECTO' }, { id: 'C06', tipo_impacto: 'DIRECTO' }, { id: 'C07', tipo_impacto: 'INDIRECTO' }],
    radio_impacto: 3, riesgos_tecnicos: 'Interrupción total de cobros si no se migra antes de la fecha límite; incompatibilidad de librerías cliente TLS.',
    dependencias_externas: 'Sandbox de la pasarela; gestión de credenciales OAuth',
    posicion_backlog: 1, desarrollador: 'D. Castro', sprint: 'Sprint 14',
    bloqueos: [{ motivo: 'credenciales_sandbox_pendientes', dueno: 'Proveedor pasarela', fecha_inicio: '2026-12-07T10:00:00', fecha_fin: '2026-12-09T14:00:00', fecha_limite: '2026-12-10', accion_resolucion: 'El proveedor entregó credenciales de sandbox (T9 → T10).' }],
    rama_git: 'feature/TK-02-oauth2-tls12', id_commit: 'a3f9c21d7e8b4a0c5d6e1f2a3b4c5d6e7f8a9b0c', url_pr: 'https://git.empresa.com/pagos/pull/218',
    plan_rollback: 'Reactivar el feature flag PAYMENTS_LEGACY_AUTH y redesplegar v3.4.1 (válido solo hasta el 15 de enero).',
    num_reaperturas: 1,
    pruebas: [
      { tipo: 'INTEGRACION', total: 24, fallidos: 0, cobertura: 81, aprobada: null, nota: '' },
      { tipo: 'REGRESION', total: 140, fallidos: 3, aprobada: false, nota: 'Primera ejecución fallida (T11 retrabajo)' },
    ],
    esfuerzo_estimado_h: 40, esfuerzo_real_h: 52.5, deuda_tecnica_generada: true,
    lecciones: 'Faltaba cobertura en OAuthTokenService; anticipar credenciales de sandbox con el proveedor; automatizar la rotación de claves.',
    historial: [
      h('—', null, 'NUEVO', 'MA', '2026-12-01T09:15:00', 'Comunicado del proveedor recibido'),
      h('QG1', 'NUEVO', 'TRIAJE', 'MA', '2026-12-01T09:40:00'),
      h('QG2', 'TRIAJE', 'ANALISIS', 'LT', '2026-12-01T11:00:00', 'Procede: adaptativo con fecha externa'),
      h('QG3', 'ANALISIS', 'PRIORIZADO', 'DEV', '2026-12-03T15:30:00'),
      h('QG4', 'PRIORIZADO', 'EN_EJECUCION', 'LT', '2026-12-04T09:00:00'),
      h('T9', 'EN_EJECUCION', 'BLOQUEADO', 'DEV', '2026-12-07T10:00:00', 'Credenciales de sandbox pendientes'),
      h('T10', 'BLOQUEADO', 'EN_EJECUCION', 'LT', '2026-12-09T14:00:00', 'El proveedor entregó credenciales de sandbox'),
      h('QG5', 'EN_EJECUCION', 'REVISION_QA', 'DEV', '2026-12-14T17:00:00'),
      h('T11', 'REVISION_QA', 'EN_EJECUCION', 'QA', '2026-12-15T12:00:00', 'Regresión no aprobada (3 casos fallidos)'),
      h('QG5', 'EN_EJECUCION', 'REVISION_QA', 'DEV', '2026-12-17T16:00:00', 'Retrabajo terminado; nueva ejecución de regresión'),
    ],
    estado: 'REVISION_QA',
  },
  {
    ...base, id: 'TK-03',
    titulo: 'Tablero analítico de deserción por cohorte con exportación PDF/Excel',
    descripcion: 'Decanatura solicita un nuevo tablero analítico con exportación en PDF y Excel para visualizar tasas de deserción por cohorte.',
    fecha_creacion: '2026-12-18T14:00:00', solicitante: 'Decanatura de Ingeniería', canal: 'correo', evidencia: '',
    tipo: 'PERFECTIVO', subcausa: 'nueva_funcion',
    justificacion_tipo: 'Amplía las capacidades del sistema con un nuevo tablero analítico solicitado por un área.',
    severidad: 'Baja', probabilidad: 1, impacto: 2, riesgo: 'Bajo', prioridad: 'P4',
    componentes: [{ id: 'C08', tipo_impacto: 'DIRECTO' }], esfuerzo_estimado_h: 32,
    historial: [h('—', null, 'NUEVO', 'MA', '2026-12-18T14:00:00', 'Solicitud recibida por correo')],
    estado: 'NUEVO',
  },
  {
    ...base, id: 'TK-04',
    titulo: 'Romper dependencias circulares y crear pruebas de caracterización en LiquidacionFinanciera.java',
    descripcion: 'Arquitectura detectó que LiquidacionFinanciera.java tiene dependencias circulares y cero pruebas unitarias; proponen extraer interfaces y crear pruebas de caracterización antes del cierre de semestre.',
    fecha_creacion: '2026-12-18T08:00:00', solicitante: 'Arquitectura de Software', canal: 'monitoreo',
    evidencia: 'Informe de análisis estático: 4 ciclos de dependencias, 0 pruebas unitarias, CC = 78',
    tipo: 'PREVENTIVO', subcausa: 'deuda_tecnica',
    justificacion_tipo: 'Reduce riesgos técnicos futuros mitigando problemas estructurales antes de que generen fallos.',
    severidad: 'Alta', probabilidad: 4, impacto: 3, riesgo: 'Crítico', prioridad: 'P2',
    componentes: [{ id: 'C01', tipo_impacto: 'DIRECTO' }], origen_regla: 'R1', esfuerzo_estimado_h: 24,
    historial: [
      h('—', null, 'NUEVO', 'MA', '2026-12-18T08:00:00', 'Hallazgo de Arquitectura; R1 activa en Liquidación (5 correctivos en 30 días)'),
      h('QG1', 'NUEVO', 'TRIAJE', 'MA', '2026-12-18T08:40:00'),
    ],
    estado: 'TRIAJE',
  },
  {
    ...base, id: 'TK-05',
    titulo: 'Reducir carga de la sábana de calificaciones de 28 s a menos de 3 s',
    descripcion: 'El reporte de sábana de calificaciones tarda 28 segundos en cargar con más de 400 estudiantes activos; los docentes piden reducirlo a menos de 3 segundos.',
    fecha_creacion: '2026-12-10T11:00:00', solicitante: 'Consejo de Docentes', canal: 'portal',
    evidencia: 'Traza de rendimiento: consulta N+1 en SabanaCalificacionesDAO (28,4 s con 412 estudiantes)',
    tipo: 'PERFECTIVO', subcausa: 'rendimiento',
    justificacion_tipo: 'Optimiza el rendimiento de una funcionalidad existente.',
    severidad: 'Media', probabilidad: 2, impacto: 3, riesgo: 'Medio', prioridad: 'P3', decision_triaje: true,
    componentes: [{ id: 'C09', tipo_impacto: 'DIRECTO' }, { id: 'C03', tipo_impacto: 'INDIRECTO' }],
    radio_impacto: 2, riesgos_tecnicos: 'Cambios en consultas SQL nativas compartidas con el registro de notas.',
    posicion_backlog: 4, esfuerzo_estimado_h: 20,
    plan_rollback: 'Feature flag SABANA_V2; volver a la consulta original si p95 > 5 s.',
    historial: [
      h('—', null, 'NUEVO', 'MA', '2026-12-10T11:00:00'),
      h('QG1', 'NUEVO', 'TRIAJE', 'MA', '2026-12-10T11:30:00'),
      h('QG2', 'TRIAJE', 'ANALISIS', 'LT', '2026-12-11T09:00:00', 'Procede: perfectivo de rendimiento'),
      h('QG3', 'ANALISIS', 'PRIORIZADO', 'DEV', '2026-12-12T15:00:00'),
    ],
    estado: 'PRIORIZADO',
  },
  {
    ...base, id: 'TK-06',
    titulo: 'Actualizar log4j y conector JDBC con vulnerabilidades críticas (CVE)',
    descripcion: 'La librería log4j y el conector JDBC del proyecto presentan vulnerabilidades críticas (CVE) reportadas en el escaneo de seguridad, aunque aún no se registra un incidente en producción.',
    fecha_creacion: '2026-12-15T08:00:00', solicitante: 'Seguridad de la Información', canal: 'monitoreo',
    evidencia: 'Reporte del escáner de dependencias: log4j 1.2.17 y postgresql-jdbc 42.2.2 con CVE críticas',
    tipo: 'PREVENTIVO', subcausa: 'seguridad',
    justificacion_tipo: 'Elimina vulnerabilidades en dependencias antes de que puedan ser explotadas.',
    severidad: 'Alta', probabilidad: 2, impacto: 3, riesgo: 'Medio', prioridad: 'P2', decision_triaje: true,
    componentes: [{ id: 'C10', tipo_impacto: 'DIRECTO' }],
    radio_impacto: 4, riesgos_tecnicos: 'Incompatibilidad del nuevo driver JDBC con PostgreSQL 10; cambios de API en log4j 2.x.',
    posicion_backlog: 2, desarrollador: 'R. Salas', sprint: 'Sprint 14', rama_git: 'feature/TK-06-deps-cve',
    plan_rollback: 'Restaurar pom.xml de la línea base v3.4.0 y redesplegar el .war anterior.', esfuerzo_estimado_h: 12,
    bloqueos: [{ motivo: 'Validación de compatibilidad del driver JDBC con PostgreSQL 10', dueno: 'Infraestructura TI', fecha_inicio: '2026-12-17T15:00:00', fecha_fin: null, fecha_limite: '2026-12-21', accion_resolucion: '' }],
    estado_previo: 'EN_EJECUCION',
    historial: [
      h('—', null, 'NUEVO', 'MA', '2026-12-15T08:00:00'),
      h('QG1', 'NUEVO', 'TRIAJE', 'MA', '2026-12-15T08:20:00'),
      h('QG2', 'TRIAJE', 'ANALISIS', 'LT', '2026-12-15T10:00:00', 'Procede: preventivo de seguridad'),
      h('QG3', 'ANALISIS', 'PRIORIZADO', 'DEV', '2026-12-15T16:00:00'),
      h('QG4', 'PRIORIZADO', 'EN_EJECUCION', 'LT', '2026-12-16T08:00:00'),
      h('T9', 'EN_EJECUCION', 'BLOQUEADO', 'DEV', '2026-12-17T15:00:00', 'Infraestructura debe validar el driver JDBC con PostgreSQL 10'),
    ],
    estado: 'BLOQUEADO',
  },
  {
    ...base, id: 'TK-07',
    titulo: 'Pruebas de caracterización del cálculo de promedio ponderado (sub-ticket R2 de TK-01)',
    descripcion: 'Generado por la regla R2: CertificadoNotasService.java tiene cobertura del 11 %. Documentar con pruebas el comportamiento actual antes de corregir TK-01.',
    fecha_creacion: '2026-12-18T08:30:00', solicitante: 'Sistema (regla R2)', canal: 'monitoreo',
    evidencia: 'Generado automáticamente por la regla R2', tipo: 'PREVENTIVO', subcausa: 'pruebas_caracterizacion',
    severidad: 'Media', probabilidad: 3, impacto: 3, riesgo: 'Alto', prioridad: 'P2', decision_triaje: true,
    componentes: [{ id: 'C04', tipo_impacto: 'DIRECTO' }], padre: 'TK-01', origen_regla: 'R2',
    radio_impacto: 1, riesgos_tecnicos: 'Ninguno en producción: solo agrega pruebas.', posicion_backlog: 2,
    esfuerzo_estimado_h: 8, plan_rollback: 'No aplica (solo pruebas).',
    historial: [
      h('—', null, 'NUEVO', 'SYS', '2026-12-18T08:30:00', 'Creado por R2 al pasar TK-01 por QG4'),
      h('QG1', 'NUEVO', 'TRIAJE', 'SYS', '2026-12-18T08:30:00'),
      h('QG2', 'TRIAJE', 'ANALISIS', 'LT', '2026-12-18T09:00:00'),
      h('QG3', 'ANALISIS', 'PRIORIZADO', 'DEV', '2026-12-18T10:00:00'),
    ],
    estado: 'PRIORIZADO',
  },
];
