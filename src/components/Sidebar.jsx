import { CalendarClock, CarFront, Files, LayoutDashboard, LogOut, Settings, Wallet, Wrench, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  ['Dashboard', '/dashboard', LayoutDashboard],
  ['Le mie automobili', '/automobili', CarFront],
  ['Scadenze', '/scadenze', CalendarClock],
  ['Manutenzione', '/manutenzione', Wrench],
  ['Spese', '/spese', Wallet],
  ['Documenti', '/documenti', Files],
]

export default function Sidebar({ mobile = false, onClose, onLogout, loggingOut }) {
  return <div className="sidebar-inner">
    <div className="sidebar-heading">
      <NavLink className="brand" to="/dashboard" onClick={onClose}>
        <span className="brand-icon"><CarFront size={21} aria-hidden="true" /></span>
        <span>Scadenza<span className="brand-accent">Auto</span></span>
      </NavLink>
      {mobile && <button className="icon-button" type="button" onClick={onClose} aria-label="Chiudi menu"><X size={21} /></button>}
    </div>
    <nav className="navigation" aria-label="Navigazione principale">
      <div className="nav-main">
        {items.map(([label, to, Icon]) => <NavLink className="nav-link" key={to} to={to} onClick={onClose}>
          <Icon size={19} aria-hidden="true" />{label}
        </NavLink>)}
      </div>
      <div className="nav-footer">
        <NavLink className="nav-link" to="/impostazioni" onClick={onClose}><Settings size={19} />Impostazioni</NavLink>
        <button className="nav-link" type="button" onClick={onLogout} disabled={loggingOut}>
          <LogOut size={19} />{loggingOut ? 'Esco…' : 'Esci'}
        </button>
      </div>
    </nav>
  </div>
}
