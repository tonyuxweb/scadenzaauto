import { Wrench } from 'lucide-react'
import { carName } from '../components/CarCard'
import RecordListPage from '../components/RecordListPage'
import { maintenanceService } from '../services/maintenanceService'
import { formatDate, formatMoney, formatNumber } from '../utils/dates'
import { maintenanceCategories } from '../utils/validation'

const definition = {
  service: maintenanceService, kind: 'maintenance', title: 'Manutenzione', icon: Wrench,
  description: 'Consulta lo storico degli interventi e dei lavori sulle tue auto.',
  singular: 'intervento', article: 'l’intervento', add: 'Registra intervento',
  emptyTitle: 'Non hai ancora registrato interventi', emptyDescription: 'Registra un tagliando, una riparazione o un altro lavoro.',
  savedMessage: 'Intervento registrato.', deletedMessage: 'Intervento eliminato.',
  dateKey: 'service_date', categories: maintenanceCategories, categoryKey: 'category',
  labelOf: (item) => item.title, searchValues: (item) => [item.title, item.workshop, item.notes, item.category],
  columns: [
    { id: 'title', label: 'Intervento', cell: (item) => <>{item.title}{item.workshop && <small>{item.workshop}</small>}</> },
    { id: 'car', label: 'Automobile', cell: (item, { carMap }) => carMap.has(item.car_id) ? carName(carMap.get(item.car_id)) : '—' },
    { id: 'category', label: 'Categoria', cell: (item) => item.category },
    { id: 'date', label: 'Data', cell: (item) => formatDate(item.service_date) },
    { id: 'mileage', label: 'Chilometraggio', cell: (item) => item.mileage == null ? '—' : `${formatNumber(item.mileage)} km` },
    { id: 'amount', label: 'Costo', cell: (item) => formatMoney(item.amount) },
  ],
}

export default function Maintenance() {
  return <RecordListPage definition={definition} />
}
