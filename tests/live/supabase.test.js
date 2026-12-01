import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { createClient } from '@supabase/supabase-js'
import { documentPath } from '../../src/utils/documents.js'
import { isPublicSupabaseKey } from '../../src/utils/supabaseConfig.js'

const {
  VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key,
  TEST_USER_A_EMAIL: firstEmail, TEST_USER_A_PASSWORD: firstPassword,
  TEST_USER_B_EMAIL: secondEmail, TEST_USER_B_PASSWORD: secondPassword,
} = process.env
const configured = [url, key, firstEmail, firstPassword, secondEmail, secondPassword].every(Boolean)

async function result(request) {
  const { data, error } = await request
  assert.ifError(error)
  return data
}

test('Supabase reale: auth, CRUD, isolamento, download e cancellazione Storage', {
  skip: configured ? false : 'Configura Supabase e due account di test già verificati.',
  timeout: 45000,
}, async (t) => {
  assert.ok(isPublicSupabaseKey(key))
  const client = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const first = client()
  const second = client()
  const { user } = await result(first.auth.signInWithPassword({ email: firstEmail, password: firstPassword }))
  const carId = randomUUID()
  const documentId = randomUUID()
  const path = documentPath(user.id, carId, documentId, 'png')
  const storage = first.storage.from('documents')
  t.after(async () => {
    // Il test può fermarsi prima della creazione del file o dell'auto.
    try {
      const docs = await result(first.from('documents').select('id').eq('id', documentId))
      if (docs.length) await result(storage.remove([path]))
      await result(first.from('cars').delete().eq('id', carId))
    } finally {
      await first.auth.signOut({ scope: 'local' })
      await second.auth.signOut({ scope: 'local' })
    }
  })
  const other = await result(second.auth.signInWithPassword({ email: secondEmail, password: secondPassword }))
  assert.notEqual(user.id, other.user.id)

  await result(first.from('cars').insert({
    id: carId, brand: 'Test', model: 'ScadenzaAuto', plate: randomBytes(5).toString('hex').toUpperCase(),
    year: 2024, fuel_type: 'Benzina',
  }))
  assert.equal((await result(first.from('cars').update({ mileage: 120 }).eq('id', carId).select('mileage').single())).mileage, 120)
  assert.deepEqual(await result(second.from('cars').select('id').eq('id', carId)), [])
  assert.deepEqual(await result(second.from('cars').delete().eq('id', carId).select('id')), [])

  const samples = {
    expirations: { type: 'Bollo', title: 'Bollo', due_date: '2026-12-02', amount: 10 },
    maintenance: { category: 'Tagliando', title: 'Tagliando', service_date: '2026-12-01', amount: 10 },
    expenses: { category: 'Carburante', description: 'Rifornimento', expense_date: '2026-12-01', amount: 10 },
  }
  for (const [table, fields] of Object.entries(samples)) {
    const recordId = randomUUID()
    const payload = { ...fields, car_id: carId, id: recordId }
    assert.ok((await second.from(table).insert(payload)).error)
    await result(first.from(table).insert(payload))
    assert.deepEqual(await result(second.from(table).select('id').eq('id', recordId)), [])
    assert.equal(Number((await result(first.from(table).update({ amount: 22.50 }).eq('id', recordId).select('amount').single())).amount), 22.50)
    assert.deepEqual(await result(first.from(table).delete().eq('id', recordId).select('id')), [{ id: recordId }])
  }

  await result(first.from('documents').insert({
    id: documentId, car_id: carId, title: 'Immagine di test', file_path: path, file_type: 'image/png',
  }))
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQ7kAAAAASUVORK5CYII=', 'base64')
  const otherStorage = second.storage.from('documents')
  assert.ok((await otherStorage.upload(path, png, { contentType: 'image/png' })).error)
  await result(storage.upload(path, png, { contentType: 'image/png' }))
  assert.ok((await otherStorage.createSignedUrl(path, 60)).error)
  await otherStorage.remove([path])
  assert.deepEqual(await result(second.from('documents').select('id').eq('id', documentId)), [])
  const { signedUrl } = await result(storage.createSignedUrl(path, 60))
  const download = await fetch(signedUrl)
  assert.ok(download.ok)
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), png)
  assert.ok((await first.from('cars').delete().eq('id', carId)).error)

  await result(storage.remove([path]))
  await result(first.from('cars').delete().eq('id', carId))
  assert.deepEqual(await result(first.from('documents').select('id').eq('id', documentId)), [])
  assert.ok((await storage.createSignedUrl(path, 60)).error)
})
