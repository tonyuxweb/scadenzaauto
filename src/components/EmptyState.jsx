import { FolderOpen } from 'lucide-react'

export default function EmptyState({ icon: Icon = FolderOpen, title, description, children }) {
  return <div className="empty-state">
    <span className="empty-icon"><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></span>
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {children}
  </div>
}
