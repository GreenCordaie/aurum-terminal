'use client'

import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { StepProps } from './types'
import { WALLET_CFG, getApplicableRate } from './types'

export function StepMontant({ state, update, onNext, onBack }: StepProps) {
  const [value, setValue] = useState(state.montant)

  const cfg      = state.wallet ? WALLET_CFG[state.wallet] : null
  const currency = cfg?.currency ?? 'USD'
  const rate     = getApplicableRate(state, currency, state.operation)
  const isCustom = !!(state.customRate && state.customRate.currency === currency)
  const amount   = parseFloat(value || '0')
  const dzd      = amount * rate
  const isValid  = amount > 0

  function handleNext() {
    if (!isValid) return
    update({ montant: value })
    onNext()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-surface-base rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-text-muted" />
        </button>
        <div>
          <h2 className="font-extrabold text-xl tracking-tight uppercase text-text-primary">Montant</h2>
          <p className="text-text-muted text-xs">
            {state.operation === 'ACHAT' ? 'Montant à acheter' : 'Montant à vendre'}
          </p>
        </div>
      </div>

      {/* Taux */}
      <div className={`bg-surface-base p-4 border-l-2 ${isCustom ? 'border-success' : 'border-gold'} flex justify-between items-center`}>
        <div>
          <span className="text-[10px] text-text-muted uppercase tracking-widest block">
            Taux {state.operation === 'ACHAT' ? 'de vente' : "d'achat"}
          </span>
          {isCustom && (
            <span className="text-[9px] font-bold text-success uppercase tracking-wider">
              Taux personnalisé
            </span>
          )}
        </div>
        <span className={`font-mono text-sm font-bold ${isCustom ? 'text-success' : 'text-gold'}`}>
          {rate.toFixed(2)} DZD / {currency}
        </span>
      </div>

      {/* Input */}
      <div>
        <label className="block text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2">
          Montant ({currency})
        </label>
        <div className="relative">
          <input
            type="number"
            inputMode="decimal"
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder="0.00"
            autoFocus
            className="w-full bg-surface-base border-b-2 border-surface-highest focus:border-gold px-4 py-4 font-mono text-3xl text-text-primary outline-none transition-colors placeholder:text-text-muted/30"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-text-muted font-bold">
            {currency}
          </span>
        </div>
      </div>

      {/* Équivalent DZD */}
      {isValid && (
        <div className="bg-surface-base p-5 text-center">
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Équivalent DZD</p>
          <p className="font-mono text-2xl font-bold text-text-primary">
            {dzd.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
            <span className="text-sm text-text-muted ml-2">DZD</span>
          </p>
        </div>
      )}

      <button
        onClick={handleNext}
        disabled={!isValid}
        className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Continuer
      </button>
    </div>
  )
}
