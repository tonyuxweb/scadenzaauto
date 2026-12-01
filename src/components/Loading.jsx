import { LoaderCircle } from 'lucide-react'

export default function Loading({ label = 'Caricamento…' }) {
  return <div className="loading" role="status"><LoaderCircle className="spinner" size={22} aria-hidden="true" />{label}</div>
}
