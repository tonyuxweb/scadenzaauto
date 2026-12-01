import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ items, children, pageSize = 10 }) {
  const [index, setIndex] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.min(index, pages - 1)
  return <>
    {children(items.slice(page * pageSize, (page + 1) * pageSize))}
    {pages > 1 && <nav className="pagination" aria-label="Paginazione">
      <span>Pagina {page + 1} di {pages}</span>
      <button className="icon-button" aria-label="Pagina precedente" onClick={() => setIndex(page - 1)} disabled={page === 0}><ChevronLeft size={17} /></button>
      <button className="icon-button" aria-label="Pagina successiva" onClick={() => setIndex(page + 1)} disabled={page + 1 === pages}><ChevronRight size={17} /></button>
    </nav>}
  </>
}
