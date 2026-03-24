// Page racine — redirige selon le device
// Le middleware Next.js gère la logique de routing
import { redirect } from 'next/navigation'

export default function RootPage() {
  // Le middleware redirige avant d'arriver ici
  // Fallback de sécurité
  redirect('/404')
}
