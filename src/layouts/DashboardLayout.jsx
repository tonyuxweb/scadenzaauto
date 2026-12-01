import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { Dialog } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../utils/errors'

const titles = {
  dashboard: 'Dashboard', automobili: 'Le mie automobili', scadenze: 'Scadenze',
  manutenzione: 'Manutenzione', spese: 'Spese', documenti: 'Documenti', impostazioni: 'Impostazioni',
}

export default function DashboardLayout() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')

  async function logout() {
    setMenuOpen(false)
    setLoggingOut(true)
    setError('')
    try {
      await signOut()
    } catch (requestError) {
      setError(errorMessage(requestError, 'Non è stato possibile uscire. Riprova.'))
    } finally {
      setLoggingOut(false)
    }
  }

  const sidebarProps = { onLogout: logout, loggingOut }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault()
      document.getElementById('main-content').focus()
    }}>Vai al contenuto</a>
    <aside className="desktop-sidebar"><Sidebar {...sidebarProps} /></aside>
    {menuOpen && <Dialog className="mobile-sidebar" labelledBy="mobile-menu-label" onClose={() => setMenuOpen(false)}>
      <span id="mobile-menu-label" className="sr-only">Menu principale</span>
      <Sidebar {...sidebarProps} mobile onClose={() => setMenuOpen(false)} />
    </Dialog>}
    <div className="app-body">
      <Navbar title={titles[location.pathname.split('/')[1]] ?? 'ScadenzaAuto'} email={user.email} onMenu={() => setMenuOpen(true)} />
      <main className="workspace" id="main-content" tabIndex={-1}>
        {error && <p className="feedback error" role="alert">{error}</p>}
        {location.state?.message && <p className="feedback success" role="status">{location.state.message}</p>}
        <Outlet />
      </main>
    </div>
  </div>
}
