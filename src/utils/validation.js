import { dateKey, isDateKey } from './dates.js'
import { displayError } from './errors.js'

export function normalizePlate(value) {
  return String(value ?? '').trim().replace(/[\s-]+/g, '').replace(/[a-z]/g, (letter) => letter.toUpperCase())
}

export function validateFields(fields, values) {
  return Object.fromEntries(fields.map((field) => {
    const input = String(values[field.name] ?? '').trim()
    const value = field.normalize ? field.normalize(input) : input
    const invalid = () => { throw displayError(`Controlla il campo «${field.label}».`) }

    if (!value) {
      if (field.required) invalid()
      return [field.name, null]
    }
    if (field.maxLength && value.length > field.maxLength) invalid()
    if (field.pattern && !new RegExp(`^(?:${field.pattern})$`).test(value)) invalid()
    if (field.options && !field.options.some((option) => (option.value ?? option) === value)) invalid()
    if (field.type === 'date' && !isDateKey(value)) invalid()
    if (field.type === 'number') {
      const number = Number(value)
      const validFormat = field.step === '0.01' ? /^\d+(\.\d{1,2})?$/ : /^\d+$/
      if (!validFormat.test(value) || !Number.isFinite(number) || number < field.min || number > field.max) invalid()
      return [field.name, number]
    }
    return [field.name, value]
  }))
}

export const fuelTypes = ['Benzina', 'Diesel', 'GPL', 'Metano', 'Ibrida', 'Elettrica', 'Altro']
export const expirationTypes = ['Assicurazione', 'Revisione', 'Bollo', 'Patente', 'Altro']
export const maintenanceCategories = ['Tagliando', 'Cambio olio', 'Filtri', 'Pneumatici', 'Freni', 'Batteria', 'Riparazioni', 'Altro']
export const expenseCategories = ['Carburante', 'Assicurazione', 'Bollo', 'Manutenzione', 'Riparazioni', 'Parcheggio', 'Pedaggi', 'Altro']

export function carFields(today = new Date()) {
  return [
    { name: 'brand', label: 'Marca', required: true, maxLength: 80 },
    { name: 'model', label: 'Modello', required: true, maxLength: 80 },
    { name: 'plate', label: 'Targa', required: true, normalize: normalizePlate, pattern: '[A-Z0-9]{5,10}', maxLength: 20, placeholder: 'AA 123 BB' },
    { name: 'year', label: 'Anno di immatricolazione', type: 'number', min: 1886, max: today.getFullYear() + 1, required: true },
    { name: 'fuel_type', label: 'Alimentazione', options: fuelTypes, required: true },
    { name: 'mileage', label: 'Chilometraggio (km)', type: 'number', min: 0, max: 9999999, required: true, initial: 0 },
    { name: 'color', label: 'Colore', maxLength: 80, wide: true },
    { name: 'notes', label: 'Note', type: 'textarea', maxLength: 3000, wide: true },
  ]
}

export function recordFields(kind, cars) {
  const car = { name: 'car_id', label: 'Automobile', required: true, options: cars.map(({ id, brand, model, plate }) => ({ value: id, label: `${brand} ${model} · ${plate}` })) }
  const title = { name: 'title', label: 'Titolo', required: true, maxLength: 120 }
  const amount = { name: 'amount', label: 'Importo (€)', type: 'number', min: 0, max: 9999999999.99, step: '0.01' }
  const notes = { name: 'notes', label: 'Note', type: 'textarea', wide: true, maxLength: 3000 }
  const category = { name: 'category', label: 'Categoria', required: true }
  const date = { label: 'Data', type: 'date', required: true, initial: dateKey() }
  if (kind === 'expirations') return [
    car, { name: 'type', label: 'Tipologia', required: true, options: expirationTypes },
    { ...title, wide: true }, { ...date, name: 'due_date', label: 'Data di scadenza' },
    amount, { name: 'company', label: 'Compagnia o fornitore', maxLength: 120, wide: true }, notes,
  ]
  if (kind === 'maintenance') return [
    car, { ...category, options: maintenanceCategories }, { ...title, label: 'Titolo intervento', wide: true },
    { ...date, name: 'service_date' }, { name: 'mileage', label: 'Chilometraggio (km)', type: 'number', min: 0, max: 9999999 },
    { ...amount, label: 'Costo (€)', required: true }, { name: 'workshop', label: 'Officina', maxLength: 120 }, notes,
  ]
  return [
    car, { ...category, options: expenseCategories }, { ...date, name: 'expense_date' },
    { ...amount, min: 0.01, required: true }, { name: 'description', label: 'Descrizione', required: true, maxLength: 300, wide: true },
  ]
}
