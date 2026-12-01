import { useCallback, useState } from 'react'
import { ArrowLeft, CalendarClock, Files, Wallet, Wrench } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ResourceState from '../components/ResourceState'
import RowActions from '../components/RowActions'
import DeleteRecord from '../components/DeleteRecord'
import RecordForm from '../components/RecordForm'
import { carName } from '../components/CarCard'
import { useResource } from '../hooks/useResource'
import { carsService } from '../services/carsService'
import { carFields } from '../utils/validation'
import { formatDate, formatNumber } from '../utils/dates'
import NotFound from './NotFound'

export default function CarDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const load = useCallback((signal) => {
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return null
    return carsService.get(id, signal)
  }, [id])
  const resource = useResource(load)
  const [dialog, setDialog] = useState('')
  const [message, setMessage] = useState('')

  return <>
    <Link className="text-link back-link" to="/automobili"><ArrowLeft size={17} />Le mie automobili</Link>
    <ResourceState resource={resource}>{(car) => {
      if (!car) return <NotFound />
      return <>
        <PageHeader title={carName(car)} description="Scheda automobile">
          <RowActions name={carName(car)} onEdit={() => setDialog('edit')} onDelete={() => setDialog('delete')} />
        </PageHeader>
        {message && <p className="feedback success" role="status">{message}</p>}
        <section className="panel">
          <div className="panel-heading"><h2>Dati automobile</h2><span className="plate">{car.plate}</span></div>
          <dl className="detail-grid panel-body">
            <div><dt>Anno di immatricolazione</dt><dd>{car.year}</dd></div>
            <div><dt>Alimentazione</dt><dd>{car.fuel_type}</dd></div>
            <div><dt>Chilometraggio</dt><dd>{formatNumber(car.mileage)} km</dd></div>
            <div><dt>Colore</dt><dd>{car.color || '—'}</dd></div>
            <div><dt>Data di inserimento</dt><dd>{formatDate(car.created_at)}</dd></div>
            {car.notes && <div className="detail-note"><dt>Note</dt><dd>{car.notes}</dd></div>}
          </dl>
        </section>
        <div className="detail-links">
          {[['Scadenze', 'scadenze', CalendarClock], ['Manutenzione', 'manutenzione', Wrench],
            ['Spese', 'spese', Wallet], ['Documenti', 'documenti', Files]].map(([label, to, Icon]) =>
            <Link key={to} to={`/${to}?auto=${car.id}`} className="button secondary"><Icon size={18} />{label}</Link>)}
        </div>
        {dialog === 'edit' && <RecordForm title="Modifica automobile" onClose={() => setDialog('')} fields={carFields()} values={car}
          onSave={async (fields) => {
            await carsService.save(fields, car.id)
            setMessage('Automobile aggiornata.')
            setDialog('')
            resource.refresh()
          }} />}
        {dialog === 'delete' && <DeleteRecord title="Elimina automobile"
          description="Verranno eliminati anche tutti i dati e i documenti associati a questa automobile."
          onClose={() => setDialog('')} onDelete={async () => {
            await carsService.remove(car.id)
            navigate('/automobili', { replace: true, state: { message: 'Automobile eliminata.' } })
          }} />}
      </>
    }}</ResourceState>
  </>
}
