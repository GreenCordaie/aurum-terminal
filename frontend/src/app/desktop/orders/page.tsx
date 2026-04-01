'use client'

import { useState } from 'react'
import { Download, RefreshCw, ChevronLeft, ChevronRight, Loader2, CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useOrders, useAnalytics, usePatchOrderStatus } from '@/lib/hooks'

type Tab = 'all' | 'PENDING' | 'ASSIGNED' | 'PROCESSING' | 'PARTIAL' | 'A_RECUPERER' | 'COMPLETED' | 'REJECTED'

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'Tout' },
  { key: 'PENDING', label: 'En attente' },
  { key: 'PROCESSING', label: 'En cours' },
  { key: 'PARTIAL', label: 'Paiement partiel' },
  { key: 'A_RECUPERER', label: 'À récupérer' },
  { key: 'COMPLETED', label: 'Complétés' },
  { key: 'REJECTED', label: 'Rejetés' },
]

function statusStyle(status: string) {
  return ({
    PENDING: 'bg-gold/10 text-gold',
    ASSIGNED: 'bg-gold-dim/10 text-gold-dim',
    PROCESSING: 'bg-gold/10 text-gold',
    PARTIAL: 'bg-warning/10 text-warning',
    A_RECUPERER: 'bg-info/10 text-info',
    COMPLETED: 'bg-success/10 text-success',
    REJECTED: 'bg-danger/10 text-danger',
  } as Record<string, string>)[status] ?? 'bg-surface-highest text-text-muted'
}

function statusLabel(status: string) {
  return ({
    PENDING: 'Pending',
    ASSIGNED: 'Assigned',
    PROCESSING: 'Processing',
    PARTIAL: 'Partiel',
    A_RECUPERER: 'À Récupérer',
    COMPLETED: 'Completed',
    REJECTED: 'Rejected',
  } as Record<string, string>)[status] ?? status
}

type ConfirmAction = 'COMPLETED' | 'REJECTED' | 'PARTIAL' | 'A_RECUPERER'

export default function OrdersPage() {
  const [tab, setTab] = useState<Tab>('all')
  const [page, setPage] = useState(1)
  const router = useRouter()
  const [confirming, setConfirming] = useState<{ id: string; action: ConfirmAction; amountDzd?: string } | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [amountPaid, setAmountPaid] = useState('')
  const [validationCode, setValidationCode] = useState('')

  const { data, isLoading, refetch } = useOrders(tab === 'all' ? undefined : tab, page)
  const { data: analytics } = useAnalytics()
  const { mutate: patchStatus } = usePatchOrderStatus()

  const orders = data?.orders ?? []
  const total = data?.total ?? 0
  const pages = data?.pages ?? 1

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
            className={`pb-4 text-sm font-bold uppercase tracking-widest whitespace-nowrap transition-colors ${tab === t.key ? 'text-gold border-b-2 border-gold' : 'text-text-muted hover:text-text-primary'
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
                    {o.status === 'PARTIAL' ? (
                      <div>
                        <span className="line-through text-text-muted text-xs">
                          {parseFloat(o.transaction.amountDzd).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
                        </span>
                        {o.transaction.amountRemaining && (
                          <div className="text-warning text-[10px] font-bold mt-0.5">
                            Reste: {parseFloat(o.transaction.amountRemaining).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} DZD
                          </div>
                        )}
                      </div>
                    ) : (
                      parseFloat(o.transaction.amountDzd).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })
                    )}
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
                    <div className="flex justify-center gap-2">
                      {o.status === 'PENDING' && (
                        <button
                          onClick={() => patchStatus({ id: o.id, status: 'ASSIGNED' })}
                          className="px-3 py-1 text-[10px] font-black uppercase border border-gold/40 text-gold hover:bg-gold/10 transition-all"
                        >
                          Assign
                        </button>
                      )}
                      {o.status === 'ASSIGNED' && (
                        <button
                          onClick={() => patchStatus({ id: o.id, status: 'PROCESSING' })}
                          className="px-3 py-1 text-[10px] font-black uppercase border border-info/40 text-info hover:bg-info/10 transition-all"
                        >
                          Process
                        </button>
                      )}
                      {o.status === 'PROCESSING' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'COMPLETED' })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-success/40 text-success hover:bg-success/10 transition-all"
                          >
                            Complete
                          </button>
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'REJECTED' })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-danger/40 text-danger hover:bg-danger/10 transition-all"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'PARTIAL', amountDzd: o.transaction.amountDzd })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-warning/40 text-warning hover:bg-warning/10 transition-all"
                          >
                            Partiel
                          </button>
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'A_RECUPERER' })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-info/40 text-info hover:bg-info/10 transition-all"
                          >
                            À Récupérer
                          </button>
                        </div>
                      )}
                      {o.status === 'PARTIAL' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'COMPLETED' })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-success/40 text-success hover:bg-success/10 transition-all"
                          >
                            Soldé
                          </button>
                          <button
                            onClick={() => setConfirming({ id: o.id, action: 'PARTIAL', amountDzd: o.transaction.amountDzd })}
                            className="px-3 py-1 text-[10px] font-black uppercase border border-warning/40 text-warning hover:bg-warning/10 transition-all"
                          >
                            + Paiement
                          </button>
                        </div>
                      )}
                      {o.status === 'A_RECUPERER' && (
                        <button
                          onClick={() => setConfirming({ id: o.id, action: 'COMPLETED' })}
                          className="px-3 py-1 text-[10px] font-black uppercase border border-success/40 text-success hover:bg-success/10 transition-all"
                        >
                          Remis
                        </button>
                      )}
                      <button
                        onClick={() => router.push(`/desktop/orders/suivi/${o.id}`)}
                        className="px-3 py-1 text-[10px] font-black uppercase border border-text-muted/20 hover:border-gold hover:text-gold transition-all"
                      >
                        Suivi
                      </button>
                    </div>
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
            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1)
              .reduce<(number | '...')[]>((acc, p, i, arr) => {
                if (i > 0 && typeof arr[i - 1] === 'number' && (p as number) - (arr[i - 1] as number) > 1) acc.push('...')
                acc.push(p)
                return acc
              }, [])
              .map((p, i) => p === '...' ? (
                <span key={`ellipsis-${i}`} className="w-8 h-8 flex items-center justify-center text-[10px] text-text-muted">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 flex items-center justify-center border text-[10px] font-bold transition-colors ${page === p ? 'border-gold bg-gold/10 text-gold' : 'border-text-muted/10 hover:bg-surface-highest'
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

      {/* ── Modal Confirmation (hors du tableau) ───────────────────────── */}
      {confirming && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-surface-base w-full max-w-md border border-white/5 shadow-2xl">
            <div className="p-8">
              <div className="text-center mb-6">
                {confirming.action === 'COMPLETED' && (
                  <CheckCircle2 className="w-14 h-14 text-success mx-auto mb-4" />
                )}
                {confirming.action === 'REJECTED' && (
                  <XCircle className="w-14 h-14 text-danger mx-auto mb-4" />
                )}
                {confirming.action === 'PARTIAL' && (
                  <AlertTriangle className="w-14 h-14 text-warning mx-auto mb-4" />
                )}
                {confirming.action === 'A_RECUPERER' && (
                  <Info className="w-14 h-14 text-info mx-auto mb-4" />
                )}
                <h3 className="text-xl font-bold text-text-primary tracking-tight">
                  {confirming.action === 'COMPLETED' && 'Finaliser la transaction ?'}
                  {confirming.action === 'REJECTED' && 'Rejeter la transaction ?'}
                  {confirming.action === 'PARTIAL' && 'Paiement partiel'}
                  {confirming.action === 'A_RECUPERER' && 'Fonds disponibles'}
                </h3>
                <p className="text-text-muted text-sm mt-2">
                  {confirming.action === 'COMPLETED' && 'Cette action est irréversible. La transaction sera marquée comme soldée.'}
                  {confirming.action === 'REJECTED' && 'Le statut passera à REJETÉ. Indiquez la raison ci-dessous.'}
                  {confirming.action === 'PARTIAL' && 'Saisissez le montant reçu partiellement. Le solde restant sera calculé automatiquement.'}
                  {confirming.action === 'A_RECUPERER' && 'Le traitement est terminé. Les fonds sont disponibles et en attente de récupération par le client.'}
                </p>
              </div>

              {confirming.action === 'COMPLETED' && (orders.find(o => o.id === confirming.id) as any)?.requiresValidationCode && (
                <div className="mb-6">
                  <label className="text-[10px] uppercase font-bold text-text-muted block mb-2">Code de validation Telegram *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={validationCode}
                    onChange={e => setValidationCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full bg-surface-highest border border-surface-lowest focus:border-gold/50 outline-none px-4 py-3 text-sm font-mono text-text-primary transition-all text-center tracking-[0.5em]"
                    autoFocus
                  />
                </div>
              )}

              {confirming.action === 'REJECTED' && (
                <div className="mb-6">
                  <label className="text-[10px] uppercase font-bold text-text-muted block mb-2">Raison du rejet *</label>
                  <textarea
                    rows={3}
                    value={rejectionReason}
                    onChange={e => setRejectionReason(e.target.value)}
                    placeholder="Ex: Documents insuffisants, montant incorrect..."
                    className="w-full bg-surface-highest border border-surface-lowest focus:border-danger/50 outline-none px-4 py-3 text-sm font-mono text-text-primary resize-none transition-all"
                    autoFocus
                  />
                </div>
              )}

              {confirming.action === 'PARTIAL' && (
                <div className="mb-6">
                  <label className="text-[10px] uppercase font-bold text-text-muted block mb-2">Montant reçu (DZD) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountPaid}
                    onChange={e => setAmountPaid(e.target.value)}
                    placeholder={`Max: ${confirming.amountDzd ? parseFloat(confirming.amountDzd).toLocaleString('fr-DZ') : ''} DZD`}
                    className="w-full bg-surface-highest border border-surface-lowest focus:border-warning/50 outline-none px-4 py-3 text-sm font-mono text-text-primary transition-all"
                    autoFocus
                  />
                  {amountPaid && confirming.amountDzd && parseFloat(amountPaid) > 0 && parseFloat(amountPaid) < parseFloat(confirming.amountDzd) && (
                    <p className="text-warning text-[10px] font-bold mt-2">
                      Reste dû: {(parseFloat(confirming.amountDzd) - parseFloat(amountPaid)).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} DZD
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => { setConfirming(null); setRejectionReason(''); setAmountPaid(''); setValidationCode('') }}
                  className="flex-1 px-6 py-3 text-xs font-bold uppercase tracking-widest text-text-muted hover:text-text-primary transition-colors border border-surface-highest"
                >
                  Annuler
                </button>
                <button
                  disabled={
                    (confirming.action === 'REJECTED' && !rejectionReason.trim()) ||
                    (confirming.action === 'PARTIAL' && (
                      !amountPaid ||
                      parseFloat(amountPaid) <= 0 ||
                      parseFloat(amountPaid) >= parseFloat(confirming.amountDzd || '0')
                    )) ||
                    (confirming.action === 'COMPLETED' && (orders.find(o => o.id === confirming.id) as any)?.requiresValidationCode && validationCode.length < 5)
                  }
                  onClick={() => {
                    if (confirming.action === 'PARTIAL') {
                      patchStatus(
                        { id: confirming.id, status: 'PARTIAL', amountPaid: parseFloat(amountPaid) },
                        { onSuccess: () => { setConfirming(null); setAmountPaid('') } }
                      )
                    } else {
                      patchStatus({
                        id: confirming.id,
                        status: confirming.action,
                        ...(confirming.action === 'REJECTED' && { rejectionReason: rejectionReason.trim() }),
                        ...(confirming.action === 'COMPLETED' && { validationCode: validationCode.trim() })
                      })
                      setConfirming(null)
                      setRejectionReason('')
                      setValidationCode('')
                    }
                  }}
                  className={`flex-1 px-6 py-3 text-xs font-bold uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${confirming.action === 'COMPLETED' ? 'bg-success text-[#001A0D]'
                      : confirming.action === 'REJECTED' ? 'bg-danger text-white'
                        : confirming.action === 'PARTIAL' ? 'bg-warning text-[#251A00]'
                          : 'bg-info text-white'
                    }`}
                >
                  {confirming.action === 'COMPLETED' && 'Confirmer'}
                  {confirming.action === 'REJECTED' && 'Rejeter'}
                  {confirming.action === 'PARTIAL' && 'Enregistrer'}
                  {confirming.action === 'A_RECUPERER' && 'Confirmer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
