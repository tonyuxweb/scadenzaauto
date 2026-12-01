import { supabase } from './supabase'

const batchSize = 250

export async function listRecords(table, sortColumn, { ascending = false, carId, signal } = {}) {
  const rows = []
  for (let start = 0; ; start += batchSize) {
    let request = supabase.from(table).select('*')
      .order(sortColumn, { ascending }).order('id', { ascending: true })
      .range(start, start + batchSize - 1)
    if (carId) request = request.eq('car_id', carId)
    if (signal) request = request.abortSignal(signal)
    const { data, error } = await request
    if (error) throw error
    rows.push(...data)
    if (data.length < batchSize) return rows
  }
}

export function recordService(table, sortColumn, ascending = false) {
  return {
    list: (parameters) => listRecords(table, sortColumn, { ascending, ...parameters }),
    async get(id, signal) {
      let request = supabase.from(table).select('*').eq('id', id)
      if (signal) request = request.abortSignal(signal)
      const { data, error } = await request.maybeSingle()
      if (error) throw error
      return data
    },
    async save(fields, id) {
      const request = id
        ? supabase.from(table).update(fields).eq('id', id)
        : supabase.from(table).insert(fields)
      const { data, error } = await request.select().single()
      if (error) throw error
      return data
    },
    async remove(record) {
      const id = typeof record === 'string' ? record : record.id
      const { error } = await supabase.from(table).delete().eq('id', id)
      if (error) throw error
    },
  }
}
