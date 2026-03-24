'use client'

import { useState } from 'react'
import { ChevronLeft, Copy, Check } from 'lucide-react'
import type { StepProps, WalletType } from './types'
import { WALLET_CFG } from './types'

// TODO: fetch from /api/wallets/exchange-accounts
const EXCHANGE_ACCOUNTS: Record<WalletType, { label: string; value: string }[]> = {
  ESPECE_USD:   [{ label: 'Instructions',  value: 'Présentez-vous à la caisse avec vos billets USD' }],
  ESPECE_EUR:   [{ label: 'Instructions',  value: 'Présentez-vous à la caisse avec vos billets EUR' }],
  ESPECE_CAD:   [{ label: 'Instructions',  value: 'Présentez-vous à la caisse avec vos billets CAD' }],
  EUR_VIREMENT: [
    { label: 'IBAN',         value: 'FR76 3000 6000 0112 3456 7890 189' },
    { label: 'BIC / SWIFT',  value: 'BNPAFRPPXXX'                        },
    { label: 'Bénéficiaire', value: 'AURUM EXCHANGE SARL'                },
  ],
  REDOTPAY: [
    { label: 'ID Redotpay',   value: 'aurum_exchange' },
    { label: 'Adresse TRC20', value: 'TKrXxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
  ],
  BINANCE: [
    { label: 'UID Binance',  value: '123456789'                          },
    { label: 'Adresse BEP20', value: '0xf39Fd6e51aad88F6F4ce6aB8827279c' },
  ],
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <div className="bg-surface-base p-4">
      <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1.5">{label}</p>
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-sm text-text-primary break-all leading-relaxed">{value}</span>
        <button
          onClick={copy}
          className="shrink-0 p-1.5 hover:bg-surface-highest rounded transition-colors mt-0.5"
        >
          {copied
            ? <Check size={14} className="text-success" />
            : <Copy size={14} className="text-text-muted hover:text-gold" />
          }
        </button>
      </div>
    </div>
  )
}

export function StepCompte({ state, onNext, onBack }: StepProps) {
  const cfg      = state.wallet ? WALLET_CFG[state.wallet] : null
  const accounts = state.wallet ? (EXCHANGE_ACCOUNTS[state.wallet] ?? []) : []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-surface-base rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-text-muted" />
        </button>
        <div>
          <h2 className="font-extrabold text-xl tracking-tight uppercase text-text-primary">
            Compte de dépôt
          </h2>
          <p className="text-text-muted text-xs">Envoyez vos fonds à cette adresse</p>
        </div>
      </div>

      {/* Wallet badge */}
      <div className="bg-surface-base p-4 border-l-2 border-gold flex items-center justify-between">
        <span className="text-[10px] text-text-muted uppercase tracking-widest">Portefeuille cible</span>
        <span className={`font-bold text-sm ${cfg?.color}`}>{cfg?.label} · {cfg?.currency}</span>
      </div>

      {/* Account details */}
      <div className="space-y-2">
        {accounts.map(acc => (
          <CopyField key={acc.label} label={acc.label} value={acc.value} />
        ))}
      </div>

      {/* Warning */}
      <div className="bg-danger/5 border-l-2 border-danger p-4">
        <p className="text-xs text-danger/80 leading-relaxed">
          Envoyez <strong>uniquement le montant exact</strong> indiqué. Tout écart annulera automatiquement la transaction.
        </p>
      </div>

      <button
        onClick={onNext}
        className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 hover:brightness-110 active:scale-[0.98] transition-all"
      >
        J'ai envoyé les fonds →
      </button>
    </div>
  )
}
