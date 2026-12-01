import { createClient } from '@supabase/supabase-js'
import { isPublicSupabaseKey } from '../utils/supabaseConfig'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

const callbackParams = new URLSearchParams(window.location.hash.slice(1))
export const recoveryCallback = callbackParams.has('access_token') && callbackParams.get('type') === 'recovery'
export const authCallbackError = callbackParams.has('error') || callbackParams.has('error_code')

function configureClient() {
  if (!isPublicSupabaseKey(key)) return null
  try {
    return createClient(url, key, {
      auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  } catch {
    return null
  }
}

export const supabase = configureClient()
export const configMessage = 'Configura VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY per collegare ScadenzaAuto a Supabase.'

export function appUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href
}
