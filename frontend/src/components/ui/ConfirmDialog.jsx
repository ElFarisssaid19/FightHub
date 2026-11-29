import { useRef, useState } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'

/**
 * Confirmation before an action. Focus starts on "Annuler" so Enter never
 * confirms a destructive action by accident. `onConfirm` may return a promise:
 * the confirm button shows a spinner until it settles.
 *
 * @param {{ open: boolean, onClose: () => void, onConfirm: () => void | Promise<unknown>, title: string, description?: string, confirmLabel: string, cancelLabel?: string, tone?: 'danger' | 'primary' }} props
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Annuler',
  tone = 'danger',
}) {
  const cancelRef = useRef(null)
  const [pending, setPending] = useState(false)

  async function handleConfirm() {
    setPending(true)
    try {
      await onConfirm()
      onClose()
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={pending ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      role="alertdialog"
      initialFocus={cancelRef}
      footer={
        <>
          <Button
            ref={cancelRef}
            variant="secondary"
            onClick={onClose}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button variant={tone} loading={pending} onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}
