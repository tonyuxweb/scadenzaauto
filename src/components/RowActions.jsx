import { Pencil, Trash2 } from 'lucide-react'

export default function RowActions({ onEdit, onDelete, name, children }) {
  return <div className="row-actions">
    {children}
    {onEdit && <button type="button" className="icon-button" aria-label={`Modifica ${name}`} title="Modifica" onClick={onEdit}><Pencil size={16} /></button>}
    {onDelete && <button type="button" className="icon-button remove" aria-label={`Elimina ${name}`} title="Elimina" onClick={onDelete}><Trash2 size={16} /></button>}
  </div>
}
