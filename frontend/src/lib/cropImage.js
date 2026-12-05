/** Longest side of the cropped photo sent to the API (it stores 600 px). */
const MAX_SIZE = 1200

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error('Image illisible.')))
    image.src = src
  })
}

/**
 * Crop `src` (an object URL) to `area` (pixels, from react-easy-crop) and
 * return a JPEG Blob of at most 1200 px per side.
 *
 * @param {string} src
 * @param {{ x: number, y: number, width: number, height: number }} area
 * @returns {Promise<Blob>}
 */
export async function cropImage(src, area) {
  const image = await loadImage(src)
  const scale = Math.min(1, MAX_SIZE / Math.max(area.width, area.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(area.width * scale)
  canvas.height = Math.round(area.height * scale)

  const context = canvas.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Recadrage impossible.')),
      'image/jpeg',
      0.9,
    )
  })
}
