import { useState } from 'react'
import { CarFront, Plus, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import ResourceState from '../components/ResourceState'
import CarCard, { carName } from '../components/CarCard'
import Pagination from '../components/Pagination'
import RowActions from '../components/RowActions'
import RecordForm from '../components/RecordForm'
import DeleteRecord from '../components/DeleteRecord'
import { carsService } from '../services/carsService'
import { useResource } from '../hooks/useResource'
import { carFields } from '../utils/validation'

const load = (signal) => carsService.list({ signal })

export default function Cars() {
  const cars = useResource(load)
  const [params, setParams] = useSearchParams()
  const [editor, setEditor] = useState(null)
  const [target, setTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')
  const [message, setMessage] = useState('')
  const formCar = editor ?? (params.get('nuova') === '1' ? {} : null)

  function closeForm() {
    setEditor(null)
    if (params.has('nuova')) setParams({}, { replace: true })
  }

  return <>
    <PageHeader title="Le mie automobili" description="Gestisci le automobili del tuo garage.">
      <button className="button primary" onClick={() => setEditor({})}><Plus size={19} />Aggiungi automobile</button>
    </PageHeader>
    {message && <p className="feedback success" role="status">{message}</p>}
    <ResourceState resource={cars}>{(items) => {
      const query = search.trim().toLocaleLowerCase('it')
      const filtered = items.filter((item) => `${carName(item)} ${item.plate}`.toLocaleLowerCase('it').includes(query))
      if (sort === 'name') filtered.sort((a, b) => carName(a).localeCompare(carName(b), 'it'))
      if (sort === 'old') filtered.reverse()
      if (!items.length) return <div className="panel"><EmptyState icon={CarFront} title="Il garage è vuoto"
        description="Aggiungi la tua prima automobile per tenere traccia di scadenze, interventi e spese.">
        <button className="button primary" onClick={() => setEditor({})}><Plus size={18} />Aggiungi automobile</button>
      </EmptyState></div>
      return <>
        <div className="filters panel">
          <label>Cerca automobile<span className="search-input"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Marca, modello o targa" /></span></label>
          <label>Ordina per<select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="recent">Inserite di recente</option><option value="old">Inserite da più tempo</option><option value="name">Marca e modello</option>
          </select></label>
        </div>
        {!filtered.length ? <div className="panel"><EmptyState title="Nessun risultato" description="Prova con un’altra ricerca." /></div> :
          <Pagination key={`${search}:${sort}`} items={filtered} pageSize={9}>{(page) => <div className="car-grid">
            {page.map((car) => <CarCard key={car.id} car={car} actions={<RowActions name={carName(car)}
              onEdit={() => setEditor(car)} onDelete={() => setTarget(car)} />} />)}
          </div>}</Pagination>}
      </>
    }}</ResourceState>
    {formCar && <RecordForm title={formCar.id ? 'Modifica automobile' : 'Aggiungi automobile'} fields={carFields()} values={formCar}
      onClose={closeForm} onSave={async (fields) => {
        await carsService.save(fields, formCar.id)
        setMessage(formCar.id ? 'Automobile aggiornata.' : 'Automobile aggiunta.')
        closeForm()
        cars.refresh()
      }} />}
    {target && <DeleteRecord title="Elimina automobile"
      description={`Eliminare ${carName(target)}? Verranno eliminati anche scadenze, interventi, spese e documenti associati.`}
      onClose={() => setTarget(null)} onDelete={async () => {
        await carsService.remove(target.id)
        setTarget(null)
        setMessage('Automobile eliminata.')
        cars.refresh()
      }} />}
  </>
}
