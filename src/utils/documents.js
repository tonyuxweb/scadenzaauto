import { displayError } from './errors.js'

export const maxDocumentSize = 10 * 1024 * 1024
export const documentAccept = '.pdf,.jpg,.jpeg,.png,.webp'
const formats = {
  pdf: { mime: 'application/pdf', suffix: 'pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  jpg: { mime: 'image/jpeg', suffix: 'jpg', bytes: [0xff, 0xd8, 0xff] },
  png: { mime: 'image/png', suffix: 'png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  webp: { mime: 'image/webp', suffix: 'webp', bytes: [0x52, 0x49, 0x46, 0x46], marker: [0x57, 0x45, 0x42, 0x50] },
}

export async function documentFormat(file) {
  if (!file?.size) throw displayError('Seleziona un file con contenuto.')
  if (file.size > maxDocumentSize) throw displayError('Il file supera il limite di 10 MB.')

  const extension = /\.([a-z]+)$/i.exec(file.name)?.[1].toLowerCase()
  const suffix = extension === 'jpeg' ? 'jpg' : extension
  const format = Object.hasOwn(formats, suffix) ? formats[suffix] : null
  if (!format || (file.type && file.type !== format.mime)) throw displayError('Usa un file PDF, JPG, JPEG, PNG o WEBP.')

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (!format.bytes.every((byte, index) => header[index] === byte)
    || (format.marker && !format.marker.every((byte, index) => header[index + 8] === byte))) {
    throw displayError('Il contenuto del file non corrisponde al formato indicato.')
  }
  return format
}

export function documentPath(userId, carId, id, suffix) {
  return `${userId}/${carId}/${id}.${suffix}`
}

export function documentFilename(document) {
  const suffix = document.file_path.split('.').pop()
  const name = document.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim()
  const extension = suffix === 'jpg' ? /\.jpe?g$/i : new RegExp(`\\.${suffix}$`, 'i')
  return extension.test(name) ? name : `${name}.${suffix}`
}
