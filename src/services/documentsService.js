import { recordService } from './recordsService'
import { supabase } from './supabase'
import { documentFilename, documentFormat, documentPath } from '../utils/documents'
import { displayError } from '../utils/errors'

const records = recordService('documents', 'created_at')
const bucket = () => supabase.storage.from('documents')
const uploadBatchSize = 100
const signedLifetime = 60

async function removeFiles(paths) {
  for (let index = 0; index < paths.length; index += uploadBatchSize) {
    const { error } = await bucket().remove(paths.slice(index, index + uploadBatchSize))
    if (error) throw displayError('Non è stato possibile rimuovere i file. Riprova.')
  }
}

export const documentsService = {
  list: records.list,
  async upload(fields, file) {
    const format = await documentFormat(file)
    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!session) throw displayError('La sessione è scaduta. Accedi di nuovo.')
    const id = crypto.randomUUID()
    const filePath = documentPath(session.user.id, fields.car_id, id, format.suffix)
    const document = await records.save({ ...fields, id, file_path: filePath, file_type: format.mime })

    try {
      const { error: uploadError } = await bucket().upload(filePath, file, { contentType: format.mime, upsert: false })
      if (uploadError) throw uploadError
      return document
    } catch {
      try {
        await documentsService.remove(document)
      } catch {
        throw displayError('Caricamento interrotto. Chiudi questa finestra e controlla il documento nell’archivio prima di riprovare.')
      }
      throw displayError('Il file non è stato caricato. Riprova.')
    }
  },
  async signedUrl(document, download) {
    const { data, error } = await bucket().createSignedUrl(document.file_path, signedLifetime)
    if (error) throw displayError('Il file non è disponibile. Controlla che il caricamento sia stato completato.')
    if (!download) return data.signedUrl
    const url = new URL(data.signedUrl)
    url.searchParams.set('download', documentFilename(document))
    return url.href
  },
  async remove(document) {
    await removeFiles([document.file_path])
    await records.remove(document.id)
  },
  async removeCarFiles(carId) {
    const documents = await records.list({ carId })
    await removeFiles(documents.map(({ file_path }) => file_path))
  },
}
