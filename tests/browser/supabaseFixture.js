import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const user = { id: 'a0000000-0000-4000-8000-000000000000', email: 'test@example.test', user_metadata: {}, aud: 'authenticated', role: 'authenticated' }
const car = {
  id: 'c0000000-0000-4000-8000-000000000000', brand: 'Fiat', model: '500',
  plate: 'AA123BB', year: 2021, fuel_type: 'Benzina', mileage: 32000, created_at: '2025-09-10T10:30:00Z',
}
const tokenPayload = Buffer.from(JSON.stringify({ sub: user.id, role: 'authenticated', exp: 4102444800 })).toString('base64url')
const accessToken = `eyJhbGciOiJIUzI1NiJ9.${tokenPayload}.fixture`
const session = { user, access_token: accessToken, refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600 }
const pdf = '%PDF-1.7\n%%EOF'

export function recoveryHash(type = 'recovery') {
  return new URLSearchParams({ type, access_token: accessToken, refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600 }).toString()
}

export async function mockSupabase(page, { seedCar = false, readDelayMs = 0 } = {}) {
  const records = { cars: seedCar ? [{ ...car }] : [], expirations: [], maintenance: [], expenses: [], documents: [] }
  const files = new Set()
  const authRequests = []
  const unexpected = []

  await page.context().route('**/__test_supabase__/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace('/__test_supabase__/', '')
    const method = request.method()
    const json = (value, status = 200) => route.fulfill({ json: value, status })
    const body = () => request.postDataJSON()

    if (path.startsWith('auth/v1/')) {
      if (method === 'POST' || method === 'PUT') authRequests.push({ path, redirect: url.searchParams.get('redirect_to'), body: body() })
      if (path === 'auth/v1/token') {
        return body().password === 'Password2026!'
          ? json(session)
          : json({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400)
      }
      if (path === 'auth/v1/signup' || path === 'auth/v1/user') return json(user)
      if (path === 'auth/v1/recover' || path === 'auth/v1/logout') return json({})
    }

    if (path.startsWith('rest/v1/')) {
      const table = path.split('/').at(-1)
      const items = records[table]
      if (items) {
        const matching = (item) => ['id', 'car_id'].every((key) => !url.searchParams.has(key) || url.searchParams.get(key) === `eq.${item[key]}`)
        const single = request.headers().accept?.includes('vnd.pgrst.object')
        if (method === 'GET') {
          if (readDelayMs) await delay(readDelayMs)
          const rows = items.filter(matching)
          return json(single ? rows[0] ?? null : rows)
        }
        if (method === 'POST') {
          const item = { id: randomUUID(), created_at: new Date().toISOString(), ...body() }
          items.push(item)
          return json(single ? item : [item], 201)
        }
        if (method === 'PATCH') {
          const rows = items.filter(matching).map((item) => Object.assign(item, body()))
          return json(single ? rows[0] : rows)
        }
        if (method === 'DELETE') {
          const ids = new Set(items.filter(matching).map(({ id }) => id))
          records[table] = items.filter(({ id }) => !ids.has(id))
          if (table === 'cars') {
            for (const related of ['expirations', 'maintenance', 'expenses', 'documents']) {
              records[related] = records[related].filter((item) => !ids.has(item.car_id))
            }
          }
          return route.fulfill({ status: 204 })
        }
      }
    }

    const storage = 'storage/v1/object/'
    if (path.startsWith(storage)) {
      const operation = path.slice(storage.length)
      if (method === 'POST' && operation.startsWith('documents/')) {
        const key = decodeURIComponent(operation.slice('documents/'.length))
        files.add(key)
        return json({ Key: `documents/${key}` })
      }
      if (method === 'POST' && operation.startsWith('sign/documents/')) {
        const key = decodeURIComponent(operation.slice('sign/documents/'.length))
        return files.has(key)
          ? json({ signedURL: `/object/sign/documents/${key}?token=fixture` })
          : json({ message: 'File mancante' }, 404)
      }
      if (method === 'GET' && operation.startsWith('sign/documents/')) {
        const headers = url.searchParams.has('download') ? { 'content-disposition': 'attachment; filename="Libretto.pdf"' } : {}
        return route.fulfill({ status: 200, body: pdf, contentType: url.searchParams.has('download') ? 'application/pdf' : 'text/plain', headers })
      }
      if (method === 'DELETE' && operation === 'documents') {
        for (const key of body().prefixes) files.delete(key)
        return json([])
      }
    }

    unexpected.push(`${method} ${path}`)
    return json({ message: 'Richiesta non prevista dal test' }, 404)
  })

  return { car, records, files, authRequests, unexpected, pdf }
}
