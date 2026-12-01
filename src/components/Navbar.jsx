import { CarFront, Menu, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Navbar({ title, email, onMenu }) {
  return <header className="topbar">
    <div className="topbar-title">
      <button type="button" className="icon-button mobile-toggle" onClick={onMenu} aria-label="Apri menu"><Menu size={22} /></button>
      <Link className="mobile-brand" to="/dashboard"><CarFront size={21} aria-hidden="true" />ScadenzaAuto</Link>
      <span className="desktop-title">{title}</span>
    </div>
    <Link className="topbar-profile" to="/impostazioni" aria-label="Impostazioni account">
      <span className="profile-icon"><UserRound size={17} aria-hidden="true" /></span>
      <span className="profile-email">{email}</span>
    </Link>
  </header>
}
