import { useCallback } from 'react'
import { useToast } from '../components/ui/useToast'

/** `copy(text, successTitle)`: copy to the clipboard and confirm with a toast. */
export function useCopyToClipboard() {
  const { toast } = useToast()

  return useCallback(
    async (text, successTitle = 'Copié') => {
      try {
        await navigator.clipboard.writeText(text)
        toast({ title: successTitle, tone: 'success', duration: 2500 })
        return true
      } catch {
        toast({
          title: 'Copie impossible',
          description: 'Sélectionnez le texte et copiez-le à la main.',
          tone: 'danger',
        })
        return false
      }
    },
    [toast],
  )
}
