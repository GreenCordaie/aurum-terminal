'use client'

import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { StepProps, ClientForm } from './types'

function Field({
  label, value, onChange, type = 'text', placeholder, required,
}: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; required?: boolean
}) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1.5">
        {label}{required && <span className="text-danger ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-surface-base border-b border-surface-highest focus:border-gold px-3 py-3 font-mono text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted/30"
      />
    </div>
  )
}

export function StepCoordonnees({ state, update, onNext, onBack }: StepProps) {
  const [form, setForm] = useState<ClientForm>({ ...state.client })

  const isVente     = state.operation === 'VENTE'
  const needsIban   = state.wallet === 'EUR_VIREMENT'
  const isInternal  = state.method === 'INTERNAL'
  const isBinance   = state.wallet === 'BINANCE'
  const isRedotpay  = state.wallet === 'REDOTPAY'
  const isCrypto    = (isBinance || isRedotpay) && !isInternal
  const isValid     = form.nom.trim() && form.prenom.trim() && form.telephone.trim()

  function set(key: keyof ClientForm) {
    return (v: string) => setForm(prev => ({ ...prev, [key]: v }))
  }

  function handleNext() {
    if (!isValid) return
    update({ client: form })
    onNext()
  }

  // Dynamic address label
  let adresseLabel = ''
  if (isVente) {
    if (needsIban) adresseLabel = 'IBAN de réception'
    else if (isBinance && isInternal)  adresseLabel = 'UID Binance (réception)'
    else if (isBinance && !isInternal) adresseLabel = 'Adresse BEP20 (réception)'
    else if (isRedotpay && isInternal) adresseLabel = 'ID Redotpay (réception)'
    else if (isRedotpay && !isInternal)adresseLabel = 'Adresse TRC20 (réception)'
  } else {
    if (needsIban) adresseLabel = 'Votre IBAN (envoi depuis)'
    else if (isBinance && isInternal)  adresseLabel = 'Votre UID Binance'
    else if (isBinance && !isInternal) adresseLabel = 'Votre adresse BEP20 source'
    else if (isRedotpay && isInternal) adresseLabel = 'Votre ID Redotpay'
    else if (isRedotpay && !isInternal)adresseLabel = 'Votre adresse TRC20 source'
  }

  const addressPlaceholder = isCrypto
    ? (state.method === 'BEP20' ? '0x...' : 'T...')
    : (needsIban ? 'FR76 XXXX XXXX XXXX XXXX' : 'ID / Email')

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-surface-base rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-text-muted" />
        </button>
        <div>
          <h2 className="font-extrabold text-xl tracking-tight uppercase text-text-primary">
            Vos coordonnées
          </h2>
          <p className="text-text-muted text-xs">Informations requises pour la transaction</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nom"    value={form.nom}    onChange={set('nom')}    placeholder="Dupont"  required />
          <Field label="Prénom" value={form.prenom} onChange={set('prenom')} placeholder="Jean"    required />
        </div>
        <Field
          label="Téléphone" value={form.telephone} onChange={set('telephone')}
          type="tel" placeholder="+213 6XX XXX XXX" required
        />

        {needsIban && (
          <Field label={adresseLabel} value={form.iban} onChange={set('iban')} placeholder="FR76 XXXX XXXX" />
        )}

        {!needsIban && adresseLabel && (
          <Field
            label={adresseLabel}
            value={form.adresseWallet}
            onChange={set('adresseWallet')}
            placeholder={addressPlaceholder}
          />
        )}
      </div>

      <p className="text-[10px] text-text-muted bg-surface-base p-3 border-l-2 border-surface-highest leading-relaxed">
        Vos données sont utilisées uniquement pour cette transaction et conservées conformément à la réglementation algérienne.
      </p>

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
