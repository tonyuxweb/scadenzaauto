import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateKey, isDateKey } from '../../src/utils/dates.js'
import { documentFilename, documentFormat, documentPath, maxDocumentSize } from '../../src/utils/documents.js'
import { daysUntil, expirationBand, expirationStatus } from '../../src/utils/expirations.js'
import { expenseTotals, groupExpenses } from '../../src/utils/expenses.js'
import { isPublicSupabaseKey } from '../../src/utils/supabaseConfig.js'
import { carFields, normalizePlate, recordFields, validateFields } from '../../src/utils/validation.js'

test('normalizza la targa e valida anno, chilometri e campi obbligatori', () => {
  const fields = carFields(new Date(2026, 11, 1))
  const valid = { brand: ' Fiat ', model: 'Panda', plate: ' aa-123 bb ', year: '2020', fuel_type: 'Benzina', mileage: '0' }
  assert.equal(normalizePlate(valid.plate), 'AA123BB')
  assert.throws(() => validateFields(fields, { ...valid, plate: 'ß123BB' }), /Targa/)
  assert.deepEqual(validateFields(fields, valid), {
    brand: 'Fiat', model: 'Panda', plate: 'AA123BB', year: 2020, fuel_type: 'Benzina', mileage: 0, color: null, notes: null,
  })
  for (const [key, value] of Object.entries({ brand: ' ', plate: '123#BB', year: '2028', mileage: '3.5', fuel_type: 'Invalida' })) {
    assert.throws(() => validateFields(fields, { ...valid, [key]: value }), /Controlla il campo/)
  }
})

test('accetta date di calendario valide e importi al centesimo', () => {
  const fields = recordFields('expenses', [{ id: 'a', brand: 'Fiat', model: 'Panda', plate: 'AA123BB' }])
  const valid = { car_id: 'a', category: 'Carburante', description: 'Pieno', expense_date: '2028-02-29', amount: '25.10' }
  assert.equal(validateFields(fields, valid).amount, 25.1)
  for (const amount of ['0', '-25.10', '25.123', 'NaN', '1e2', '10000000000']) {
    assert.throws(() => validateFields(fields, { ...valid, amount }), /Importo/)
  }
  assert.throws(() => validateFields(fields, { ...valid, car_id: 'b' }), /Automobile/)
  assert.equal(isDateKey('2027-02-29'), false)
  assert.equal(isDateKey('2028-02-29'), true)
  assert.equal(dateKey(new Date(2026, 11, 1)), '2026-12-01')
})

test('classifica le scadenze con fasce esclusive e attraversa i cambi d’ora', () => {
  const today = '2026-03-28'
  const expected = [
    ['2026-03-27', -1, 'scadute'], ['2026-03-28', 0, '7-giorni'],
    ['2026-04-04', 7, '7-giorni'], ['2026-04-05', 8, '30-giorni'],
    ['2026-04-27', 30, '30-giorni'], ['2026-04-28', 31, 'in-regola'],
  ]
  for (const [date, days, band] of expected) {
    assert.equal(daysUntil(date, today), days)
    assert.equal(expirationBand(date, today).id, band)
  }
  assert.equal(expirationStatus(today, today).label, 'In scadenza oggi')
})

test('somma entrate di spesa e produce aggregazioni esatte al centesimo', () => {
  const items = [
    { category: 'Carburante', expense_date: '2026-12-01', amount: '0.10' },
    { category: 'Carburante', expense_date: '2026-12-02', amount: '0.20' },
    { category: 'Bollo', expense_date: '2026-04-02', amount: '28.00' },
    { category: 'Bollo', expense_date: '2025-12-01', amount: 18 },
  ]
  assert.deepEqual(expenseTotals(items, '2026-12-05'), { all: 46.3, month: 0.3, year: 28.3 })
  assert.deepEqual(groupExpenses(items, (item) => item.category), [
    { key: 'Carburante', total: 0.3 }, { key: 'Bollo', total: 46 },
  ])
})

test('riconosce il formato del file e rifiuta estensioni, MIME, firme o dimensioni incompatibili', async () => {
  const file = (data, name, type) => new File([data], name, { type })
  assert.equal((await documentFormat(file('%PDF-1.7', 'manuale.PDF', 'application/pdf'))).mime, 'application/pdf')
  assert.equal((await documentFormat(file(new Uint8Array([255, 216, 255]), 'foto.jpeg', 'image/jpeg'))).suffix, 'jpg')
  await assert.rejects(documentFormat(file('testo', 'errato.pdf', 'application/pdf')), /contenuto/)
  await assert.rejects(documentFormat(file('%PDF-1.7', 'errato.php', 'application/pdf')), /formato|Usa un file/)
  await assert.rejects(documentFormat(file('%PDF-1.7', 'errato.pdf', 'image/png')), /Usa un file/)
  await assert.rejects(documentFormat({ size: maxDocumentSize + 1 }), /limite/)
  assert.equal(documentPath('u', 'a', 'd', 'pdf'), 'u/a/d.pdf')
  assert.equal(documentFilename({ title: 'libretto / 2026', file_path: 'u/a/d.pdf' }), 'libretto _ 2026.pdf')
})

test('accetta solo chiavi pubbliche Supabase nel frontend', () => {
  const encoded = (role) => `header.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.signature`
  assert.equal(isPublicSupabaseKey('sb_publishable_unit_test'), true)
  assert.equal(isPublicSupabaseKey(encoded('anon')), true)
  assert.equal(isPublicSupabaseKey(encoded('service_role')), false)
  assert.equal(isPublicSupabaseKey('sb_secret_unit_test'), false)
  assert.equal(isPublicSupabaseKey(undefined), false)
})
