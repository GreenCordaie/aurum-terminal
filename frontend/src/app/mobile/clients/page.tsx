'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, UserPlus, ChevronRight, CheckCircle,
  AlertCircle, TrendingUp, TrendingDown, User, Loader2
} from 'lucide-react'
import { useClients } from '@/lib/hooks'
import type { ApiClient } from '@/lib/hooks'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function balanceStatus(amount: string) {
  const v = parseFloat(amount)
  if (v > 0) return { label: 'Doit',   cls: 'text-warning', Icon: TrendingDown }
  if (v < 0) return { label: 'Crédit', cls: 'text-success', Icon: TrendingUp   }
  return         { label: 'Soldé',  cls: 'text-success', Icon: CheckCircle  }
}

// ─── Carte client condensée ───────────────────────────────────────────────────
function ClientCard({ client, onPress }: { client: ApiClient; onPress: () => void }) {
  const balances = client.balances ?? []
  const hasCustomRate = (client.customRates?.length ?? 0) > 0

  return (
    <button
      onClick={onPress}
      className="w-full bg-surface-low rounded-xl p-4 text-left transition-all hover:bg-surface-base active:scale-[0.98] space-y-3"
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-highest flex items-center justify-center">
            <User size={18} className="text-gold-dim" />
          </div>
          <div>
            <h3 className="font-bold text-text-primary text-sm">{client.fullName}</h3>
            <p className="font-mono text-xs text-text-muted">{client.phone ?? '—'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {client.isActive && (
            <div className="flex items-center gap-1 bg-success/10 px-2 py-0.5 rounded-full border border-success/20">
              <CheckCircle size={10} className="text-success" />
              <span className="text-[10px] font-bold text-success uppercase tracking-wider">Actif</span>
            </div>
          )}
          {hasCustomRate && <span className="badge badge-partial text-[9px]">Taux</span>}
        </div>
      </div>

      {/* Soldes */}
      {balances.length > 0 && (
        <div className="pt-3 border-t border-surface-highest/50 space-y-2">
          {balances
            .filter(b => parseFloat(b.balance) !== 0)
            .map(b => {
              const s = balanceStatus(b.balance)
              return (
                <div key={b.currency} className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <s.Icon size={12} className={s.cls} />
                    <span className="text-xs text-text-muted uppercase tracking-wider">{b.currency}</span>
                  </div>
                  <span className={`font-mono text-sm font-bold ${s.cls}`}>
                    {Math.abs(parseFloat(b.balance)).toLocaleString('fr-DZ')}{' '}
                    <span className="text-xs font-normal opacity-60">{b.currency}</span>
                  </span>
                </div>
              )
            })}
        </div>
      )}

      <div className="flex justify-between items-center">
        <span className="text-[10px] text-text-muted">
          {client._count?.transactions ?? 0} transaction{(client._count?.transactions ?? 0) !== 1 ? 's' : ''}
        </span>
        <ChevronRight size={14} className="text-text-muted" />
      </div>
    </button>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────
export default function ClientsPage() {
  const router       = useRouter()
  const [query, setQuery] = useState('')

  const { data, isLoading } = useClients(query || undefined)
  const clients = data?.clients ?? []

  return (
    <div className="px-4 pt-6 pb-4">

      {/* Stats rapides */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-surface-base p-4 rounded-xl border-l-2 border-warning">
          <p className="text-label-xs text-text-muted uppercase tracking-widest mb-1">Total clients</p>
          <p className="font-mono font-bold text-text-primary text-xl">
            {isLoading ? '—' : data?.total ?? 0}
          </p>
        </div>
        <div className="bg-surface-base p-4 rounded-xl border-l-2 border-success">
          <p className="text-label-xs text-text-muted uppercase tracking-widest mb-1">Actifs</p>
          <p className="font-mono font-bold text-success text-xl">
            {isLoading ? '—' : clients.filter(c => c.isActive).length}
          </p>
        </div>
      </div>

      {/* Recherche */}
      <div className="relative group mb-5">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Nom, téléphone, pièce d'identité..."
          className="w-full bg-surface-highest pl-11 pr-4 py-3 rounded-xl text-sm font-mono text-text-primary placeholder:text-text-muted outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all"
        />
        <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-transparent group-focus-within:bg-gold-dim transition-all rounded-full" />
      </div>

      <h2 className="text-label-xs text-text-muted uppercase tracking-widest mb-4">
        Répertoire Clients ({data?.total ?? 0})
      </h2>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="text-gold animate-spin" />
        </div>
      ) : clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-text-muted">
          <AlertCircle size={32} className="mb-3 opacity-40" />
          <p className="text-sm">Aucun client trouvé</p>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map(client => (
            <ClientCard
              key={client.id}
              client={client}
              onPress={() => router.push(`/mobile/clients/${client.id}`)}
            />
          ))}
        </div>
      )}

      {/* FAB Ajouter client */}
      <button
        onClick={() => router.push('/mobile/clients/nouveau')}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-xl bg-gold-gradient shadow-modal flex items-center justify-center text-[#251A00] active:scale-90 transition-transform z-40"
      >
        <UserPlus size={22} strokeWidth={2.5} />
      </button>
    </div>
  )
}
