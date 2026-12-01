import { useEffect, useState } from 'react'
import { dateKey } from '../utils/dates'

export function useToday() {
  const [today, setToday] = useState(() => dateKey())

  useEffect(() => {
    const refresh = () => setToday(dateKey())
    const interval = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
