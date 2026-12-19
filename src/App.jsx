import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './store.jsx';
import { fmtDate } from './domain/metrics.js';
import Dashboard from './pages/Dashboard.jsx';
import Tickets from './pages/Tickets.jsx';
import NewTicket from './pages/NewTicket.jsx';
import TicketDetail from './pages/TicketDetail.jsx';

export default function App() {
  const { state, dispatch } = useStore();
  const { pathname } = useLocation();
  const inTickets = pathname.startsWith('/ticket');
  const reset = () => {
    if (window.confirm('¿Reiniciar la demo? Se perderán los cambios hechos en el prototipo.')) dispatch({ type: 'RESET' });
  };
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden>⚙</span>
          <div>
            <strong>SIA-Académico v3.4 · Gestión de Tickets de Mantenimiento</strong>
            <span>ISO/IEC/IEEE 14764 · Diagnóstico evolutivo (Leyes de Lehman)</span>
          </div>
        </div>
        <nav className="nav">
          <NavLink to="/dashboard">① Tablero KPIs</NavLink>
          <NavLink to="/tickets" className={({ isActive }) => (isActive || inTickets ? 'active' : '')}>② Bandeja</NavLink>
          <NavLink to="/nuevo">③ Registrar ticket</NavLink>
        </nav>
        <div className="clock">
          <span title="El reloj simulado avanza 1 h con cada transición">🕘 {fmtDate(state.clock, true)}</span>
          <button className="btn btn-ghost" onClick={reset}>Reiniciar demo</button>
        </div>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/nuevo" element={<NewTicket />} />
          <Route path="/ticket/:id" element={<TicketDetail />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
      {state.toast && <div className="toast" role="status">{state.toast}</div>}
      <footer className="foot">Prototipo académico · Universidad del Magdalena · Mantenimiento y Evolución de Productos Software · datos simulados</footer>
    </div>
  );
}
