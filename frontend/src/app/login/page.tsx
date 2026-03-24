'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

export default function LoginPage() {
  const router = useRouter()
  const setAuth = useAuthStore(s => s.setAuth)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await api.post<{ accessToken: string; user: { id: string; username: string; role: 'ADMIN' | 'AGENT' | 'TRAITEUR' } }>(
        '/api/auth/login',
        { username, password }
      )
      setAuth(res.user, res.accessToken)

      // Redirection selon rôle et device
      const isMobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent)
      router.replace(isMobile ? '/mobile/dashboard' : '/desktop/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-lowest flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="font-headline font-black text-2xl text-gradient-gold tracking-tighter uppercase">
            AURUM TERMINAL
          </h1>
          <p className="text-text-muted text-label-xs uppercase tracking-widest mt-1">
            Système de gestion de change
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-label-xs text-text-muted uppercase tracking-widest mb-2">
              Identifiant
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="input-terminal"
              placeholder="username"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="block text-label-xs text-text-muted uppercase tracking-widest mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="input-terminal"
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="text-danger text-sm text-center py-2 bg-danger/10 rounded">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full mt-6"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        {/* Version */}
        <p className="text-center text-text-muted text-label-xs mt-8 opacity-40">
          v1.0.0 — Accès restreint
        </p>
      </div>
    </div>
  )
}
