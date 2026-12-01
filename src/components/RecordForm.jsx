import { useState } from 'react'
import { errorMessage } from '../utils/errors'
import { validateFields } from '../utils/validation'
import Modal from './Modal'

function Field({ field, value }) {
  const defaultValue = value ?? field.initial ?? ''
  const shared = { name: field.name, required: field.required, defaultValue, maxLength: field.maxLength }
  return <label className={field.wide ? 'wide' : undefined}>{field.label}
    {field.options ? <select {...shared}>
      <option value="">Seleziona…</option>
      {field.options.map((option) => {
        const key = option.value ?? option
        return <option key={key} value={key}>{option.label ?? option}</option>
      })}
    </select> : field.type === 'textarea' ? <textarea {...shared} /> :
      <input {...shared} type={field.type ?? 'text'} min={field.min} max={field.max} step={field.step}
        placeholder={field.placeholder} autoCapitalize={field.name === 'plate' ? 'characters' : undefined} />}
  </label>
}

export default function RecordForm({ title, fields, values = {}, onClose, onSave, fileField }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const data = new FormData(event.currentTarget)
      await onSave(validateFields(fields, Object.fromEntries(data)), data.get('file'))
    } catch (requestError) {
      setError(errorMessage(requestError, 'Non è stato possibile salvare. Riprova.'))
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={title} onClose={onClose} busy={busy}>
    <form className="form-grid" onSubmit={submit}>
      {fields.map((field) => <Field field={field} value={values[field.name]} key={field.name} />)}
      {fileField}
      {error && <p role="alert" className="feedback error wide">{error}</p>}
      <div className="dialog-actions wide">
        <button className="button secondary" type="button" onClick={onClose} disabled={busy}>Annulla</button>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Salvataggio…' : 'Salva'}</button>
      </div>
    </form>
  </Modal>
}
