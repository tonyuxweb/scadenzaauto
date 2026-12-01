import { useEffect, useState } from 'react'
import { errorMessage } from '../utils/errors'

export function useResource(load) {
  const [state, setState] = useState({ data: null, error: '', pending: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState({ data: null, error: '', pending: true })
    Promise.resolve().then(() => load(controller.signal)).then(
      (data) => { if (!controller.signal.aborted) setState({ data, error: '', pending: false }) },
      (error) => {
        if (!controller.signal.aborted) {
          setState({ data: null, error: errorMessage(error, 'Non è stato possibile caricare i dati.'), pending: false })
        }
      },
    )
    return () => controller.abort()
  }, [load, version])

  return { ...state, refresh: () => setVersion((current) => current + 1) }
}
