'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Search, ArrowDownLeft, ArrowUpRight,
  ArrowLeftRight, AlertCircle, Loader2
} from 'lucide-react'
import { useOrders } from '@/lib/hooks'

// ─── Types ────────────────────────────────────────────────────────────────────
type TxType = 'ACHAT' | 'VENTE' | 'TRANSFERT_INTERNE' | 'TRANSFERT_RESEAU' | 'ESPECE_DEPOT' | 'ESPECE_RETRAIT'

const FILTERS = [
  { key: 'ALL',        label: 'Tout'       },
  { key: 'COMPLETED',  label: 'Soldé'      },
  { key: 'PENDING',    label: 'En attente' },
  { key: 'PROCESSING', label: 'En cours'   },
  { key: 'REJECTED',   label: 'Annulé'     },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function TypeIcon({ type }: { type: string }) {
  const props = { size: 16 }
  if (type === 'ACHAT' || type === 'ESPECE_DEPOT')   return <ArrowDownLeft  {...props} className="text-success"    />
  if (type === 'VENTE' || type === 'ESPECE_RETRAIT')  return <ArrowUpRight   {...props} className="text-danger"     />
  return <ArrowLeftRight {...props} className="text-gold-light" />
}

function typeBg(type: string) {
  if (type === 'ACHAT' || type === 'ESPECE_DEPOT')  return 'bg-success/10'
  if (type === 'VENTE' || type === 'ESPECE_RETRAIT') return 'bg-danger/10'
  return 'bg-gold/10'
}

function typeLabel(type: string) {
  const labels: Record<string, string> = {
    ACHAT:             'Achat',
    VENTE:             'Vente',
    TRANSFERT_INTERNE: 'Transfert',
    TRANSFERT_RESEAU:  'Réseau',
    ESPECE_DEPOT:      'Dépôt espèces',
    ESPECE_RETRAIT:    'Retrait espèces',
  }
  return labels[type] ?? type
}

function statusConfig(status: string) {
  return ({
    COMPLETED:  { label: 'Soldé',      cls: 'text-success bg-success/20' },
    PENDING:    { label: 'En attente', cls: 'text-gold bg-gold/20'       },
    PROCESSING: { label: 'En cours',   cls: 'text-gold bg-gold/20'       },
    ASSIGNED:   { label: 'Assigné',    cls: 'text-gold bg-gold/20'       },
    REJECTED:   { label: 'Annulé',     cls: 'text-danger bg-danger/20'   },
  } as Record<string, { label: string; cls: string }>)[status] ?? { label: status, cls: 'text-text-muted bg-surface-highest' }
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function HistoriquePage() {
  const [query,  setQuery]  = useState('')
  const [filter, setFilter] = useState('ALL')

  const apiStatus = filter === 'ALL' ? undefined : filter
  const { data, isLoading } = useOrders(apiStatus)
  const allOrders = data?.orders ?? []

  // Filtre client-side par référence / nom client / devise
  const filtered = query
    ? allOrders.filter(o =>
        o.reference.toLowerCase().includes(query.toLowerCase()) ||
        o.transaction.reference.toLowerCase().includes(query.toLowerCase()) ||
        o.client?.fullName?.toLowerCase().includes(query.toLowerCase()) ||
        o.transaction.currency.toLowerCase().includes(query.toLowerCase())
      )
    : allOrders

  return (
    <div className="px-4 pt-6 pb-4">

      {/* Recherche */}
      <div className="relative group mb-4">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Référence, client, devise..."
          className="w-full bg-surface-highest pl-11 pr-4 py-3 rounded-xl text-sm font-body text-text-primary placeholder:text-text-muted outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all"
        />
        <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-transparent group-focus-within:bg-gold-dim transition-all rounded-full" />
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap flex-shrink-0 transition-colors ${
              filter === f.key
                ? 'bg-gold-gradient text-[#251A00]'
                : 'bg-surface-highest text-text-primary hover:bg-surface-high'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <h2 className="text-label-xs text-text-muted uppercase tracking-widest mb-4">
        Transactions récentes ({data?.total ?? 0})
      </h2>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="text-gold animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-text-muted">
          <AlertCircle size={32} className="mb-3 opacity-40" />
          <p className="text-sm">Aucune transaction trouvée</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const status = statusConfig(order.status)
            const tx     = order.transaction
            const time   = new Date(order.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

            return (
              <Link key={order.id} href={`/mobile/transaction/${order.id}`}>
                <div className="bg-surface-base p-4 rounded-xl flex items-center justify-between active:bg-surface-high transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-sm ${typeBg(tx.type)} flex items-center justify-center flex-shrink-0`}>
                      <TypeIcon type={tx.type} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-text-primary">{typeLabel(tx.type)}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${status.cls}`}>
                          {status.label}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-text-muted mt-0.5">
                        {tx.reference}
                        {order.client?.fullName && <> · {order.client.fullName}</>}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-mono font-bold text-sm text-text-primary">
                      {parseFloat(tx.amountNative).toLocaleString('fr-DZ')}
                    </div>
                    <div className="font-mono text-[10px] text-text-muted">
                      {tx.currency} · {time}
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
