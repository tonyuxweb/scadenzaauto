import { useState } from 'react'
import { Download, ExternalLink, Files } from 'lucide-react'
import { carName } from '../components/CarCard'
import RecordListPage from '../components/RecordListPage'
import { documentsService } from '../services/documentsService'
import { formatDate } from '../utils/dates'
import { documentAccept } from '../utils/documents'
import { displayError, errorMessage } from '../utils/errors'

const types = { 'application/pdf': 'PDF', 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WEBP' }
const definition = {
  service: documentsService, title: 'Documenti', icon: Files,
  description: 'Archivia i documenti e le fotografie delle tue automobili.',
  singular: 'documento', article: 'il documento', add: 'Carica documento',
  emptyTitle: 'Non hai ancora documenti', emptyDescription: 'Carica un documento o una foto associata a un’automobile.',
  savedMessage: 'Documento caricato.', deletedMessage: 'Documento eliminato.',
  dateKey: 'created_at', labelOf: (item) => item.title, searchValues: (item) => [item.title],
  fields: (cars) => [
    { name: 'car_id', label: 'Automobile', required: true, wide: true,
      options: cars.map((car) => ({ value: car.id, label: `${carName(car)} · ${car.plate}` })) },
    { name: 'title', label: 'Nome documento', required: true, maxLength: 120, wide: true },
  ],
  columns: [
    { id: 'title', label: 'Documento', cell: (item) => item.title },
    { id: 'car', label: 'Automobile', cell: (item, { carMap }) => carMap.has(item.car_id) ? carName(carMap.get(item.car_id)) : '—' },
    { id: 'type', label: 'Formato', cell: (item) => types[item.file_type] ?? '—' },
    { id: 'date', label: 'Caricato il', cell: (item) => formatDate(item.created_at) },
  ],
}

function DocumentActions({ document, onMessage }) {
  const [busy, setBusy] = useState(false)

  async function access(download) {
    setBusy(true)
    onMessage('')
    let tab
    try {
      if (!download) {
        tab = window.open('about:blank', '_blank')
        if (!tab) throw displayError('Consenti l’apertura di nuove schede nel browser.')
        tab.opener = null
      }
      const url = await documentsService.signedUrl(document, download)
      if (tab) tab.location.replace(url)
      else window.location.assign(url)
    } catch (error) {
      tab?.close()
      onMessage({ error: true, text: errorMessage(error, 'Non è stato possibile accedere al file.') })
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button type="button" className="icon-button" title="Apri" aria-label={`Apri ${document.title}`} disabled={busy} onClick={() => access(false)}><ExternalLink size={16} /></button>
    <button type="button" className="icon-button" title="Scarica" aria-label={`Scarica ${document.title}`} disabled={busy} onClick={() => access(true)}><Download size={16} /></button>
  </>
}

export default function Documents() {
  return <RecordListPage definition={definition} fileField={<label className="wide">File
    <input name="file" type="file" accept={documentAccept} required />
    <small className="muted">PDF, JPG, JPEG, PNG o WEBP · massimo 10 MB</small>
  </label>} documentActions={(document, onMessage) => <DocumentActions document={document} onMessage={onMessage} />} />
}
