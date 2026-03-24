'use client'

import { useEffect, useState } from 'react'
import { CheckCircle, Clock, Loader2 } from 'lucide-react'
import type { StepProps, OrderStatus } from './types'

const TIMELINE: { key: OrderStatus; label: string; sub: string; color: string }[] = [
  { key: 'PENDING',    label: 'Demande enregistrée',  sub: 'Votre transaction est en file d\'attente',  color: 'text-gold'     },
  { key: 'PROCESSING', label: 'En cours de traitement', sub: 'Un agent traite votre transaction',        color: 'text-gold-dim' },
  { key: 'COMPLETED',  label: 'Transaction complétée', sub: 'Fonds transférés avec succès',              color: 'text-success'  },
]

export function StepConfirmation({ state }: StepProps) {
  const isAchat = state.operation === 'ACHAT'
  const [status, setStatus] = useState<OrderStatus>(state.orderStatus ?? 'PENDING')

  // VENTE — polling simulé (TODO: remplacer par GET /api/orders/:ref/status toutes les 5s)
  useEffect(() => {
    if (!isAchat) {
      const t1 = setTimeout(() => setStatus('PROCESSING'), 10000)
      const t2 = setTimeout(() => setStatus('COMPLETED'),  25000)
      return () => { clearTimeout(t1); clearTimeout(t2) }
    }
  }, [isAchat])

  // ── ACHAT: queue number ──────────────────────────────────────────────────
  if (isAchat) {
    return (
      <div className="flex flex-col items-center text-center gap-6 py-6">
        <div className="w-20 h-20 rounded-full bg-success/10 border border-success/20 flex items-center justify-center">
          <CheckCircle size={40} className="text-success" />
        </div>
        <div>
          <h2 className="font-black text-2xl text-success">Transaction enregistrée</h2>
          <p className="text-text-muted text-sm mt-1">Votre demande est en cours de traitement</p>
        </div>

        {/* Numéro d'attente */}
        <div className="w-full bg-surface-base p-6 text-center border-b-2 border-gold">
          <p className="text-[10px] text-text-muted uppercase tracking-[0.25em] mb-3">Numéro d'attente</p>
          <p className="font-mono text-7xl font-black text-gold tracking-tighter">{state.queueNumber}</p>
          <p className="text-[10px] text-text-muted mt-3 font-mono">{state.orderRef}</p>
        </div>

        <div className="w-full bg-gold/5 border-l-2 border-gold p-4 text-left">
          <p className="text-sm font-bold text-gold mb-1">Passez à la caisse</p>
          <p className="text-xs text-text-muted leading-relaxed">
            Présentez ce numéro à l'agent. Vous serez appelé dès que votre tour arrive.
          </p>
        </div>

        <p className="text-[10px] text-text-muted/50 mt-2">Vous pouvez fermer cette page.</p>
      </div>
    )
  }

  // ── VENTE: real-time status ──────────────────────────────────────────────
  const currentIdx = TIMELINE.findIndex(s => s.key === status)

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-4">
          {status === 'COMPLETED'
            ? <CheckCircle size={32} className="text-success" />
            : <Clock size={32} className="text-gold animate-pulse" />
          }
        </div>
        <h2 className="font-black text-xl text-text-primary">Suivi en temps réel</h2>
        <p className="text-text-muted text-xs mt-1 font-mono">{state.orderRef}</p>
      </div>

      {/* Timeline */}
      <div className="space-y-1">
        {TIMELINE.map((s, i) => {
          const isDone    = i < currentIdx
          const isCurrent = i === currentIdx
          return (
            <div
              key={s.key}
              className={`flex items-start gap-4 p-4 transition-all ${isCurrent ? 'bg-surface-base border-l-2 border-gold' : ''}`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {isDone    && <CheckCircle size={18} className="text-success" />}
                {isCurrent && <Loader2 size={18} className={`${s.color} animate-spin`} />}
                {!isDone && !isCurrent && (
                  <div className="w-[18px] h-[18px] rounded-full border-2 border-surface-highest" />
                )}
              </div>
              <div>
                <p className={`text-sm font-bold transition-colors ${
                  isCurrent ? s.color : isDone ? 'text-success' : 'text-text-muted/40'
                }`}>
                  {s.label}
                </p>
                <p className="text-xs text-text-muted">{s.sub}</p>
              </div>
            </div>
          )
        })}
      </div>

      {status === 'COMPLETED' ? (
        <div className="bg-success/5 border-l-2 border-success p-4">
          <p className="text-sm font-bold text-success">Transaction complétée !</p>
          <p className="text-xs text-text-muted mt-1">Les fonds ont été traités. Vous pouvez fermer cette page.</p>
        </div>
      ) : (
        <p className="text-[10px] text-text-muted text-center font-mono">
          Mise à jour automatique · Ne fermez pas cette page
        </p>
      )}
    </div>
  )
}
