import { useCallback, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { carsService } from '../services/carsService'
import { useResource } from '../hooks/useResource'
import { useToday } from '../hooks/useToday'
import { recordFields } from '../utils/validation'
import { carName } from './CarCard'
import PageHeader from './PageHeader'
import EmptyState from './EmptyState'
import ResourceState from './ResourceState'
import RecordForm from './RecordForm'
import DeleteRecord from './DeleteRecord'
import RowActions from './RowActions'
import Pagination from './Pagination'

export function FilterSelect({ label, values, value, onChange, all }) {
  return <label>{label}
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {all && <option value="">{all}</option>}
      {values.map((option) => <option key={option.value ?? option} value={option.value ?? option}>{option.label ?? option}</option>)}
    </select>
  </label>
}

export function RecordsTable({ caption, columns, rows, context, actions }) {
  return <div className="panel table-panel">
    <table>
      <caption className="sr-only">{caption}</caption>
      <thead><tr>
        {columns.map(({ id, label }) => <th scope="col" key={id}>{label}</th>)}
        <th scope="col" className="actions-column">Azioni</th>
      </tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>
        {columns.map(({ id, label, cell }, index) =>
          <td key={id} className={index === 0 ? 'main-cell' : undefined} data-label={label}>{cell(row, context)}</td>)}
        <td className="actions-column" data-label="Azioni">{actions(row)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export default function RecordListPage({ definition, Overview, Analysis, fileField, documentActions }) {
  const {
    service, title, description, icon: Icon, kind, singular, article, emptyDescription, add,
    columns, categories, categoryKey, dateKey, defaultSort = 'desc', labelOf, searchValues, bands, bandOf, period,
  } = definition
  const today = useToday()
  const load = useCallback((signal) => Promise.all([carsService.list({ signal }), service.list({ signal })]), [service])
  const resource = useResource(load)
  const [params, setParams] = useSearchParams()
  const [editor, setEditor] = useState(null)
  const [target, setTarget] = useState(null)
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState(defaultSort)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [message, setMessage] = useState('')

  function changeParam(key, value) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  function addRecord(carId) {
    setMessage('')
    setEditor({ car_id: carId || '' })
  }

  const feedback = typeof message === 'string' ? { text: message } : message

  return <>
    <PageHeader title={title} description={description}>
      <button className="button primary" type="button" disabled={!resource.data?.[0].length} onClick={() => addRecord(params.get('auto'))}>
        <Plus size={19} />{add}
      </button>
    </PageHeader>
    {feedback.text && <p className={`feedback ${feedback.error ? 'error' : 'success'}`} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    <ResourceState resource={resource}>{([cars, items]) => {
      if (!cars.length) return <div className="panel"><EmptyState icon={Icon} title="Aggiungi prima un’automobile"
        description={`Per usare la sezione ${title.toLowerCase()}, registra un’automobile nel garage.`}>
        <Link to="/automobili?nuova=1" className="button primary"><Plus size={18} />Aggiungi automobile</Link>
      </EmptyState></div>

      const carMap = new Map(cars.map((car) => [car.id, car]))
      const carId = carMap.has(params.get('auto')) ? params.get('auto') : ''
      const band = bands?.some(({ id }) => id === params.get('stato')) ? params.get('stato') : ''
      const query = search.trim().toLocaleLowerCase('it')
      const context = { today, carMap }
      const invalidPeriod = Boolean(start && end && start > end)
      const filtered = items.filter((item) => {
        if (carId && item.car_id !== carId) return false
        if (category && item[categoryKey] !== category) return false
        if (band && bandOf(item, today) !== band) return false
        if (period && ((start && item[dateKey] < start) || (end && item[dateKey] > end))) return false
        return !query || searchValues(item).some((value) => value?.toLocaleLowerCase('it').includes(query))
      }).sort((a, b) => sort === 'asc' ? a[dateKey].localeCompare(b[dateKey]) : b[dateKey].localeCompare(a[dateKey]))

      return <>
        {Overview && <Overview all={items} items={filtered} cars={cars} today={today} />}
        {items.length > 0 && <div className="filters panel">
          <label>Cerca<span className="search-input"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cerca per nome" /></span></label>
          <FilterSelect label="Automobile" value={carId} values={cars.map((car) => ({ value: car.id, label: `${carName(car)} · ${car.plate}` }))}
            all="Tutte le automobili" onChange={(value) => changeParam('auto', value)} />
          {categories && <FilterSelect label={categoryKey === 'type' ? 'Tipologia' : 'Categoria'} value={category}
            values={categories} all="Tutte" onChange={setCategory} />}
          {bands && <FilterSelect label="Stato" value={band} values={bands.map(({ id, label }) => ({ value: id, label }))}
            all="Tutti gli stati" onChange={(value) => changeParam('stato', value)} />}
          {period && <>
            <label>Dal<input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label>
            <label>Al<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
          </>}
          <FilterSelect label="Ordina per" value={sort} onChange={setSort}
            values={[{ value: 'asc', label: 'Data crescente' }, { value: 'desc', label: 'Data decrescente' }]} />
        </div>}
        {invalidPeriod && <p className="feedback error" role="alert">La data finale deve essere uguale o successiva a quella iniziale.</p>}
        {filtered.length ? <Pagination key={JSON.stringify([carId, category, band, search, start, end, sort])} items={filtered}>
          {(rows) => <RecordsTable caption={title} columns={columns} rows={rows} context={context} actions={(item) =>
            <RowActions name={labelOf(item)} onEdit={!fileField ? () => setEditor(item) : null} onDelete={() => setTarget(item)}>
              {documentActions?.(item, setMessage)}
            </RowActions>} />}
        </Pagination> : <div className="panel"><EmptyState icon={Icon}
          title={items.length ? 'Nessun risultato' : (definition.emptyTitle ?? `Nessun elemento in ${title.toLowerCase()}`)}
          description={items.length ? 'Modifica i filtri per vedere altri risultati.' : emptyDescription}>
          {!items.length && <button className="button primary" type="button" onClick={() => addRecord(carId)}><Plus size={18} />{add}</button>}
        </EmptyState></div>}
        {Analysis && items.length > 0 && <Analysis items={filtered} cars={cars} />}
        {editor && <RecordForm title={editor.id ? `Modifica ${singular}` : add} fields={definition.fields?.(cars) ?? recordFields(kind, cars)}
          values={editor} fileField={fileField} onClose={() => {
            setEditor(null)
            if (fileField) resource.refresh()
          }} onSave={async (data, file) => {
            if (fileField) await service.upload(data, file)
            else await service.save(data, editor.id)
            setMessage(editor.id ? 'Modifiche salvate.' : (definition.savedMessage ?? 'Elemento aggiunto.'))
            setEditor(null)
            resource.refresh()
          }} />}
        {target && <DeleteRecord title={`Elimina ${singular}`}
          description={`Eliminare ${article} «${labelOf(target)}»?`} onClose={() => setTarget(null)} onDelete={async () => {
            await service.remove(target)
            setMessage(definition.deletedMessage ?? 'Elemento eliminato.')
            setTarget(null)
            resource.refresh()
          }} />}
      </>
    }}</ResourceState>
  </>
}
