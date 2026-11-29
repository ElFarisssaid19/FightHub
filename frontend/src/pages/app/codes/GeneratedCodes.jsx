import { Copy, Link2, MessageCircle } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import { useCopyToClipboard } from '../../../hooks/useCopyToClipboard'
import { formatDate } from '../../../lib/format'
import { whatsappUrl } from './shareLinks'

/** The codes just generated, each with its three ways to share it. */
export function GeneratedCodes({ codes }) {
  const copy = useCopyToClipboard()
  const club = codes[0]?.club
  const expiresAt = codes[0]?.expires_at

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-chalk-muted">
        {codes.length > 1
          ? `${codes.length} codes pour ${club?.name}`
          : `Un code pour ${club?.name}`}
        {expiresAt
          ? `, valables jusqu’au ${formatDate(expiresAt)} inclus.`
          : ', sans date d’expiration.'}{' '}
        Envoyez un code par coach : chacun ne sert qu’une fois.
      </p>
      <ul aria-label="Codes générés" className="flex flex-col gap-3">
        {codes.map((code) => (
          <li
            key={code.id}
            className="glass-inset flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="font-fight text-2xl tracking-[0.08em] text-chalk">
              {code.code}
            </p>
            <div className="flex flex-wrap gap-1">
              <Button
                variant="ghost"
                size="sm"
                icon={Copy}
                onClick={() => copy(code.code, 'Code copié')}
              >
                Copier le code
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={Link2}
                onClick={() =>
                  copy(code.registration_url, 'Lien d’inscription copié')
                }
              >
                Copier le lien d’inscription
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={MessageCircle}
                href={whatsappUrl(code)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Envoyer sur WhatsApp
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
