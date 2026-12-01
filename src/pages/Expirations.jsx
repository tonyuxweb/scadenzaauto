import { CalendarClock } from 'lucide-react'
import Badge from '../components/Badge'
import { carName } from '../components/CarCard'
import RecordListPage from '../components/RecordListPage'
import { expirationsService } from '../services/expirationsService'
import { formatDate, formatMoney } from '../utils/dates'
import { expirationBand, expirationBands, expirationStatus } from '../utils/expirations'
import { expirationTypes } from '../utils/validation'

const definition = {
  service: expirationsService, kind: 'expirations', title: 'Scadenze', icon: CalendarClock,
  description: 'Controlla le date di assicurazione, revisione, bollo e altre scadenze.',
  singular: 'scadenza', article: 'la scadenza', add: 'Aggiungi scadenza',
  emptyTitle: 'Non hai ancora scadenze', emptyDescription: 'Aggiungi una data da tenere sotto controllo per una delle tue auto.',
  savedMessage: 'Scadenza aggiunta.', deletedMessage: 'Scadenza eliminata.',
  dateKey: 'due_date', defaultSort: 'asc', categories: expirationTypes, categoryKey: 'type',
  labelOf: (item) => item.title, searchValues: (item) => [item.title, item.company, item.notes],
  bands: expirationBands, bandOf: (item, today) => expirationBand(item.due_date, today).id,
  columns: [
    { id: 'title', label: 'Titolo', cell: (item) => <>{item.title}{item.company && <small>{item.company}</small>}</> },
    { id: 'car', label: 'Automobile', cell: (item, { carMap }) => carMap.has(item.car_id) ? carName(carMap.get(item.car_id)) : '—' },
    { id: 'type', label: 'Tipologia', cell: (item) => item.type },
    { id: 'date', label: 'Data di scadenza', cell: (item) => formatDate(item.due_date) },
    { id: 'amount', label: 'Importo', cell: (item) => formatMoney(item.amount) },
    { id: 'state', label: 'Stato', cell: (item, { today }) => <Badge {...expirationStatus(item.due_date, today)} /> },
  ],
}

export default function Expirations() {
  return <RecordListPage definition={definition} />
}
