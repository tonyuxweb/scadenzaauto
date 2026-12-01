import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { isPublicSupabaseKey } from './src/utils/supabaseConfig.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const key = env.VITE_SUPABASE_ANON_KEY?.trim()
  if (key && !isPublicSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_ANON_KEY deve contenere una chiave pubblica anon o publishable.')
  }

  return {
    base: '/ScadenzaAuto/',
    plugins: [react()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: { groups: [{ name: 'supabase', test: /[\\/]node_modules[\\/]@supabase[\\/]/ }] },
        },
      },
    },
  }
})
