import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'

export default function NotFound() {
  return <div className="panel"><EmptyState title="Pagina non trovata" description="Controlla l’indirizzo o torna alla dashboard.">
    <Link className="button primary" to="/dashboard">Vai alla dashboard</Link>
  </EmptyState></div>
}
