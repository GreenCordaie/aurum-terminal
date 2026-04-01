'use client'

import { useState } from 'react'
import { Download, FileText, Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { useOrders } from '@/lib/hooks'

type StatusFilter = 'ALL' | 'PENDING' | 'ASSIGNED' | 'PROCESSING' | 'COMPLETED' | 'REJECTED'
type PaymentFilter = 'ALL' | 'PAID' | 'UNPAID'

function statusStyle(s: string) {
  return ({
    PENDING: 'bg-gold/10 text-gold border-gold/30',
    ASSIGNED: 'bg-gold-dim/10 text-gold-dim border-gold-dim/30',
    PROCESSING: 'bg-gold/10 text-gold border-gold/30',
    COMPLETED: 'bg-success/10 text-success border-success/30',
    REJECTED: 'bg-danger/10 text-danger border-danger/30',
  } as Record<string, string>)[s] ?? 'bg-surface-highest text-text-muted border-transparent'
}

function txTypeLabel(t: string) {
  return ({
    ACHAT: 'Achat devise',
    VENTE: 'Vente devise',
    TRANSFERT_INTERNE: 'Transfert Int.',
    TRANSFERT_RESEAU: 'Transfert Réseau',
    ESPECE_DEPOT: 'Dépôt espèces',
    ESPECE_RETRAIT: 'Retrait espèces',
  } as Record<string, string>)[t] ?? t
}

export default function HistoriquePage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [payment, setPayment] = useState<PaymentFilter>('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading, refetch } = useOrders(
    status === 'ALL' ? undefined : status,
    page,
  )

  const orders = data?.orders ?? []
  const total = data?.total ?? 0
  const pages = data?.pages ?? 1

  // Client-side search filter
  const filtered = orders.filter(o => {
    if (search) {
      const q = search.toLowerCase()
      const matchRef = o.reference?.toLowerCase().includes(q)
      const matchClient = o.client?.fullName?.toLowerCase().includes(q)
      if (!matchRef && !matchClient) return false
    }
    return true
  })

  return (
    <div className="p-6 space-y-6">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight leading-none mb-1">Order History</h1>
          <p className="text-text-muted text-sm">Precision tracking for all terminal transactions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { }}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface-high text-text-primary text-[10px] font-black rounded-sm hover:bg-surface-highest transition-colors uppercase tracking-widest border border-surface-high"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={() => { }}
            className="flex items-center gap-2 px-4 py-2.5 bg-surface-high text-text-primary text-[10px] font-black rounded-sm hover:bg-surface-highest transition-colors uppercase tracking-widest border border-surface-high"
          >
            <FileText size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {/* Search */}
        <div className="md:col-span-2 bg-surface-base p-4 rounded-sm border border-surface-high/20">
          <label className="text-[10px] font-bold text-gold uppercase tracking-widest mb-2 block">
            Recherche — Référence / Client
          </label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="AUR-171542 ou Client..."
              className="w-full bg-surface-highest border-none focus:ring-1 focus:ring-gold-dim text-text-primary font-mono text-sm py-2 pl-8 pr-3 rounded-sm outline-none"
            />
          </div>
        </div>

        {/* Status filter */}
        <div className="bg-surface-base p-4 rounded-sm border border-surface-high/20">
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2 block">Statut</label>
          <select
            value={status}
            onChange={e => { setStatus(e.target.value as StatusFilter); setPage(1) }}
            className="w-full bg-surface-highest border-none focus:ring-1 focus:ring-gold-dim text-text-primary text-xs py-2 rounded-sm cursor-pointer outline-none"
          >
            {(['ALL', 'PENDING', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'REJECTED'] as StatusFilter[]).map(s => (
              <option key={s} value={s}>{s === 'ALL' ? 'Tous' : s}</option>
            ))}
          </select>
        </div>

        {/* Payment status */}
        <div className="bg-surface-base p-4 rounded-sm border border-surface-high/20">
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2 block">Paiement</label>
          <div className="flex gap-1">
            {(['ALL', 'PAID', 'UNPAID'] as PaymentFilter[]).map(p => (
              <button
                key={p}
                onClick={() => setPayment(p)}
                className={`flex-1 py-1.5 text-[9px] font-black rounded-sm uppercase tracking-widest transition-all ${payment === p
                    ? 'bg-gold text-[#251A00]'
                    : 'bg-surface-highest text-text-muted hover:text-text-primary'
                  }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Date range */}
        <div className="md:col-span-2 bg-surface-base p-4 rounded-sm border border-surface-high/20">
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2 block">Période</label>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="flex-1 bg-surface-highest border-none text-[10px] text-text-primary py-2 px-2 rounded-sm outline-none focus:ring-1 focus:ring-gold-dim"
            />
            <span className="text-text-muted text-[10px] font-bold">—</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="flex-1 bg-surface-highest border-none text-[10px] text-text-primary py-2 px-2 rounded-sm outline-none focus:ring-1 focus:ring-gold-dim"
            />
          </div>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-surface-base rounded-sm overflow-hidden border border-surface-high/10">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 size={28} className="text-gold animate-spin" />
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-surface-low border-b border-surface-highest/20">
                  {['Référence', 'Statut', 'Client', 'Type / Devise', 'Montant', 'Heure', 'Action'].map(h => (
                    <th key={h} className={`px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest ${h === 'Montant' || h === 'Action' ? 'text-right' : 'text-left'}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-highest/10">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-text-muted text-sm">
                      Aucune transaction trouvée
                    </td>
                  </tr>
                ) : filtered.map(o => (
                  <tr key={o.id} className="hover:bg-surface-high transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-mono text-sm font-bold text-gold">{o.reference}</div>
                      <div className="text-[10px] text-text-muted mt-0.5">
                        {new Date(o.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border uppercase tracking-tighter ${statusStyle(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold">{o.client?.fullName ?? '—'}</div>
                      <div className="text-[10px] text-text-muted font-mono">{o.client?.phone ?? ''}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-text-primary">{txTypeLabel(o.transaction.type)}</div>
                      <div className="text-[10px] text-gold-dim font-mono">{o.transaction.currency}</div>
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold">
                      {parseFloat(o.transaction.amountNative).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
                      <span className="text-[10px] text-text-muted ml-1">{o.transaction.currency}</span>
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-text-muted text-[10px]">
                      {new Date(o.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-[9px] font-black uppercase tracking-widest text-text-muted hover:text-gold transition-colors opacity-0 group-hover:opacity-100">
                        Détails →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="p-4 bg-surface-low border-t border-surface-highest/20 flex items-center justify-between">
          <span className="text-[10px] font-mono text-text-muted uppercase">
            {total} résultat{total !== 1 ? 's' : ''} • Page {page}/{pages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 bg-surface-base hover:bg-surface-high rounded transition-colors disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setPage(p => Math.min(pages, p + 1))}
              disabled={page === pages}
              className="p-1.5 bg-surface-base hover:bg-surface-high rounded transition-colors disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
