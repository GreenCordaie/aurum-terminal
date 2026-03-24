'use client'

import { useState } from 'react'
import { ChevronLeft, Loader2 } from 'lucide-react'
import type { StepProps } from './types'
import { WALLET_CFG, getApplicableRate } from './types'

interface RecapProps extends StepProps {
  onSubmit: () => Promise<void>
}

export function StepRecap({ state, onBack, onSubmit }: RecapProps) {
  const [loading, setLoading] = useState(false)

  const cfg      = state.wallet ? WALLET_CFG[state.wallet] : null
  const currency = cfg?.currency ?? ''
  const rate     = getApplicableRate(state, currency, state.operation)
  const dzd      = parseFloat(state.montant || '0') * rate
  const isCustom = !!(state.customRate && state.customRate.currency === currency)

  async function handleConfirm() {
    setLoading(true)
    await onSubmit()
    setLoading(false)
  }

  const rows: [string, string][] = [
    ['Opération',    state.operation === 'ACHAT' ? "Achat d'actifs" : "Vente d'actifs"],
    ['Portefeuille', cfg?.label ?? '—'],
    ...(state.method ? [['Méthode', state.method === 'INTERNAL' ? 'Interne' : state.method] as [string, string]] : []),
    ['Montant',      `${state.montant} ${currency}`],
    ['Équivalent',   `${dzd.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} DZD`],
    ['Taux',         `${rate.toFixed(2)} DZD/${currency}${isCustom ? ' ★' : ''}`],
    ['Nom',          `${state.client.prenom} ${state.client.nom}`],
    ['Téléphone',    state.client.telephone],
    ...(state.client.iban          ? [['IBAN', state.client.iban] as [string, string]] : []),
    ...(state.client.adresseWallet ? [['Adresse', state.client.adresseWallet] as [string, string]] : []),
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-surface-base rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-text-muted" />
        </button>
        <div>
          <h2 className="font-extrabold text-xl tracking-tight uppercase text-text-primary">
            Récapitulatif
          </h2>
          <p className="text-text-muted text-xs">Vérifiez avant de confirmer</p>
        </div>
      </div>

      <div className="bg-surface-base divide-y divide-surface-highest">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between items-center px-4 py-3 gap-3">
            <span className="text-xs text-text-muted shrink-0">{k}</span>
            <span className="text-xs font-mono font-bold text-text-primary text-right break-all">{v}</span>
          </div>
        ))}
      </div>

      <div className="bg-gold/5 border-l-2 border-gold p-4">
        <p className="text-xs text-text-muted leading-relaxed">
          En validant, vous confirmez l'exactitude de ces informations et acceptez les conditions de la transaction.
        </p>
      </div>

      <button
        onClick={handleConfirm}
        disabled={loading}
        className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {loading
          ? <><Loader2 size={16} className="animate-spin" /> Enregistrement…</>
          : 'Confirmer ma transaction'
        }
      </button>
    </div>
  )
}
