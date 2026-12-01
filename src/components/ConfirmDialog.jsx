import Modal from './Modal'

export default function ConfirmDialog({ title, description, onClose, action, busy, error }) {
  return <Modal title={title} onClose={onClose} busy={busy}>
    <p className="muted">{description}</p>
    {error && <p className="feedback error" role="alert">{error}</p>}
    <div className="dialog-actions">
      <button className="button secondary" type="button" disabled={busy} onClick={onClose} autoFocus>Annulla</button>
      <button className="button danger" type="button" disabled={busy} onClick={action}>{busy ? 'Eliminazione…' : 'Elimina'}</button>
    </div>
  </Modal>
}
