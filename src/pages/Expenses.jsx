import { CalendarDays, CalendarRange, Wallet } from 'lucide-react'
import { carName } from '../components/CarCard'
import ExpenseCharts from '../components/ExpenseCharts'
import RecordListPage from '../components/RecordListPage'
import StatCard from '../components/StatCard'
import { expensesService } from '../services/expensesService'
import { formatDate, formatMoney } from '../utils/dates'
import { expenseTotals, sumExpenses } from '../utils/expenses'
import { expenseCategories } from '../utils/validation'

const definition = {
  service: expensesService, kind: 'expenses', title: 'Spese', icon: Wallet,
  description: 'Registra le spese e controlla quanto spendi per ogni automobile.',
  singular: 'spesa', article: 'la spesa', add: 'Aggiungi spesa',
  emptyTitle: 'Non hai ancora registrato spese', emptyDescription: 'Aggiungi una spesa per iniziare a monitorare i costi.',
  savedMessage: 'Spesa aggiunta.', deletedMessage: 'Spesa eliminata.',
  dateKey: 'expense_date', categories: expenseCategories, categoryKey: 'category', period: true,
  labelOf: (item) => item.description, searchValues: (item) => [item.description, item.category],
  columns: [
    { id: 'description', label: 'Descrizione', cell: (item) => item.description },
    { id: 'car', label: 'Automobile', cell: (item, { carMap }) => carMap.has(item.car_id) ? carName(carMap.get(item.car_id)) : '—' },
    { id: 'category', label: 'Categoria', cell: (item) => item.category },
    { id: 'date', label: 'Data', cell: (item) => formatDate(item.expense_date) },
    { id: 'amount', label: 'Importo', cell: (item) => formatMoney(item.amount) },
  ],
}

function Totals({ all, today }) {
  const totals = expenseTotals(all, today)
  return <div className="stat-grid expense-stats">
    <StatCard icon={Wallet} label="Totale generale" value={formatMoney(totals.all)} />
    <StatCard icon={CalendarDays} label="Mese corrente" value={formatMoney(totals.month)} tone="green" />
    <StatCard icon={CalendarRange} label="Anno corrente" value={formatMoney(totals.year)} tone="violet" />
  </div>
}

function Charts({ items, cars }) {
  return <section className="expense-analysis">
    <div className="section-heading"><h2>Analisi delle spese</h2><strong>Totale filtrato {formatMoney(sumExpenses(items))}</strong></div>
    <ExpenseCharts items={items} cars={cars} />
  </section>
}

export default function Expenses() {
  return <RecordListPage definition={definition} Overview={Totals} Analysis={Charts} />
}
