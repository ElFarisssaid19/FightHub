import { api } from '../../lib/api'
import { cleanParams } from '../fighters/api'

/**
 * File name from a Content-Disposition header (RFC 6266: `filename*` first,
 * then `filename`), or null.
 */
export function filenameFromDisposition(header) {
  if (!header) return null
  const extended = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header)
  if (extended) {
    try {
      return decodeURIComponent(extended[1].trim().replace(/^"|"$/g, ''))
    } catch {
      // Malformed encoding: fall back to the plain parameter.
    }
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(header)
  if (!plain) return null
  return (plain[2] ?? plain[1]).trim()
}

/**
 * Errors of a blob request arrive as a Blob too: read it back as JSON so the
 * French `message` can be shown (the interceptors could not read it).
 */
async function readBlobError(error) {
  const data = error.response?.data
  if (data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await data.text())
    } catch {
      error.response.data = {}
    }
  }
  return error
}

/** Hand a Blob to the browser as a download. */
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Download the registrations CSV (same filters as the list, without page,
 * per_page and sort). Resolves with the file name.
 */
export async function exportRegistrations(tournamentId, filters = {}) {
  // eslint-disable-next-line no-unused-vars -- dropped on purpose
  const { page, per_page, sort, ...rest } = filters
  let response
  try {
    response = await api.get(
      `/admin/tournaments/${tournamentId}/registrations/export`,
      { params: cleanParams(rest), responseType: 'blob' },
    )
  } catch (error) {
    throw await readBlobError(error)
  }
  const filename =
    filenameFromDisposition(response.headers['content-disposition']) ??
    `inscriptions-${tournamentId}.csv`
  saveBlob(response.data, filename)
  return filename
}
