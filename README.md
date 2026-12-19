# Prototipo frontend · Sistema de Gestión de Tickets de Mantenimiento

**SIA-Académico Legacy v3.4** · Taller 4 de *Mantenimiento y Evolución de Productos Software* (Universidad del Magdalena).

Prototipo navegable en **React 18 + Vite** que materializa el diseño de los talleres anteriores:

| Taller | Qué aporta al prototipo |
|---|---|
| Taller 1 | Tickets TK-01 a TK-06: descripción, tipo ISO/IEC/IEEE 14764, prioridad y riesgo |
| Taller 2 · Parte A | Ciclo de estados BPMN, compuertas QG1–QG7 con su matriz RACI, transiciones T9–T14 |
| Taller 2 · Parte B | Campos del modelo ER (ticket, componente, historial, pruebas, despliegue…) y ficha de TK-02 |
| Taller 2 · Parte C | Matriz SLA P1–P4 con escalamiento, reglas R1–R6, protocolo de bus factor |
| Taller 2 · Parte D | KPIs 1–4 (con el ICND propio), indicadores de apoyo y wireframe del tablero |

No hay backend: los datos están en memoria ([src/data/seed.js](src/data/seed.js)) y se guardan en `localStorage`. El botón **Reiniciar demo** vuelve a los datos iniciales.

## Ejecutar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ (estático, sirve en GitHub Pages, Vercel o Netlify)
```

Cada push a `main` publica el sitio en GitHub Pages ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)).

## Vistas

1. **Tablero de KPIs** (`#/dashboard`): tarjetas semáforo (Índice reactivo, Densidad de regresiones, MTTR, ICND), tendencia mensual con umbral, hotspots por módulo con la línea de la regla R1, tickets por tipo ISO, alertas con la acción automática y lectura según las Leyes de Lehman (2.ª, 5.ª y 7.ª). Diciembre se recalcula en vivo.
2. **Bandeja de tickets** (`#/tickets`): vista de lista o Kanban, con filtros por tipo ISO, estado, prioridad SLA, riesgo y búsqueda. Muestra el % de SLA consumido y etiquetas de hotspot, cobertura y bus factor.
3. **Registro de ticket** (`#/nuevo`): formulario por dimensiones del modelo ER, selector de componente con cobertura y bus factor, clasificación ISO con definiciones, prioridad sugerida según la matriz SLA y riesgo calculado (probabilidad × impacto, con factor hotspot). Avisa qué reglas se activarán.
4. **Detalle y compuertas de calidad** (`#/ticket/:id`): barra de estados del BPMN, panel de la siguiente compuerta con sus condiciones (automáticas o marcadas por el rol), botones bloqueados con el motivo, RACI, bloqueo y reanudación (T9/T10), regresión fallida (T11), rollback (T13/T14), rechazo, tarjeta de rama Git, commit, PR y plan de rollback, componentes, evidencia de pruebas e historial de estados.

### Reglas de gobernanza visibles

| Regla | Dónde se ve |
|---|---|
| R1 · ≥ 3 correctivos/30 d en un módulo | Hotspots del tablero; QG4 rechaza perfectivos del módulo hasta priorizar su Preventivo |
| R2 · cobertura < 20 % | Avisos en el detalle; QG4 exige sub-ticket Preventivo (botón *Crear sub-ticket*), QG5 exige prueba de caracterización |
| Bus factor < 2 | QG4 exige aprendiz, QG5 su commit, QG6 un revisor distinto del custodio. Al cerrar, el bus factor sube |
| R4 · deuda técnica generada | QG7 no cierra hasta crear el ticket Preventivo de deuda |
| R5 · ≥ 2 reaperturas | QG5 exige causa raíz (5 porqués) |
| R6 · clase > 2.500 líneas o CC > 50 | QG5 exige revisión del Arquitecto |
| SLA (a)/(b) | P1 correctivo exige causa raíz al cerrar; un P2 reabierto sube a P1 |

## Guion de la demo (8–10 min)

1. **Tablero (1,5 min):** índice reactivo 38 % → 52 % (7.ª Ley), hotspots Liquidación, Pagos y Certificados, bus factor 1 en `LiquidacionFinanciera.java` (5.ª Ley).
2. **Registro (1,5 min):** *Cargar ejemplo de demo*: correctivo en `LiquidacionFinanciera.java`. Mostrar el riesgo calculado con el factor hotspot, la prioridad P1 sugerida y las reglas que se activarán. Registrarlo.
3. **Bandeja (1 min):** filtrar P1 + riesgo Crítico, cambiar a Kanban y mostrar TK-06 bloqueado (SLA en pausa).
4. **Ciclo crítico TK-04 sobre `LiquidacionFinanciera.java` (4 min):**
   - QG2: marcar la reproducción.
   - QG3: completar el impacto.
   - QG4 bloqueado: falta el aprendiz por el bus factor. Asignar aprendiz, sprint y rama (*Generar*).
   - QG5: *Simular commit* + *Abrir PR*, prueba de caracterización (R2) y revisión R6.
   - QG6: *Regresión fallida (T11)*. Se ve la reapertura y cómo P2 sube a P1. Repetir QG5 y aprobar QG6.
   - QG7: cierre. El bus factor pasa de 1 a 2.
5. **Trazabilidad TK-02 (1 min):** está en Revisión QA. Aprobar QG6; en QG7 el cierre queda bloqueado por R4 hasta pulsar *Crear ticket de deuda*.
6. **Volver al tablero (1 min):** el KPI 1 y el ICND se han recalculado y la alerta de bus factor ha desaparecido.

## Estructura

```
src/
  data/seed.js          datos simulados (Talleres 1 y 2)
  domain/workflow.js    estados BPMN, compuertas QG1–QG7, condiciones y reglas R1–R6
  domain/metrics.js     SLA, hotspots, KPIs y alertas
  domain/reducer.js     transiciones (QG, T9–T14, sub-tickets) y efectos
  store.jsx             contexto React + persistencia
  pages/                Dashboard, Tickets, NewTicket, TicketDetail
```

## Flujo de trabajo Git (GitFlow)

- `main`: versiones publicadas (etiquetas `vX.Y.Z`).
- `develop`: integración.
- `feature/<nombre>`: se crea desde `develop` y vuelve con `--no-ff`.
- `release/<versión>`: se crea desde `develop` y se fusiona en `main` (con etiqueta) y en `develop`.
- `hotfix/<versión>`: se crea desde `main` para corregir producción.

```bash
git flow init -d                     # una vez por clon
git flow feature start mejora-x
git flow feature finish mejora-x
git flow release start 1.1.0 && git flow release finish 1.1.0
```
