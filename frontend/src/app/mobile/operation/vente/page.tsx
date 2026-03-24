'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Check, AlertTriangle, TrendingDown } from 'lucide-react'
import Decimal from 'decimal.js'

type Step = 1 | 2 | 3

interface Asset {
  id:       string
  label:    string
  currency: string
  wallet:   string
  sellRate: string
}

const ASSETS: Asset[] = [
  { id: 'usdt_binance', label: 'USDT Binance',  currency: 'USDT', wallet: 'BINANCE',      sellRate: '245.50' },
  { id: 'usdt_redot',   label: 'USDT Redotpay', currency: 'USDT', wallet: 'REDOTPAY',     sellRate: '245.00' },
  { id: 'usd_espece',   label: 'USD Espèces',   currency: 'USD',  wallet: 'ESPECE_USD',    sellRate: '245.00' },
  { id: 'eur_espece',   label: 'EUR Espèces',   currency: 'EUR',  wallet: 'ESPECE_EUR',    sellRate: '270.00' },
  { id: 'eur_virement', label: 'EUR Virement',  currency: 'EUR',  wallet: 'EUR_VIREMENT',  sellRate: '269.00' },
  { id: 'cad_espece',   label: 'CAD Espèces',   currency: 'CAD',  wallet: 'ESPECE_CAD',    sellRate: '179.00' },
]

function StepIndicator({ current }: { current: Step }) {
  const steps = [{ n: 1, label: 'ACTIF' }, { n: 2, label: 'MONTANT' }, { n: 3, label: 'RÉSUMÉ' }]
  return (
    <div className="flex items-center justify-center mb-6">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              current > s.n ? 'bg-success text-surface-lowest' : current === s.n ? 'bg-gold-gradient text-[#251A00]' : 'border border-surface-highest text-text-muted'
            }`}>
              {current > s.n ? <Check size={13} /> : s.n}
            </div>
            <span className={`text-[9px] uppercase tracking-widest font-bold ${current >= s.n ? 'text-text-primary' : 'text-text-muted'}`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && <div className={`w-12 h-px mx-1 mb-4 ${current > s.n ? 'bg-success' : 'bg-surface-highest'}`} />}
        </div>
      ))}
    </div>
  )
}

export default function VentePage() {
  const router = useRouter()
  const [step,      setStep]      = useState<Step>(1)
  const [asset,     setAsset]     = useState<Asset | null>(null)
  const [qty,       setQty]       = useState('')
  const [clientName, setClientName] = useState('')
  const [iban,      setIban]      = useState('')
  const [phone,     setPhone]     = useState('')

  const dzdEstimate = asset && qty
    ? new Decimal(qty || '0').mul(new Decimal(asset.sellRate)).toFixed(2)
    : '0.00'

  function next() {
    if (step < 3) setStep(s => (s + 1) as Step)
    else router.push('/mobile/historique')
  }

  const canNext =
    (step === 1 && asset !== null) ||
    (step === 2 && parseFloat(qty || '0') > 0 && clientName && iban) ||
    step === 3

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => step > 1 ? setStep(s => (s - 1) as Step) : router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Vente de Devise</h1>
        <div className="ml-auto flex items-center gap-1.5 bg-danger/10 px-2.5 py-1 rounded-full">
          <TrendingDown size={11} className="text-danger" />
          <span className="text-[10px] font-bold text-danger uppercase tracking-wider">Vente</span>
        </div>
      </div>

      <div className="flex-1 px-5 py-5 overflow-y-auto">
        <StepIndicator current={step} />

        {/* Step 1: Asset selection */}
        {step === 1 && (
          <div className="space-y-3">
            <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-4">Sélectionner l'actif à vendre</p>
            {ASSETS.map(a => (
              <button key={a.id} onClick={() => { setAsset(a); setStep(2) }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all active:scale-[0.98] ${
                  asset?.id === a.id ? 'bg-surface-base border-l-2 border-danger' : 'bg-surface-low hover:bg-surface-base border-l-2 border-transparent'
                }`}>
                <div className="w-10 h-10 rounded-xl bg-surface-highest flex items-center justify-center flex-shrink-0">
                  <span className="font-mono text-xs font-bold text-danger">{a.currency}</span>
                </div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-bold text-text-primary">{a.label}</p>
                  <p className="font-mono text-xs text-text-muted">{a.wallet}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-text-primary">{a.sellRate}</p>
                  <p className="text-[10px] text-text-muted">DZD / {a.currency}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 2: Amount + client info */}
        {step === 2 && asset && (
          <div className="space-y-4">
            {/* Amount */}
            <div className="bg-surface-low rounded-xl p-5 space-y-4">
              <p className="text-[10px] text-text-muted uppercase tracking-widest">Montant</p>
              <div>
                <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Quantité vendue</p>
                <div className="flex items-center gap-2 bg-surface-highest rounded-lg px-4 py-3">
                  <input type="number" value={qty} onChange={e => setQty(e.target.value)} placeholder="0.00"
                    className="flex-1 bg-transparent font-mono text-xl font-bold text-danger outline-none" />
                  <span className="font-mono text-sm font-bold text-danger">{asset.currency}</span>
                </div>
              </div>
              <div className="bg-surface-base rounded-lg px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-text-muted">Vous recevez (estimé)</span>
                <span className="font-mono text-lg font-bold text-text-primary">
                  {parseFloat(dzdEstimate).toLocaleString('fr-DZ')} <span className="text-sm text-text-muted">DZD</span>
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Taux de vente</span>
                <span className="font-mono text-text-primary">1 {asset.currency} = {asset.sellRate} DZD</span>
              </div>
            </div>

            {/* Client info */}
            <div className="bg-surface-low rounded-xl p-5 space-y-4">
              <p className="text-[10px] text-text-muted uppercase tracking-widest">Informations bénéficiaire</p>
              {[
                { label: 'Nom complet', value: clientName, set: setClientName, placeholder: 'Nom légal complet', mono: false },
                { label: 'IBAN / CCP', value: iban,       set: setIban,       placeholder: '00799999000012345678', mono: true  },
                { label: 'Téléphone',  value: phone,      set: setPhone,      placeholder: '0555 12 34 56', mono: true  },
              ].map(field => (
                <div key={field.label}>
                  <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">{field.label}</p>
                  <input type="text" value={field.value} onChange={e => field.set(e.target.value)}
                    placeholder={field.placeholder}
                    className={`w-full bg-surface-highest px-4 py-3 rounded-lg text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all ${field.mono ? 'font-mono' : ''}`} />
                </div>
              ))}
            </div>

            {/* Warning */}
            <div className="flex gap-3 bg-warning/5 border-l-2 border-warning rounded-xl p-4">
              <AlertTriangle size={14} className="text-warning flex-shrink-0 mt-0.5" />
              <p className="text-xs text-warning/80">Vérifiez que l'IBAN correspond au nom légal du bénéficiaire.</p>
            </div>
          </div>
        )}

        {/* Step 3: Summary */}
        {step === 3 && asset && (
          <div className="space-y-4">
            <div className="bg-surface-low rounded-xl p-5 text-center space-y-2">
              <p className="text-[10px] text-text-muted uppercase tracking-widest">Récapitulatif</p>
              <div>
                <p className="font-mono text-4xl font-bold text-danger tracking-tight">
                  {qty} <span className="text-xl text-text-secondary">{asset.currency}</span>
                </p>
                <p className="font-mono text-sm text-text-muted mt-1">
                  → {parseFloat(dzdEstimate).toLocaleString('fr-DZ')} DZD
                </p>
              </div>
            </div>
            <div className="bg-surface-low rounded-xl p-4 space-y-2">
              {[
                ['Taux appliqué', `${asset.sellRate} DZD / ${asset.currency}`],
                ['Bénéficiaire',  clientName],
                ['IBAN / CCP',    iban],
                ['Téléphone',     phone || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-xs text-text-muted">{k}</span>
                  <span className="font-mono text-xs text-text-primary font-medium truncate ml-4 max-w-[60%] text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {step > 1 && (
        <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
          <button onClick={next} disabled={!canNext}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {step === 3 ? 'Exécuter la vente' : 'Continuer'}
            <ChevronRight size={16} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  )
}
