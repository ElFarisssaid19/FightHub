import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">Page introuvable</h1>
      <p className="text-zinc-600">La page que vous cherchez n’existe pas.</p>
      <Link to="/" className="font-medium text-red-700 hover:underline">
        Retour à l’accueil
      </Link>
    </div>
  )
}
