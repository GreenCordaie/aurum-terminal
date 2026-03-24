'use client'

import { useParams, useRouter } from 'next/navigation'
import {
  X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight,
  CheckCircle, Clock, AlertCircle, Printer, Share2
} from 'lucide-react'

// ─── Mock transaction ─────────────────────────────────────────────────────────
const MOCK_TRANSACTION = {
  id: 'txn-001',
  reference: 'TXN-20250324-A1B',
  type: 'ACHAT' as const,
  status: 'COMPLETED' as const,
  currency: 'USDT',
  amountNative: '500.00',
  amountDzd: '122500.00',
  amountPaid: '122500.00',
  amountRemaining: '0.00',
  rateApplied: '245.00',
  wallet: 'BINANCE',
  account: 'Binance Principal',
  client: { fullName: 'Ali Hassan', phone: '+213 555 01 02 03' },
  notes: 'Virement prioritaire',
  createdAt: '2025-03-24T14:32:00Z',
  timeline: [
    { label: 'Transaction créée',    time: '14:32:05', done: true  },
    { label: 'Paiement reçu',        time: '14:33:12', done: true  },
    { label: 'Fonds libérés',        time: '14:35:00', done: true  },
  ],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const config = {
    COMPLETED:        { label: 'Soldé',       cls: 'badge-success',  Icon: CheckCircle },
    PENDING:          { label: 'En attente',  cls: 'badge-pending',  Icon: Clock       },
    PARTIAL:          { label: 'Partiel',     cls: 'badge-partial',  Icon: AlertCircle },
    CANCELLED:        { label: 'Annulé',      cls: 'badge-danger',   Icon: X           },
    PAID_PROCESSING:  { label: 'En cours',    cls: 'badge-pending',  Icon: Clock       },
  }[status] ?? { label: status, cls: 'badge-pending', Icon: Clock }

  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full badge ${config.cls}`}>
      <config.Icon size={10} />
      <span>{config.label}</span>
    </div>
  )
}

function TypeIcon({ type }: { type: string }) {
  if (type === 'ACHAT')    return <ArrowDownLeft  size={20} className="text-success" />
  if (type === 'VENTE')    return <ArrowUpRight   size={20} className="text-danger"  />
  return                          <ArrowLeftRight size={20} className="text-gold-light" />
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function TransactionDetailPage() {
  const router = useRouter()
  const params = useParams()
  const tx     = MOCK_TRANSACTION  // TODO: fetch par params.id

  const isPaid = new Number(tx.amountRemaining).valueOf() === 0

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 bg-surface-lowest sticky top-14 z-10">
        <div className="flex items-center gap-2">
          <TypeIcon type={tx.type} />
          <h1 className="font-headline font-bold text-base tracking-tight">
            Détail Transaction
          </h1>
        </div>
        <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

        {/* Montant + statut */}
        <section className="text-center space-y-3 py-4">
          <StatusBadge status={tx.status} />
          <div>
            <p className="text-text-muted text-xs uppercase tracking-widest mb-1">Montant Total</p>
            <div className="font-mono text-5xl font-bold text-gold tracking-tighter">
              {tx.amountNative}
              <span className="text-2xl ml-2 text-text-secondary">{tx.currency}</span>
            </div>
            <p className="font-mono text-sm text-text-muted mt-1">
              = {parseFloat(tx.amountDzd).toLocaleString('fr-DZ')} DZD
            </p>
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
              <span className="text-text-primary font-semibold text-sm">{tx.client.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Téléphone</span>
              <span className="font-mono text-sm text-text-primary">{tx.client.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Référence</span>
              <span className="font-mono text-sm text-gold-dim">{tx.reference}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Taux appliqué</span>
              <span className="font-mono text-sm text-text-primary">{tx.rateApplied} DZD</span>
            </div>
          </div>
        </div>

        {/* Paiement */}
        <div className="bg-surface-base p-5 rounded-xl">
          <h3 className="text-label-xs text-text-muted uppercase tracking-widest mb-3">
            État du Paiement
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Total DZD</span>
              <span className="font-mono font-bold text-sm">
                {parseFloat(tx.amountDzd).toLocaleString('fr-DZ')} DZD
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-sm">Versé</span>
              <span className="font-mono font-bold text-sm text-success">
                {parseFloat(tx.amountPaid).toLocaleString('fr-DZ')} DZD
              </span>
            </div>
            {!isPaid && (
              <div className="flex justify-between pt-2 border-t border-surface-high">
                <span className="text-text-muted text-sm font-bold">Reste dû</span>
                <span className="font-mono font-bold text-sm text-warning">
                  {parseFloat(tx.amountRemaining).toLocaleString('fr-DZ')} DZD
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-surface-base p-5 rounded-xl">
          <h3 className="text-label-xs text-text-muted uppercase tracking-widest mb-5">
            Timeline
          </h3>
          <div className="space-y-5 relative">
            {/* Ligne verticale */}
            <div className="absolute left-[11px] top-2 bottom-2 w-px bg-surface-highest" />

            {tx.timeline.map((item, i) => (
              <div key={i} className="flex gap-4 relative">
                <div className={`z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                  item.done ? 'bg-success/20' : 'bg-surface-highest'
                }`}>
                  {item.done
                    ? <CheckCircle size={12} className="text-success" />
                    : <Clock       size={12} className="text-text-muted" />
                  }
                </div>
                <div className="-mt-0.5">
                  <p className={`text-sm font-semibold ${item.done ? 'text-text-primary' : 'text-text-muted'}`}>
                    {item.label}
                  </p>
                  <p className="font-mono text-xs text-text-muted">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Note */}
        {tx.notes && (
          <div className="bg-surface-low p-4 rounded-xl">
            <p className="text-label-xs text-text-muted uppercase tracking-widest mb-2">
              Note interne
            </p>
            <p className="text-sm text-text-secondary italic leading-relaxed">
              "{tx.notes}"
            </p>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="bg-surface-base p-5 rounded-t-2xl shadow-[0px_-8px_32px_rgba(0,0,0,0.6)] space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-secondary flex items-center justify-center gap-2 py-3">
            <Printer size={16} />
            <span className="text-xs">Reçu</span>
          </button>
          <button className="btn-secondary flex items-center justify-center gap-2 py-3">
            <Share2 size={16} />
            <span className="text-xs">Partager</span>
          </button>
        </div>
        <button
          onClick={() => router.back()}
          className="btn-primary w-full"
        >
          Fermer
        </button>
      </div>
    </div>
  )
}
