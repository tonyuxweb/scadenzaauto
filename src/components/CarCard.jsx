import { ArrowUpRight, CarFront, Fuel, Gauge } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatNumber } from '../utils/dates'

export function carName(car) {
  return `${car.brand} ${car.model}`
}

export default function CarCard({ car, actions }) {
  return <article className="panel car-card">
    <div className="car-card-top">
      <span className="stat-icon tone-blue"><CarFront size={23} aria-hidden="true" /></span>
      <span className="plate">{car.plate}</span>
    </div>
    <h2>{carName(car)}</h2>
    <div className="car-meta"><span><Fuel size={16} />{car.fuel_type} · {car.year}</span><span><Gauge size={16} />{formatNumber(car.mileage)} km</span></div>
    <div className="car-card-footer">
      <Link to={`/automobili/${car.id}`} className="text-link">Scheda auto <ArrowUpRight size={16} /></Link>
      {actions}
    </div>
  </article>
}
