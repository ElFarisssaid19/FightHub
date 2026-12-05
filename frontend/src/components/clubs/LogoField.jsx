import { ImagePlus } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { IMAGE_TYPES, imageFileError, readAsDataUrl } from '../../lib/files'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'

/**
 * Club logo picker with a preview (the API fits it in a 400 px square, nothing
 * is cropped). `onChange` receives the File, or null.
 *
 * @param {{ name: string, currentUrl?: string | null, onChange: (file: File | null) => void, error?: string, label?: string, buttonLabel?: string }} props
 */
export function LogoField({
  name,
  currentUrl,
  onChange,
  error,
  label = 'Logo',
  buttonLabel,
}) {
  const inputRef = useRef(null)
  const id = useId()
  const [preview, setPreview] = useState(null)
  const [localError, setLocalError] = useState(null)
  const message = localError ?? error

  async function pick(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const problem = imageFileError(file, 'Le logo')
    setLocalError(problem)
    if (problem) return
    try {
      setPreview(await readAsDataUrl(file))
    } catch {
      setPreview(null)
    }
    onChange(file)
  }

  const shown = preview ?? currentUrl ?? undefined

  return (
    <div className="flex flex-col gap-2">
      <p id={`${id}-label`} className="px-1 text-sm font-medium text-chalk">
        {label}
      </p>
      <div className="flex items-center gap-4">
        <Avatar name={name || 'Club'} src={shown} size="xl" />
        <div className="flex flex-col items-start gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            icon={ImagePlus}
            onClick={() => inputRef.current?.click()}
          >
            {buttonLabel ?? (shown ? 'Changer le logo' : 'Choisir un logo')}
          </Button>
          <p className="px-1 text-xs text-chalk-muted">
            JPG, PNG ou WebP, 3 Mo au maximum.
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        onChange={pick}
        aria-labelledby={`${id}-label`}
        data-testid="logo-input"
        className="sr-only"
        tabIndex={-1}
      />
      {message && (
        <p role="alert" className="px-1 text-xs font-medium text-danger-text">
          {message}
        </p>
      )}
    </div>
  )
}
