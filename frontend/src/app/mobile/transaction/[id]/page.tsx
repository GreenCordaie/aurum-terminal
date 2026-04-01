'use client'

import { useParams, useRouter } from 'next/navigation'
import {
  X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight,
  CheckCircle, Clock, AlertCircle, Printer, Share2, Loader2, AlertTriangle, Info
} from 'lucide-react'
import { useOrder } from '@/lib/hooks'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const config = ({
    COMPLETED:   { label: 'Soldé',             cls: 'bg-success/20 text-success border-success/30',       Icon: CheckCircle   },
    PENDING:     { label: 'En attente',         cls: 'bg-warning/20 text-warning border-warning/30',       Icon: Clock         },
    ASSIGNED:    { label: 'Assigné',            cls: 'bg-gold/20 text-gold border-gold/30',                Icon: Clock         },
    PROCESSING:  { label: 'En cours',           cls: 'bg-blue-500/20 text-blue-400 border-blue-500/30',   Icon: Clock         },
    PARTIAL:     { label: 'Paiement partiel',   cls: 'bg-warning/20 text-warning border-warning/30',      Icon: AlertTriangle },
    A_RECUPERER: { label: 'À récupérer',        cls: 'bg-info/20 text-info border-info/30',               Icon: Info          },
    REJECTED:    { label: 'Rejeté',             cls: 'bg-danger/20 text-danger border-danger/30',         Icon: X             },
    CANCELLED:   { label: 'Annulé',             cls: 'bg-danger/20 text-danger border-danger/30',         Icon: X             },
  } as Record<string, { label: string; cls: string; Icon: React.ElementType }>)[status]
    ?? { label: status, cls: 'bg-surface-highest text-text-muted border-surface-highest', Icon: Clock }

  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${config.cls}`}>
      <config.Icon size={12} />
      <span>{config.label}</span>
    </div>
  )
}

function ProgressTimeline({ status }: { status: string }) {
  const isRejected = status === 'REJECTED' || status === 'CANCELLED'
  const steps = [
    { id: 'PENDING',    label: 'Création',    active: true },
    { id: 'ASSIGNED',   label: 'Attribution', active: ['ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED'].includes(status) },
    { id: 'PROCESSING', label: 'Traitement',  active: ['PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED'].includes(status) },
    { id: 'COMPLETED',  label: isRejected ? 'Rejeté' : 'Finalisé', active: status === 'COMPLETED' || isRejected },
  ]

  return (
    <div className="py-6 px-2">
      <div className="flex items-center justify-between relative max-w-sm mx-auto">
        <div className="absolute left-0 top-[14px] right-0 h-0.5 bg-surface-highest -z-0" />
        <div
          className="absolute left-0 top-[14px] h-0.5 bg-gold transition-all duration-700 -z-0"
          style={{ width: `${(steps.filter(s => s.active).length - 1) / (steps.length - 1) * 100}%` }}
        />

        {steps.map((s, i) => (
          <div key={i} className="flex flex-col items-center gap-2 relative z-10">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ${s.active ? 'bg-gold text-[#251A00] shadow-[0_0_15px_rgba(212,175,55,0.4)]' : 'bg-surface-base border border-surface-highest text-text-muted'
              }`}>
              {s.active ? <CheckCircle size={16} /> : <div className="w-1.5 h-1.5 rounded-full bg-text-muted" />}
            </div>
            <span className={`text-[9px] font-bold uppercase tracking-tighter ${s.active ? 'text-text-primary' : 'text-text-muted'}`}>
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page Component ───────────────────────────────────────────────────────────
export default function TransactionTrackingPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const { data, isLoading } = useOrder(id ?? null, {
    refetchInterval: (query: any) => {
      const d = query.state.data as any
      const status = d?.order?.status
      return (status === 'COMPLETED' || status === 'REJECTED') ? false : 3000
    }
  })

  const order = data?.order

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100dvh-3.5rem)]">
        <Loader2 size={28} className="text-gold animate-spin" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100dvh-3.5rem)] p-8 text-center">
        <AlertCircle size={48} className="text-danger mb-4" />
        <h2 className="text-xl font-bold mb-2 uppercase">Transaction Introuvable</h2>
        <p className="text-text-muted text-sm mb-6">La référence spécifiée ne correspond à aucun ordre actif.</p>
        <button onClick={() => router.back()} className="btn-primary w-full">Retour</button>
      </div>
    )
  }

  const tx = order.transaction

  return (
    <nav className="min-h-[calc(100dvh-3.5rem)] bg-surface-lowest flex flex-col">
      {/* Header compact */}
      <div className="px-5 py-4 border-b border-surface-base bg-surface-base/50 backdrop-blur-md sticky top-0 z-50 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-gold/10 flex items-center justify-center rounded-sm">
            {tx.type === 'VENTE' ? <ArrowDownLeft size={16} className="text-gold" /> : <ArrowUpRight size={16} className="text-gold" />}
          </div>
          <div>
            <h1 className="text-xs font-black uppercase tracking-tight">Détail Transaction</h1>
            <p className="font-mono text-[9px] text-text-muted">#{order.reference}</p>
          </div>
        </div>
        <button onClick={() => router.back()} className="p-2 text-text-muted hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Contenu scrollable */}
      <main className="flex-1 overflow-y-auto px-5 py-4 space-y-5 print:hidden">

        {/* Timeline horizontale premium */}
        <ProgressTimeline status={order.status} />

        {/* Montant + statut */}
        <section className="text-center space-y-4 py-4 pt-0">
          <div className="flex justify-center mb-2">
            <StatusBadge status={order.status} />
          </div>
          <div>
            <p className="text-text-muted text-[10px] uppercase tracking-[0.2em] mb-2">Montant de la transaction</p>
            <div className="font-mono text-5xl font-bold text-white tracking-tighter">
              {parseFloat(tx.amountNative).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
              <span className="text-xl ml-2 text-gold-light">{tx.currency}</span>
            </div>
            <div className="flex items-center justify-center gap-2 mt-2">
              <div className="h-px w-8 bg-surface-highest" />
              <p className="font-mono text-sm text-text-muted font-medium">
                {parseFloat(tx.amountDzd).toLocaleString('fr-DZ')} DZD
              </p>
              <div className="h-px w-8 bg-surface-highest" />
            </div>
          </div>
        </section>

        {/* Info client */}
        <div className="bg-surface-base p-5 rounded-xl border-l-2 border-gold">
          <h3 className="text-label-xs text-text-muted uppercase tracking-widest mb-3">
            Informations Client
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Nom</span>
              <span className="text-text-primary font-semibold text-sm">{order.client?.fullName ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Téléphone</span>
              <span className="font-mono text-sm text-text-primary">{order.client?.phone ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Référence</span>
              <span className="font-mono text-sm text-gold-dim">{order.reference}</span>
            </div>
            {tx.rateApplied && (
              <div className="flex justify-between">
                <span className="text-text-muted text-sm">Taux appliqué</span>
                <span className="font-mono text-sm text-text-primary">{tx.rateApplied} DZD</span>
              </div>
            )}
          </div>
        </div>

        {/* Paiement */}
        <div className="bg-surface-base p-5 rounded-xl">
          <h3 className="text-label-xs text-text-muted uppercase tracking-widest mb-3">
            Détail Financier
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Montant natif</span>
              <span className="font-mono font-bold text-sm">
                {parseFloat(tx.amountNative).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} {tx.currency}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Équivalent DZD</span>
              <span className="font-mono font-bold text-sm text-success">
                {parseFloat(tx.amountDzd).toLocaleString('fr-DZ')} DZD
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Type</span>
              <span className="font-mono text-sm text-text-primary">{tx.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Assigné à</span>
              <span className="font-mono text-sm text-text-primary">{order.assignedTo?.username ?? '—'}</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer actions */}
      <div className="bg-surface-base p-5 rounded-t-2xl shadow-[0px_-8px_32px_rgba(0,0,0,0.6)] space-y-3 print:hidden sticky bottom-0">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => window.print()}
            className="btn-secondary flex items-center justify-center gap-2 py-3"
          >
            <Printer size={16} />
            <span className="text-xs">Reçu</span>
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: 'Transaction Aurum',
                  text: `Suivi transaction Aurum #${order.reference}`,
                  url: window.location.href,
                })
              }
            }}
            className="btn-secondary flex items-center justify-center gap-2 py-3"
          >
            <Share2 size={16} />
            <span className="text-xs">Partager</span>
          </button>
        </div>
        <button onClick={() => router.push('/mobile/dashboard')} className="btn-primary w-full">
          Fermer
        </button>
      </div>

      {/* Hidden Receipt for Printing */}
      <div className="hidden print:block receipt-container">
        <div className="text-center mb-8">
          <h1 className="text-xl font-black uppercase">AURUM TERMINAL</h1>
          <p className="text-[10px] uppercase font-bold tracking-widest mt-1">Reçu Mobile</p>
          <div className="border-b-2 border-black/10 my-4" />
        </div>

        <div className="space-y-4">
          <div className="flex justify-between text-xs">
            <span className="font-bold uppercase italic">Référence</span>
            <span className="font-mono">#{order.reference}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="font-bold uppercase italic">Type</span>
            <span className="font-mono">{order.transaction.type === 'VENTE' ? 'ACHAT CLIENT' : 'VENTE CLIENT'}</span>
          </div>

          <div className="border-t border-dashed border-black/20 my-4 pt-4" />

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-bold uppercase">Montant</span>
              <span className="font-mono font-black">{parseFloat(order.transaction.amountNative).toFixed(2)} {order.transaction.currency}</span>
            </div>
            <div className="flex justify-between text-lg font-black pt-2">
              <span className="uppercase italic">Total DZD</span>
              <span className="font-mono">{parseFloat(order.transaction.amountDzd).toLocaleString()} DZD</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
