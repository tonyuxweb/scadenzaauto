import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { mockSupabase, recoveryHash } from './supabaseFixture.js'

const base = '/ScadenzaAuto/'
const email = 'test@example.test'
const password = 'Password2026!'

async function login(page) {
  await page.goto(base)
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Accedi', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
}

async function goTo(page, route) {
  await page.goto(`${base}#${route}`)
}

test('protegge le pagine, gestisce un errore di login, conserva la sessione ed esegue il logout', async ({ page }) => {
  const api = await mockSupabase(page)
  await goTo(page, '/documenti')
  await expect(page).toHaveURL(/#\/login$/)
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill('errata')
  await page.getByRole('button', { name: 'Accedi', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Email o password non corretta.')

  await login(page)
  await page.getByRole('link', { name: 'Scadenze', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Scadenze', level: 1 })).toBeVisible()
  await expect(page).toHaveURL(/ScadenzaAuto\/#\/scadenze$/)
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await expect(page).toHaveURL(/#\/login$/)
  expect(api.unexpected).toEqual([])
})

test('invia registrazione e recupero, gestisce i link di verifica e ripristino', async ({ page }) => {
  const api = await mockSupabase(page, { readDelayMs: 600 })
  await goTo(page, '/registrazione')
  await page.getByLabel('Nome completo').fill('Utente di test')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password (almeno 8 caratteri)').fill(password)
  await page.getByRole('button', { name: 'Registrati' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'verificare il tuo indirizzo email' })).toBeVisible()
  expect(api.authRequests.at(-1).redirect).toMatch(/\/ScadenzaAuto\/$/)
  expect(api.authRequests.at(-1).body.data.full_name).toBe('Utente di test')

  await page.goto(`${base}?callback=signup#${recoveryHash('signup')}`)
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Esci', exact: true }).click()
  await page.getByRole('link', { name: 'Password dimenticata?' }).click()
  await expect(page.getByRole('heading', { name: 'Recupera password' })).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByRole('button', { name: 'Invia link' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'riceverai un’email' })).toBeVisible()
  expect(api.authRequests.at(-1).redirect).toMatch(/\/ScadenzaAuto\/$/)

  await page.goto(`${base}?callback=recovery#${recoveryHash()}`)
  await expect(page).toHaveURL(/#\/reset-password$/)
  await page.reload()
  await page.getByLabel('Password (almeno 8 caratteri)').fill('PasswordNuova!')
  await page.getByLabel('Conferma la password').fill('PasswordDiversa!')
  await page.getByRole('button', { name: 'Salva password' }).click()
  await expect(page.getByRole('alert')).toHaveText('Le password non coincidono.')
  await page.getByLabel('Conferma la password').fill('PasswordNuova!')
  await page.getByRole('button', { name: 'Salva password' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Password aggiornata.' })).toBeVisible()
  expect(api.authRequests.at(-1).body.password).toBe('PasswordNuova!')
  expect(api.unexpected).toEqual([])
})

test('crea un’auto, normalizza la targa, aggiorna la scheda e conferma l’eliminazione', async ({ page }) => {
  const api = await mockSupabase(page, { readDelayMs: 600 })
  await login(page)
  await page.getByRole('link', { name: 'Aggiungi automobile' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Marca').fill('Fiat')
  await dialog.getByLabel('Modello').fill('Panda')
  await dialog.getByLabel('Targa').fill(' aa-123 bb ')
  await dialog.getByLabel('Anno di immatricolazione').fill('2021')
  await dialog.getByLabel('Alimentazione').selectOption('Benzina')
  await dialog.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Automobile aggiunta.' })).toBeVisible()
  await expect(page.getByText('AA123BB', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Scheda auto' }).click()
  await page.getByRole('button', { name: 'Modifica Fiat Panda' }).click()
  await dialog.getByLabel('Colore').fill('Blu')
  await dialog.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(page.getByText('Blu', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Elimina Fiat Panda' }).click()
  await dialog.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Automobile eliminata.' })).toBeVisible()
  expect(api.records.cars).toHaveLength(0)
  expect(api.unexpected).toEqual([])
})

const crudCases = [
  { route: 'scadenze', table: 'expirations', add: 'Aggiungi scadenza', nameLabel: 'Titolo', categoryLabel: 'Tipologia', category: 'Bollo', name: 'Bollo annuale' },
  { route: 'manutenzione', table: 'maintenance', add: 'Registra intervento', nameLabel: 'Titolo intervento', categoryLabel: 'Categoria', category: 'Tagliando', name: 'Tagliando annuale', amountLabel: 'Costo (€)' },
  { route: 'spese', table: 'expenses', add: 'Aggiungi spesa', nameLabel: 'Descrizione', categoryLabel: 'Categoria', category: 'Carburante', name: 'Rifornimento', amountLabel: 'Importo (€)' },
]

for (const item of crudCases) {
  test(`crea, filtra, modifica ed elimina in ${item.route}`, async ({ page }) => {
    const api = await mockSupabase(page, { seedCar: true })
    await login(page)
    await goTo(page, `/${item.route}?auto=${api.car.id}`)
    await page.getByRole('button', { name: item.add, exact: true }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByLabel('Automobile')).toHaveValue(api.car.id)
    await dialog.getByLabel(item.categoryLabel).selectOption(item.category)
    await dialog.getByLabel(item.nameLabel).fill(item.name)
    if (item.amountLabel) await dialog.getByLabel(item.amountLabel).fill('28.50')
    await dialog.getByRole('button', { name: 'Salva', exact: true }).click()
    const table = page.getByRole('table')
    await expect(table.getByText(item.name, { exact: true })).toBeVisible()
    if (item.table === 'expenses') {
      await expect(page.getByRole('heading', { name: 'Spese mensili' })).toBeVisible()
      await expect(page.locator('.recharts-wrapper')).toHaveCount(3)
    }
    await page.getByLabel('Cerca', { exact: true }).fill('ricerca senza risultati')
    await expect(page.getByRole('heading', { name: 'Nessun risultato' })).toBeVisible()
    await page.getByLabel('Cerca', { exact: true }).clear()
    await page.getByRole('button', { name: `Modifica ${item.name}` }).click()
    const updated = `${item.name} aggiornato`
    await dialog.getByLabel(item.nameLabel).fill(updated)
    await dialog.getByRole('button', { name: 'Salva', exact: true }).click()
    await expect(table.getByText(updated, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: `Elimina ${updated}` }).click()
    await dialog.getByRole('button', { name: 'Elimina', exact: true }).click()
    await expect(table).toHaveCount(0)
    expect(api.records[item.table]).toHaveLength(0)
    expect(api.unexpected).toEqual([])
  })
}

test('carica, apre e scarica un PDF, poi rimuove il file eliminando l’auto', async ({ page }) => {
  const api = await mockSupabase(page, { seedCar: true })
  await login(page)
  await goTo(page, `/documenti?auto=${api.car.id}`)
  const dialog = page.getByRole('dialog')
  async function upload(title) {
    await page.getByRole('button', { name: 'Carica documento', exact: true }).first().click()
    await dialog.getByLabel('Nome documento').fill(title)
    await dialog.getByLabel('File').setInputFiles({
      name: 'Libretto.pdf', mimeType: 'application/pdf', buffer: Buffer.from(api.pdf),
    })
    await dialog.getByRole('button', { name: 'Salva', exact: true }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Documento caricato.' })).toBeVisible()
  }
  await upload('Libretto')
  expect(api.files.size).toBe(1)
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Apri Libretto' }).click()
  const popup = await popupPromise
  await expect(popup).toHaveURL(/storage\/v1\/object\/sign\/documents\/.+token=fixture/)
  await popup.close()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Scarica Libretto' }).click()
  const download = await downloadPromise
  expect(download.url()).toContain('download=Libretto.pdf')
  expect(download.suggestedFilename()).toBe('Libretto.pdf')
  expect(await readFile(await download.path(), 'utf8')).toBe(api.pdf)

  await page.getByRole('button', { name: 'Elimina Libretto', exact: true }).click()
  await dialog.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Documento eliminato.' })).toBeVisible()
  expect(api.files.size).toBe(0)
  expect(api.records.documents).toHaveLength(0)
  await upload('Copertura assicurativa')

  await goTo(page, `/automobili/${api.car.id}`)
  await page.getByRole('button', { name: 'Elimina Fiat 500' }).click()
  await dialog.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Automobile eliminata.' })).toBeVisible()
  expect(api.files.size).toBe(0)
  expect(api.records.documents).toHaveLength(0)
  expect(api.unexpected).toEqual([])
})

test('funziona su uno schermo di 320 px, con menu da tastiera e tabella adattiva', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  const api = await mockSupabase(page, { seedCar: true })
  api.records.expirations.push({ id: 'due', car_id: api.car.id, title: 'Assicurazione auto', type: 'Assicurazione', due_date: '2025-01-01' })
  await login(page)
  await page.getByRole('button', { name: 'Apri menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu principale' })
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await page.getByRole('button', { name: 'Apri menu' }).click()
  await menu.getByRole('link', { name: 'Scadenze', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Scadenze', level: 1 })).toBeVisible()
  await expect(page.getByRole('table').getByText('Assicurazione auto', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.reload()
  await expect(page.getByRole('table').getByText('Scaduta', { exact: true })).toBeVisible()
  expect(api.unexpected).toEqual([])
})
