import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const car = '11111111-1111-4111-8111-111111111111'
const otherCar = '22222222-2222-4222-8222-222222222222'
const documentId = '33333333-3333-4333-8333-333333333333'
const path = `${alice}/${car}/${documentId}.pdf`

async function asUser(user, action) {
  return db.transaction(async (tx) => {
    await tx.exec(user ? 'set local role authenticated' : 'set local role anon')
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ''])
    return action(tx)
  })
}

before(async () => {
  // Contratti SQL minimi di Auth e Storage. I test HTTP usano un progetto Supabase vero.
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text references storage.buckets, name text,
      primary key (bucket_id, name));
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated, anon;
    grant select, insert, delete on storage.objects to authenticated, anon;
  `)
  for (const name of ['001_initial_schema', '002_rls_policies', '003_storage_policies']) {
    await db.exec(await readFile(new URL(`../../supabase/migrations/${name}.sql`, import.meta.url), 'utf8'))
  }
  await db.query('insert into auth.users values ($1, $3), ($2, $3)', [alice, bob, { full_name: 'Profilo' }])
})

after(() => db.close())

test('RLS e vincoli isolano profili e auto', async () => {
  for (const table of ['profiles', 'cars', 'expirations', 'maintenance', 'expenses', 'documents']) {
    await assert.rejects(asUser(null, (tx) => tx.query(`select * from ${table}`)), { code: '42501' })
  }
  for (const [user, id] of [[alice, car], [bob, otherCar]]) {
    await asUser(user, async (tx) => {
      assert.equal((await tx.query('select id from profiles')).rows[0].id, user)
      assert.equal((await tx.query('update profiles set full_name = $1 returning id', ['Nome'])).rows[0].id, user)
      await tx.query("insert into cars (id, brand, model, plate, year, fuel_type) values ($1, 'Fiat', 'Panda', 'AA123BB', 2020, 'Benzina')", [id])
    })
  }
  await asUser(bob, async (tx) => {
    assert.deepEqual((await tx.query('select id from cars')).rows, [{ id: otherCar }])
    assert.equal((await tx.query('delete from cars where id = $1 returning id', [car])).rows.length, 0)
  })
  await assert.rejects(asUser(bob, (tx) => tx.query("update cars set plate = '???'")), { code: '23514' })
})

test('RLS verifica proprietà e coerenza delle relazioni in lettura e scrittura', async () => {
  const records = {
    expirations: "(car_id, type, title, due_date) values ($1, 'Bollo', 'Bollo', '2026-12-10')",
    maintenance: "(car_id, category, title, service_date, amount) values ($1, 'Tagliando', 'Tagliando', '2026-12-01', 100)",
    expenses: "(car_id, category, description, expense_date, amount) values ($1, 'Carburante', 'Rifornimento', '2026-12-01', 50)",
    documents: "(car_id, id, title, file_type, file_path) values ($1, $2, 'PDF', 'application/pdf', $3)",
  }
  for (const [table, clause] of Object.entries(records)) {
    const parameters = table === 'documents' ? [car, documentId, path] : [car]
    await assert.rejects(asUser(bob, (tx) => tx.query(`insert into ${table} ${clause}`, parameters)), { code: '42501' })
    await asUser(alice, (tx) => tx.query(`insert into ${table} ${clause}`, parameters))
    await asUser(bob, async (tx) => {
      assert.equal((await tx.query(`select id from ${table}`)).rows.length, 0)
      assert.equal((await tx.query(`delete from ${table} returning id`)).rows.length, 0)
    })
    if (table !== 'documents') {
      await assert.rejects(asUser(alice, (tx) => tx.query(`update ${table} set car_id = $1`, [otherCar])), { code: '42501' })
      await assert.rejects(asUser(alice, (tx) => tx.query(`update ${table} set amount = 'NaN'`)), { code: '23514' })
    }
  }
})

test('Storage privato, caricamento vincolato e cancellazione a cascata', async () => {
  const upload = (tx, name) => tx.query("insert into storage.objects values ('documents', $1)", [name])
  const { rows: [bucket] } = await db.query("select public, file_size_limit from storage.buckets where id = 'documents'")
  assert.equal(bucket.public, false)
  assert.equal(Number(bucket.file_size_limit), 10485760)
  await assert.rejects(asUser(bob, (tx) => upload(tx, path)), { code: '42501' })
  await assert.rejects(asUser(alice, (tx) => upload(tx, `${path}.extra`)), { code: '42501' })
  await asUser(alice, (tx) => upload(tx, path))
  await asUser(alice, async (tx) => assert.equal((await tx.query('select name from storage.objects')).rows[0].name, path))
  await asUser(bob, async (tx) => {
    assert.equal((await tx.query('select name from storage.objects')).rows.length, 0)
    assert.equal((await tx.query('delete from storage.objects returning name')).rows.length, 0)
  })
  await assert.rejects(asUser(alice, (tx) => tx.query('delete from documents')), { code: '23514' })
  await assert.rejects(asUser(alice, (tx) => tx.query('delete from cars where id = $1', [car])), { code: '23514' })
  await asUser(alice, async (tx) => {
    await tx.query('delete from storage.objects')
    await tx.query('delete from cars where id = $1', [car])
    for (const table of ['expirations', 'maintenance', 'expenses', 'documents']) {
      assert.equal((await tx.query(`select id from ${table}`)).rows.length, 0)
    }
  })
})
