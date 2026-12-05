/** Image types and size the API accepts for photos and logos. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_MAX_BYTES = 3 * 1024 * 1024

/**
 * French message for an image the API would refuse, or null.
 *
 * @param {File} file
 * @param {string} subject "La photo", "Le logo"
 */
export function imageFileError(file, subject) {
  if (!IMAGE_TYPES.includes(file.type))
    return 'Choisissez une image JPG, PNG ou WebP.'
  if (file.size > IMAGE_MAX_BYTES)
    return `${subject} ne doit pas dépasser 3 Mo.`
  return null
}

/** A Blob as a data URL (previews: nothing to revoke afterwards). */
export function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(reader.result))
    reader.addEventListener('error', () =>
      reject(reader.error ?? new Error('Lecture impossible.')),
    )
    reader.readAsDataURL(blob)
  })
}
