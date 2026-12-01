export function isPublicSupabaseKey(value) {
  if (value?.startsWith('sb_publishable_') && value.length > 'sb_publishable_'.length) return true
  try {
    const payload = value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).role === 'anon'
  } catch {
    return false
  }
}
