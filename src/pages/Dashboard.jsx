import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store.jsx';
import { computeAlerts, computeKpis, hotspotRows } from '../domain/metrics.js';
import { TIPOS, OPEN } from '../domain/workflow.js';
import { Card, Semaforo } from '../components/ui.jsx';

const pct = (v, sign = false) => `${sign && v > 0 ? '+' : ''}${(Math.round(v * 10) / 10).toLocaleString('es-CO')} %`;
const TIPO_COLOR = { CORRECTIVO: '#d93a3a', ADAPTATIVO: '#2272cf', PERFECTIVO: '#7c4dbd', PREVENTIVO: '#12a537' };

function KpiCard({ n, titulo, valor, status, umbral, nota, ley, formula }) {
  return (
    <article className={`kpi kpi-${status}`}>
      <p className="kpi-title">KPI {n} · {titulo}</p>
      <div className="kpi-row">
        <span className="kpi-value">{valor}</span>
        <Semaforo status={status} />
      </div>
      <p className="kpi-note">{nota}</p>
      <p className="muted small">Umbral: {umbral}</p>
      <p className="kpi-law" title={formula}>{ley}</p>
    </article>
  );
}

export default function Dashboard() {
  const { state } = useStore();
  const k = computeKpis(state);
  const hot = hotspotRows(state);
  const alerts = computeAlerts(state);
  const tipos = Object.keys(TIPOS).map((tipo) => ({
    tipo: TIPOS[tipo].label, key: tipo,
    abiertos: state.tickets.filter((t) => t.tipo === tipo && OPEN(t)).length,
    cerrados: state.tickets.filter((t) => t.tipo === tipo && !OPEN(t)).length,
  }));
  const abiertos = state.tickets.filter(OPEN).length;

  return (
    <div className="page">
      <div className="page-head dash-head">
        <div>
          <h1>Tablero de Diagnóstico Evolutivo</h1>
          <p className="muted">Fuente: sistema de tickets (ISO/IEC/IEEE 14764) · cada KPI se calcula con campos del modelo ER y tiene una acción asociada</p>
        </div>
        <div className="head-stats">
          <span><strong>{state.tickets.length}</strong> tickets</span>
          <span><strong>{abiertos}</strong> abiertos</span>
          <Link className="btn" to="/tickets">Ver bandeja →</Link>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard n={1} titulo="Índice de mantenimiento reactivo" valor={pct(k.reactivo.valor)} status={k.reactivo.status}
          nota={`${k.reactivo.correctivos} correctivos / ${k.reactivo.cerrados} cerrados en diciembre`} umbral="> 45 % en el mes → reserva preventiva R3 sube a 30 %"
          ley="7.ª Ley · Calidad decreciente" formula="(Correctivos cerrados / Total cerrados) × 100" />
        <KpiCard n={2} titulo="Densidad de regresiones (core)" valor={pct(k.densidad.valor)} status={k.densidad.status}
          nota={`${k.densidad.regresiones} reaperturas/rollbacks · ${k.densidad.desplegados} cambios desplegados`} umbral="> 10 % en módulos core → activa R5"
          ley="5.ª Ley · Conservación de la familiaridad" formula="(Reabiertos + bugs post-despliegue / Cambios desplegados) × 100" />
        <KpiCard n={3} titulo="MTTR módulo Pagos" valor={pct(k.mttr.valor, true)} status={k.mttr.status}
          nota={`${k.mttr.anterior} h → ${k.mttr.actual} h (trimestral, sin tiempo bloqueado)`} umbral="Incremento > 25 % trimestral → refactorizar"
          ley="2.ª Ley · Complejidad creciente" formula="Σ(cierre − creación − bloqueo) / Nº resueltos" />
        <KpiCard n={4} titulo="Crecimiento neto de deuda (ICND) · propio" valor={pct(k.icnd.valor, true)} status={k.icnd.status}
          nota={`${k.icnd.deuda} con deuda generada − ${k.icnd.pagada} preventivos de deuda cerrados`} umbral="> 0 % dos meses o > 10 % → congela perfectivos"
          ley="2.ª y 7.ª Ley" formula="(Cerrados con deuda − Preventivos de deuda cerrados) / Total cerrados × 100" />
      </div>

      <div className="dash-grid">
        <Card title="Índice reactivo mensual (KPI 1)" subtitle="Correctivos cerrados / total cerrados · diciembre se recalcula en vivo">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={k.serie} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="#e7ebf0" vertical={false} />
              <XAxis dataKey="mes" tickLine={false} />
              <YAxis domain={[30, 60]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [`${v} %`, 'Índice reactivo']} />
              <ReferenceLine y={45} stroke="#d93a3a" strokeDasharray="6 4" label={{ value: 'umbral 45 %', position: 'insideTopLeft', fill: '#6b7785', fontSize: 12 }} />
              <Line type="monotone" dataKey="valor" stroke="#2272cf" strokeWidth={3} dot={{ r: 4 }}>
                <LabelList dataKey="valor" position="top" formatter={(v) => `${v}%`} fontSize={11} />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Hotspots: correctivos en 30 días por módulo" subtitle="Oscuro = activa regla R1 (≥ 3) · cob. = cobertura de pruebas">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={hot} layout="vertical" margin={{ top: 10, right: 70, left: 10, bottom: 0 }}>
              <CartesianGrid stroke="#e7ebf0" horizontal={false} />
              <XAxis type="number" domain={[0, 7]} allowDecimals={false} tickLine={false} />
              <YAxis type="category" dataKey="modulo" width={90} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v, _n, p) => [`${v} correctivos · cobertura ${p.payload.cobertura} %`, p.payload.modulo]} />
              <ReferenceLine x={3} stroke="#d93a3a" strokeDasharray="6 4" label={{ value: 'R1: ≥ 3', position: 'top', fill: '#d93a3a', fontSize: 12 }} />
              <Bar dataKey="n" radius={[0, 4, 4, 0]}>
                {hot.map((r) => <Cell key={r.modulo} fill={r.r1 ? '#2272cf' : '#a3c8f5'} />)}
                <LabelList dataKey="n" position="right" formatter={(v) => v} content={({ x, y, width, height, index }) => (
                  <text x={x + width + 6} y={y + height / 2 + 4} fontSize={12} fill="#334">{hot[index].n} · cob. {hot[index].cobertura} %</text>
                )} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Alertas y acciones automáticas" subtitle="Cada alerta muestra la acción que el sistema ya ejecutó" className="alerts-card">
          <ul className="alerts">
            {alerts.map((a, i) => (
              <li key={i}>
                <Semaforo status={a.status}>{{ crit: 'CRÍTICO', alert: 'ALERTA', watch: 'VIGILAR', ok: 'OK' }[a.status]}</Semaforo>
                <div>
                  <strong>{a.link ? <Link to={`/ticket/${a.link}`}>{a.titulo}</Link> : a.titulo}</strong>
                  <span className="muted small">{a.accion}</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Tickets por tipo ISO/IEC/IEEE 14764" subtitle="Separa el trabajo reactivo (correctivo) del evolutivo y preventivo">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={tipos} margin={{ top: 16, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#e7ebf0" vertical={false} />
              <XAxis dataKey="tipo" tickLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="abiertos" name="Abiertos" stackId="a">
                {tipos.map((t) => <Cell key={t.key} fill={TIPO_COLOR[t.key]} />)}
              </Bar>
              <Bar dataKey="cerrados" name="Cerrados / rechazados" stackId="a" fill="#c3ccd6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Indicadores de apoyo" subtitle="Se muestran como alertas, no como tarjetas principales">
          <table className="table compact">
            <thead><tr><th>Indicador</th><th>Valor</th><th>Umbral</th><th>Estado</th></tr></thead>
            <tbody>
              <tr><td>5 · Desviación de estimación (TK-02)</td><td>31 %</td><td>&gt; 30 %</td><td><Semaforo status="alert">ALERTA</Semaforo></td></tr>
              <tr><td>6 · Tasa de fallo de cambios</td><td>{pct(k.cfr.valor)}</td><td>&gt; 15 %</td><td><Semaforo status={k.cfr.status} /></td></tr>
              <tr><td>7 · Bus factor mínimo (componentes críticos)</td><td>{k.bus.valor}</td><td>&lt; 2</td><td><Semaforo status={k.bus.status} /></td></tr>
            </tbody>
          </table>
        </Card>

        <Card title="Lectura diagnóstica (Leyes de Lehman)" className="lehman">
          <ul className="laws">
            <li><strong>2.ª Ley · Complejidad creciente:</strong> MTTR de Pagos +31 % y clases de más de 2.500 líneas (R6) → refactorizar antes de agregar funciones.</li>
            <li><strong>5.ª Ley · Familiaridad:</strong> LiquidacionFinanciera.java depende de una sola persona (bus factor {state.components.find((c) => c.id === 'C01').bus_factor}). Meta: ≥ 2 este trimestre.</li>
            <li><strong>7.ª Ley · Calidad decreciente:</strong> el índice reactivo pasó de 38 % a {Math.round(k.reactivo.valor)} %; los correctivos se concentran en Liquidación, Pagos y Certificados (cobertura 6–62 %).</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
