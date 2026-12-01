import { dateKey } from './dates.js'

const dayMs = 86400000

export function daysUntil(dueDate, today = dateKey()) {
  return (Date.parse(dueDate) - Date.parse(today)) / dayMs
}

export const expirationBands = [
  { id: 'scadute', label: 'Scadute', tone: 'red' },
  { id: '7-giorni', label: 'Entro 7 giorni', tone: 'orange' },
  { id: '30-giorni', label: 'Da 8 a 30 giorni', tone: 'blue' },
  { id: 'in-regola', label: 'In regola', tone: 'green' },
]

export function expirationBand(dueDate, today) {
  const days = daysUntil(dueDate, today)
  if (days < 0) return expirationBands[0]
  if (days <= 7) return expirationBands[1]
  if (days <= 30) return expirationBands[2]
  return expirationBands[3]
}

export function expirationStatus(dueDate, today) {
  const days = daysUntil(dueDate, today)
  if (days < 0) return { label: 'Scaduta', tone: 'red' }
  if (days <= 30) return { label: days === 0 ? 'In scadenza oggi' : 'In scadenza', tone: 'orange' }
  return { label: 'In regola', tone: 'green' }
}
