const dateFormat = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' })
const moneyFormat = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const numberFormat = new Intl.NumberFormat('it-IT')

export function dateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return Number.isNaN(date.valueOf()) ? '—' : dateFormat.format(date)
}

export function formatMoney(value) {
  return value == null ? '—' : moneyFormat.format(value)
}

export function formatNumber(value) {
  return value == null ? '—' : numberFormat.format(value)
}

export function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}
