import { Camera, Crop, ImagePlus, RotateCcw } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import Cropper from 'react-easy-crop'
import { Button } from '../../../components/ui/Button'
import { cropImage } from '../../../lib/cropImage'
import { cn } from '../../../lib/cn'
import { IMAGE_TYPES, imageFileError, readAsDataUrl } from '../../../lib/files'
import { initials } from '../../../lib/format'

/**
 * Fighter photo: pick a JPG, PNG or WebP (3 MB at most), frame it in a square
 * (drag, zoom with the slider, wheel or pinch; arrow keys move it), then
 * preview it. `onChange` receives the cropped JPEG Blob (or null).
 *
 * The cropper sits inline, not in a dialog: react-easy-crop measures its
 * container on mount and the dialogs grow with a scale animation.
 *
 * @param {{ name: string, currentUrl?: string | null, value: Blob | null, onChange: (blob: Blob | null) => void, error?: string }} props
 */
export function PhotoPicker({ name, currentUrl, value, onChange, error }) {
  const inputRef = useRef(null)
  const id = useId()
  const [source, setSource] = useState(null)
  const [preview, setPreview] = useState(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState(null)
  const [localError, setLocalError] = useState(null)
  const [cropping, setCropping] = useState(false)
  const shown = (value && preview) || currentUrl || null
  const message = localError ?? error

  async function pick(event) {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return
    const problem = imageFileError(picked, 'La photo')
    setLocalError(problem)
    if (problem) return
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setArea(null)
    try {
      setSource(await readAsDataUrl(picked))
    } catch {
      setLocalError('Cette image n’a pas pu être lue. Essayez-en une autre.')
    }
  }

  async function confirmCrop() {
    if (!source || !area) return
    setCropping(true)
    try {
      const blob = await cropImage(source, area)
      setPreview(await readAsDataUrl(blob))
      onChange(blob)
      setSource(null)
    } catch {
      setLocalError(
        'Cette image n’a pas pu être recadrée. Essayez-en une autre.',
      )
    } finally {
      setCropping(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p id={`${id}-label`} className="px-1 text-sm font-medium text-chalk">
        Photo
      </p>

      {source ? (
        <div className="flex flex-col gap-3">
          <div className="glass-inset relative aspect-square w-full overflow-hidden">
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              aspect={1}
              minZoom={1}
              maxZoom={4}
              objectFit="cover"
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              keyboardStep={8}
            />
          </div>
          <label className="flex items-center gap-3 px-1 text-sm text-chalk-muted">
            Zoom
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="w-full accent-chalk"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={Crop}
              loading={cropping}
              disabled={!area}
              onClick={confirmCrop}
            >
              Valider le cadrage
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSource(null)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div
            className={cn(
              'glass-inset flex aspect-square w-full items-center justify-center overflow-hidden',
              message && 'outline outline-danger',
            )}
          >
            {shown ? (
              <img
                src={shown}
                alt={`Photo de ${name || 'ce combattant'}`}
                className="size-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-fight text-6xl text-chalk-faint"
              >
                {initials(name) || <Camera className="size-10" />}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={ImagePlus}
              onClick={() => inputRef.current?.click()}
              aria-describedby={`${id}-hint`}
            >
              {shown ? 'Changer la photo' : 'Choisir une photo'}
            </Button>
            {value && (
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                onClick={() => onChange(null)}
              >
                {currentUrl ? 'Garder l’ancienne' : 'Retirer'}
              </Button>
            )}
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        onChange={pick}
        aria-labelledby={`${id}-label`}
        data-testid="photo-input"
        className="sr-only"
        tabIndex={-1}
      />
      <p id={`${id}-hint`} className="px-1 text-xs text-chalk-muted">
        JPG, PNG ou WebP, 3 Mo au maximum. Cadrée en carré.
      </p>
      {message && (
        <p role="alert" className="px-1 text-xs font-medium text-danger-text">
          {message}
        </p>
      )}
    </div>
  )
}
