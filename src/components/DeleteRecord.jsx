import { useState } from 'react'
import { errorMessage } from '../utils/errors'
import ConfirmDialog from './ConfirmDialog'

export default function DeleteRecord({ title, description, onDelete, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    setBusy(true)
    setError('')
    try {
      await onDelete()
    } catch (requestError) {
      setError(errorMessage(requestError, 'Non è stato possibile eliminare l’elemento. Riprova.'))
    } finally {
      setBusy(false)
    }
  }
  return <ConfirmDialog title={title} description={description} onClose={onClose} action={remove} busy={busy} error={error} />
}
