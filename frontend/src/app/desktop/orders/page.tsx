'use client'

import { useState } from 'react'
import { Download, RefreshCw, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { useOrders, useAnalytics, usePatchOrderStatus } from '@/lib/hooks'

type Tab = 'all' | 'PENDING' | 'ASSIGNED' | 'PROCESSING' | 'COMPLETED' | 'REJECTED'

const TABS: { key: Tab; label: string }[] = [
  { key: 'all',        label: 'All Transactions'  },
  { key: 'PENDING',    label: 'Pending'            },
  { key: 'ASSIGNED',   label: 'Assigned'           },
  { key: 'PROCESSING', label: 'Processing'         },
  { key: 'COMPLETED',  label: 'Completed'          },
  { key: 'REJECTED',   label: 'Rejected'           },
]

function statusStyle(status: string) {
  return ({
    PENDING:    'bg-gold/10 text-gold',
    ASSIGNED:   'bg-gold-dim/10 text-gold-dim',
    PROCESSING: 'bg-gold/10 text-gold',
    COMPLETED:  'bg-success/10 text-success',
    REJECTED:   'bg-danger/10 text-danger',
  } as Record<string, string>)[status] ?? 'bg-surface-highest text-text-muted'
}

function statusLabel(status: string) {
  return ({
    PENDING:    'Pending',
    ASSIGNED:   'Assigned',
    PROCESSING: 'Processing',
    COMPLETED:  'Completed',
    REJECTED:   'Rejected',
  } as Record<string, string>)[status] ?? status
}

export default function OrdersPage() {
  const [tab, setTab]   = useState<Tab>('all')
  const [page, setPage] = useState(1)

  const { data, isLoading, refetch } = useOrders(tab === 'all' ? undefined : tab, page)
  const { data: analytics }          = useAnalytics()
  const { mutate: patchStatus }      = usePatchOrderStatus()

  const orders = data?.orders ?? []
  const total  = data?.total  ?? 0
  const pages  = data?.pages  ?? 1

  const kpi = [
    {
      label: 'Daily Volume',
      value: (analytics?.month.volumeDzd ?? 0).toLocaleString('fr-DZ', { maximumFractionDigits: 0 }),
      unit: 'DZD', sub: `${analytics?.month.transactions ?? 0} transactions ce mois`,
      subColor: 'text-success', borderColor: 'border-gold',
    },
    {
      label: 'Orders Today',
      value: String(analytics?.today.ordersCreated ?? '—'),
      unit: '', sub: `${analytics?.today.ordersPending ?? 0} en attente`,
      subColor: 'text-text-muted', borderColor: 'border-success',
    },
    {
      label: 'Pending Review',
      value: String(analytics?.today.ordersPending ?? '—'),
      unit: '', sub: 'Requiert traitement',
      subColor: 'text-danger', borderColor: 'border-danger',
    },
    {
      label: 'Total This Month',
      value: String(analytics?.month.transactions ?? '—'),
      unit: '', sub: 'Toutes opérations confondues',
      subColor: 'text-text-muted', borderColor: 'border-text-muted',
    },
  ]

  return (
    <div className="p-8 min-h-screen bg-surface-lowest">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight mb-2">
            Transaction Processing Center
          </h1>
          <p className="text-text-muted text-sm max-w-2xl">
            Real-time ledger monitoring and settlement management.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-surface-high px-4 py-2 text-xs font-bold text-text-primary uppercase tracking-widest hover:bg-surface-highest transition-colors flex items-center gap-2">
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={() => refetch()}
            className="bg-gold px-4 py-2 text-xs font-bold text-[#251A00] uppercase tracking-widest hover:brightness-110 transition-all flex items-center gap-2"
          >
            <RefreshCw size={14} /> Sync Ledger
          </button>
        </div>
      </div>

      {/* ── Filter tabs ─────────────────────────────────────────────────── */}
      <div className="flex gap-8 mb-8 border-b border-surface-base overflow-x-auto no-scrollbar">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setPage(1) }}
            className={`pb-4 text-sm font-bold uppercase tracking-widest whitespace-nowrap transition-colors ${
              tab === t.key ? 'text-gold border-b-2 border-gold' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Data table ──────────────────────────────────────────────────── */}
      <div className="bg-surface-low overflow-hidden shadow-2xl">
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 size={28} className="text-gold animate-spin" />
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-base border-b border-surface-lowest">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60">Reference</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60">Client</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60 text-right">Amount (DZD)</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60 text-right">Asset Amount</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60">Status</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60">Date / Time</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-lowest">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-text-muted text-sm">
                    Aucune transaction trouvée
                  </td>
                </tr>
              ) : orders.map(o => (
                <tr key={o.id} className="hover:bg-surface-high/50 transition-colors group">
                  <td className="px-6 py-5 font-mono text-xs text-gold font-bold">{o.transaction.reference}</td>
                  <td className="px-6 py-5 text-sm font-medium text-text-primary">{o.client?.fullName ?? '—'}</td>
                  <td className="px-6 py-5 font-mono text-right text-sm">
                    {parseFloat(o.transaction.amountDzd).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-5 font-mono text-right text-sm">
                    {parseFloat(o.transaction.amountNative).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}{' '}
                    <span className="text-[10px] opacity-40">{o.transaction.currency}</span>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider ${statusStyle(o.status)}`}>
                      {statusLabel(o.status)}
                    </span>
                  </td>
                  <td className="px-6 py-5 font-mono text-xs text-text-muted">
                    {new Date(o.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} |{' '}
                    {new Date(o.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-6 py-5 text-center">
                    {o.status === 'PENDING' && (
                      <button
                        onClick={() => patchStatus({ id: o.id, status: 'ASSIGNED' })}
                        className="px-3 py-1 text-[10px] font-black uppercase border border-gold/40 text-gold hover:bg-gold/10 transition-all"
                      >
                        Assign
                      </button>
                    )}
                    {o.status !== 'PENDING' && (
                      <button className="px-3 py-1 text-[10px] font-black uppercase border border-text-muted/20 hover:border-gold hover:text-gold transition-all">
                        Detail
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination footer */}
        <div className="px-6 py-4 bg-surface-base flex justify-between items-center">
          <span className="text-[10px] uppercase tracking-widest text-text-muted">
            Showing {orders.length} of {total} records
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 flex items-center justify-center border border-text-muted/10 hover:bg-surface-highest transition-colors disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: Math.min(3, pages) }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 flex items-center justify-center border text-[10px] font-bold transition-colors ${
                  page === p ? 'border-gold bg-gold/10 text-gold' : 'border-text-muted/10 hover:bg-surface-highest'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage(p => Math.min(pages, p + 1))}
              disabled={page >= pages}
              className="w-8 h-8 flex items-center justify-center border border-text-muted/10 hover:bg-surface-highest transition-colors disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ── KPI widgets ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-6 mt-12">
        {kpi.map(k => (
          <div key={k.label} className={`bg-surface-base p-6 border-l-2 ${k.borderColor}`}>
            <span className="text-[10px] uppercase tracking-widest text-text-muted/60 block mb-1">{k.label}</span>
            <span className="text-2xl font-bold font-mono tracking-tight">{k.value}</span>
            {k.unit && <span className="text-xs text-text-muted ml-1">{k.unit}</span>}
            <span className={`text-[10px] font-bold block mt-1 ${k.subColor}`}>{k.sub}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
