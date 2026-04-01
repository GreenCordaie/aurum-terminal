'use client'

import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, CheckCircle, TrendingUp, TrendingDown,
  Phone, CreditCard, Copy, Check, Plus, Clock, ArrowDownLeft, Loader2, QrCode
} from 'lucide-react'
import { useState } from 'react'
import { useClient } from '@/lib/hooks'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

function resolveUrl(url: string): string {
  if (url.startsWith('http')) return url
  return `${API_URL}${url}`
}

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
  COMPLETED:  { label: 'Soldé',      cls: 'text-success bg-success/10' },
  PENDING:    { label: 'En attente', cls: 'text-gold bg-gold/10'       },
  PROCESSING: { label: 'En cours',   cls: 'text-gold bg-gold/10'       },
  ASSIGNED:   { label: 'Assigné',    cls: 'text-gold bg-gold/10'       },
  REJECTED:   { label: 'Annulé',     cls: 'text-danger bg-danger/10'   },
}

export default function ClientDetailPage() {
  const { id }  = useParams<{ id: string }>()
  const router  = useRouter()
  const [copied, setCopied] = useState<string | null>(null)

  const { data, isLoading } = useClient(id ?? null)
  const client = data?.client

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 size={28} className="text-gold animate-spin" />
      </div>
    )
  }

  if (!client) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-text-muted px-5">
        <p className="text-sm">Client introuvable.</p>
        <button onClick={() => router.back()} className="mt-4 text-gold text-sm">← Retour</button>
      </div>
    )
  }

  const initials  = client.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const nonZero   = (client.balances ?? []).filter(b => parseFloat(b.balance) !== 0)
  const hasCustom = (client.customRates ?? []).length > 0
  const customRate = client.customRates?.[0]

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Fiche Client</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

        {/* Identity card */}
        <div className="bg-surface-low rounded-xl p-5 flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-surface-highest border border-gold/10 flex items-center justify-center flex-shrink-0">
            <span className="text-lg font-black text-gold-dim">{initials}</span>
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-text-primary">{client.fullName}</h2>
            <p className="font-mono text-sm text-text-muted">{client.phone ?? '—'}</p>
            <div className="flex gap-1.5 mt-1.5 flex-wrap">
              {client.isActive && (
                <span className="flex items-center gap-1 bg-success/10 px-2 py-0.5 rounded-full border border-success/20">
                  <CheckCircle size={9} className="text-success" />
                  <span className="text-[9px] font-bold text-success uppercase tracking-wider">Actif</span>
                </span>
              )}
              {hasCustom && customRate && (
                <span className="bg-warning/10 border border-warning/20 text-warning text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Taux {customRate.buyRate ?? '?'} DZD
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Contact / ID */}
        <div className="bg-surface-low rounded-xl p-4 space-y-3">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Coordonnées</p>
          {client.idNumber && (
            <div className="flex items-center gap-3">
              <CreditCard size={14} className="text-gold-dim flex-shrink-0" />
              <div className="flex-1">
                <p className="text-[9px] text-text-muted uppercase tracking-widest">Pièce d'identité</p>
                <p className="font-mono text-sm text-text-primary">{client.idNumber}</p>
              </div>
            </div>
          )}
          {client.phone && (
            <div className="flex items-center gap-3 bg-surface-highest rounded-lg px-3 py-2.5">
              <Phone size={14} className="text-gold-dim flex-shrink-0" />
              <div className="flex-1">
                <p className="text-[9px] text-text-muted uppercase tracking-widest">Téléphone</p>
                <p className="font-mono text-sm text-text-primary">{client.phone}</p>
              </div>
              <button onClick={() => copy(client.phone!, 'phone')} className="text-text-muted hover:text-gold transition-colors ml-2">
                {copied === 'phone' ? <Check size={13} className="text-success" /> : <Copy size={13} />}
              </button>
            </div>
          )}
        </div>

        {/* QR Code client */}
        {client.qrCodeUrl && (
          <div className="bg-surface-low rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <QrCode size={13} className="text-gold-dim" />
              <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">QR Code de réception</p>
            </div>
            <div className="flex justify-center">
              <div className="bg-white p-3 rounded-xl shadow-inner">
                <img
                  src={resolveUrl(client.qrCodeUrl)}
                  alt="QR Code client"
                  className="w-48 h-48 object-contain rounded-lg"
                />
              </div>
            </div>
            <p className="text-[10px] text-text-muted text-center">
              Scannez pour envoyer des fonds à ce client
            </p>
          </div>
        )}

        {/* Balances */}
        {nonZero.length > 0 && (
          <div className="bg-surface-low rounded-xl p-4 space-y-3">
            <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Soldes en cours</p>
            {nonZero.map(b => {
              const v        = parseFloat(b.balance)
              const positive = v > 0
              const Icon     = positive ? TrendingDown : TrendingUp
              const cls      = positive ? 'text-warning' : 'text-success'
              const lbl      = positive ? 'Doit' : 'Crédit'
              return (
                <div key={b.currency} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon size={13} className={cls} />
                    <span className="text-sm text-text-muted">{lbl} · {b.currency}</span>
                  </div>
                  <span className={`font-mono text-base font-bold ${cls}`}>
                    {v < 0 ? '+' : ''}{Math.abs(v).toLocaleString('fr-DZ')} {b.currency}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {/* Transaction history */}
        {(client.transactions ?? []).length > 0 && (
          <div>
            <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3">
              Historique ({client.transactions!.length})
            </p>
            <div className="space-y-2">
              {client.transactions!.map(tx => {
                const st = STATUS_CFG[(tx as any).status ?? 'PENDING'] ?? STATUS_CFG['PENDING']
                return (
                  <div key={tx.reference} className="bg-surface-low rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-surface-highest flex items-center justify-center">
                        <ArrowDownLeft size={14} className="text-success" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-text-primary">{tx.type}</p>
                        <p className="font-mono text-[10px] text-text-muted">{tx.reference}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-text-primary">
                        {parseFloat(tx.amountNative).toLocaleString('fr-DZ')} {tx.currency}
                      </p>
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-[10px] text-text-muted">
          <Clock size={10} />
          <span>Membre depuis {new Date(client.createdAt).toLocaleDateString('fr-FR')}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-6 pt-3 border-t border-surface-base space-y-2">
        <button
          onClick={() => router.push('/mobile/transaction/nouveau')}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-3.5 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <Plus size={15} strokeWidth={2.5} />
          Nouvelle Transaction
        </button>
      </div>
    </div>
  )
}
