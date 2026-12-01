import { ArrowRight, CalendarClock, CarFront, CircleAlert, Plus, Wallet, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import CarCard, { carName } from '../components/CarCard'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import ResourceState from '../components/ResourceState'
import StatCard from '../components/StatCard'
import { useResource } from '../hooks/useResource'
import { useToday } from '../hooks/useToday'
import { carsService } from '../services/carsService'
import { expirationsService } from '../services/expirationsService'
import { maintenanceService } from '../services/maintenanceService'
import { expensesService } from '../services/expensesService'
import { sumExpenses } from '../utils/expenses'
import { formatDate, formatMoney } from '../utils/dates'
import { daysUntil, expirationBand, expirationBands, expirationStatus } from '../utils/expirations'

const load = (signal) => Promise.all([carsService.list({ signal }), expirationsService.list({ signal }), maintenanceService.list({ signal }), expensesService.list({ signal })])

function Preview({ title, to, icon: Icon, emptyTitle, emptyDescription, items, render }) {
  return <section className="panel">
    <header className="panel-heading">
      <h2><Icon size={18} aria-hidden="true" />{title}</h2>
      <Link className="text-link" to={to}>Vedi tutto <ArrowRight size={15} /></Link>
    </header>
    {items.length ? <ul className="preview-list">{items.map((item) => <li key={item.id}>{render(item)}</li>)}</ul> :
      <EmptyState icon={Icon} title={emptyTitle} description={emptyDescription} />}
  </section>
}

export default function Dashboard() {
  const resource = useResource(load)
  const today = useToday()

  return <>
    <PageHeader title="Dashboard" description="Tieni sotto controllo le tue automobili e le prossime scadenze.">
      <Link className="button primary" to="/automobili?nuova=1"><Plus size={18} />Aggiungi automobile</Link>
    </PageHeader>
    <ResourceState resource={resource}>{([cars, expirations, maintenance, expenses]) => {
      const carMap = new Map(cars.map((car) => [car.id, car]))
      const nameOf = (item) => carMap.has(item.car_id) ? carName(carMap.get(item.car_id)) : 'Automobile'
      const counts = Object.fromEntries(expirationBands.map(({ id }) => [id, 0]))
      for (const item of expirations) counts[expirationBand(item.due_date, today).id] += 1
      const upcoming = expirations.filter((item) => daysUntil(item.due_date, today) >= 0).slice(0, 4)

      return <div className="dashboard-grid">
        <div className="stat-grid">
          <StatCard icon={CarFront} label="Automobili" value={cars.length} />
          <StatCard icon={CalendarClock} label="Scadenze imminenti" value={counts['7-giorni'] + counts['30-giorni']} tone="orange" />
          <StatCard icon={CircleAlert} label="Scadenze superate" value={counts.scadute} tone="red" />
          <StatCard icon={Wrench} label="Manutenzioni" value={maintenance.length} tone="violet" />
          <StatCard icon={Wallet} label="Spese registrate" value={formatMoney(sumExpenses(expenses))} tone="green" />
        </div>
        <div className="dashboard-columns">
          <section className="panel expiry-summary">
            <header className="panel-heading"><h2><CalendarClock size={18} />Riepilogo scadenze</h2></header>
            <div className="expiry-content">
              <div className="expiry-bar" aria-hidden="true">
                {expirations.length > 0 && expirationBands.map(({ id, tone }) => counts[id] > 0 &&
                  <span key={id} className={`bar-${tone}`} style={{ flexGrow: counts[id] }} />)}
              </div>
              {expirationBands.map(({ id, label, tone }) => <Link className="expiry-row" key={id} to={`/scadenze?stato=${id}`}>
                <span className={`expiry-dot bar-${tone}`} /><span>{label}</span><strong>{counts[id]}</strong>
              </Link>)}
            </div>
          </section>
          <Preview title="Prossime scadenze" to="/scadenze" icon={CalendarClock} emptyTitle="Nessuna scadenza in programma"
            emptyDescription="Le date delle prossime scadenze compariranno qui." items={upcoming}
            render={(item) => <>
              <div><strong>{item.title}</strong><small>{nameOf(item)} · {formatDate(item.due_date)}</small></div>
              <Badge {...expirationStatus(item.due_date, today)} />
            </>} />
        </div>
        <Preview title="Ultime manutenzioni" to="/manutenzione" icon={Wrench} emptyTitle="Nessun intervento registrato"
          emptyDescription="Gli interventi più recenti compariranno qui." items={maintenance.slice(0, 4)}
          render={(item) => <>
            <div><strong>{item.title}</strong><small>{nameOf(item)} · {formatDate(item.service_date)}</small></div>
            <Badge label={item.category} tone="violet" />
          </>} />
        <section>
          <header className="section-heading">
            <h2>Le mie automobili</h2><Link className="text-link" to="/automobili">Vedi garage <ArrowRight size={15} /></Link>
          </header>
          {cars.length ? <div className="car-grid">{cars.slice(0, 3).map((car) => <CarCard key={car.id} car={car} />)}</div> :
            <div className="panel"><EmptyState icon={CarFront} title="Il garage è vuoto" description="Per iniziare, registra la tua prima automobile.">
              <Link className="button secondary" to="/automobili?nuova=1"><Plus size={17} />Aggiungi automobile</Link>
            </EmptyState></div>}
        </section>
      </div>
    }}</ResourceState>
  </>
}
