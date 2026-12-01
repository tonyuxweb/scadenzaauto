import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CarFront, ChartNoAxesColumn, ChartPie } from 'lucide-react'
import { carName } from './CarCard'
import EmptyState from './EmptyState'
import { formatMoney } from '../utils/dates'
import { groupExpenses } from '../utils/expenses'

const colors = ['#2563EB', '#60A5FA', '#0F9E79', '#8B5CF6', '#F59E0B', '#E86064', '#1599B6', '#687A96']
const monthLabel = new Intl.DateTimeFormat('it-IT', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const compact = new Intl.NumberFormat('it-IT', { notation: 'compact', maximumFractionDigits: 1 })

function LegendItem({ color, label, total }) {
  return <li><span className="expiry-dot" style={{ background: color }} aria-hidden="true" />
    <span>{label}</span><strong>{formatMoney(total)}</strong></li>
}

function ChartPanel({ title, icon: Icon, items, children }) {
  return <section className="panel chart-panel">
    <header className="panel-heading"><h2><Icon size={18} />{title}</h2></header>
    {items.length ? <div className="chart-body">{children}</div> :
      <EmptyState icon={Icon} title="Nessuna spesa da mostrare" />}
  </section>
}

export default function ExpenseCharts({ items, cars }) {
  const monthly = groupExpenses(items, (item) => item.expense_date.slice(0, 7))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((item) => ({ ...item, name: monthLabel.format(new Date(`${item.key}-01T12:00:00Z`)) }))
  const categories = groupExpenses(items, (item) => item.category).sort((a, b) => b.total - a.total)
  const byCar = new Map(groupExpenses(items, (item) => item.car_id).map(({ key, total }) => [key, total]))
  const vehicles = cars.filter(({ id }) => byCar.has(id)).map((car) => ({
    key: car.id, name: carName(car), plate: car.plate, total: byCar.get(car.id),
  })).sort((a, b) => b.total - a.total)
  const euroTooltip = (value) => [formatMoney(value), 'Totale']

  return <div className="charts-grid">
    <ChartPanel title="Spese mensili" icon={ChartNoAxesColumn} items={monthly}>
      <div className="chart-frame">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly} margin={{ top: 6, right: 6, left: 3, bottom: 0 }}>
            <CartesianGrid stroke="#e4eaf3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={14} />
            <YAxis tickFormatter={(value) => compact.format(value)} width={42} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={euroTooltip} cursor={{ fill: '#eef4ff' }} />
            <Bar dataKey="total" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={48} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
    <ChartPanel title="Distribuzione per categoria" icon={ChartPie} items={categories}>
      <div className="chart-frame pie-frame">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={categories} dataKey="total" nameKey="key" innerRadius="49%" outerRadius="79%" paddingAngle={categories.length > 1 ? 2 : 0} isAnimationActive={false}>
              {categories.map(({ key }, index) => <Cell key={key} fill={colors[index % colors.length]} />)}
            </Pie>
            <Tooltip formatter={(value, name) => [formatMoney(value), name]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="chart-legend">
        {categories.map(({ key, total }, index) => <LegendItem key={key} color={colors[index % colors.length]} label={key} total={total} />)}
      </ul>
    </ChartPanel>
    <ChartPanel title="Confronto tra automobili" icon={CarFront} items={vehicles}>
      <div className="chart-frame">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={vehicles} margin={{ top: 6, right: 6, left: 3, bottom: 0 }}>
            <CartesianGrid stroke="#e4eaf3" vertical={false} />
            <XAxis dataKey="plate" tick={{ fontSize: 11 }} minTickGap={14} tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(value) => compact.format(value)} width={42} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip formatter={euroTooltip} labelFormatter={(_, payload) => payload[0]?.payload.name} cursor={{ fill: '#eef4ff' }} />
            <Bar dataKey="total" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={48} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="chart-legend">
        {vehicles.map(({ key, name, plate, total }) => <LegendItem key={key} color="#2563eb" label={`${name} · ${plate}`} total={total} />)}
      </ul>
    </ChartPanel>
  </div>
}
