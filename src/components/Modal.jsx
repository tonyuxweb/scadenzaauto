import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export function Dialog({ children, onClose, labelledBy, className }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return <dialog className={className} ref={ref} aria-labelledby={labelledBy} onCancel={(event) => {
    event.preventDefault()
    onClose()
  }}>{children}</dialog>
}

export default function Modal({ title, onClose, busy = false, children }) {
  const titleId = useId()
  function close() {
    if (!busy) onClose()
  }

  return <Dialog className="modal" labelledBy={titleId} onClose={close}>
    <header className="modal-heading">
      <h2 id={titleId}>{title}</h2>
      <button className="icon-button" type="button" onClick={close} aria-label="Chiudi finestra" disabled={busy}><X size={21} /></button>
    </header>
    {children}
  </Dialog>
}
