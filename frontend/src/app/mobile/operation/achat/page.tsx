'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowUpDown, Copy, AlertTriangle, ChevronRight, Check } from 'lucide-react'
import Decimal from 'decimal.js'

// ─── Types ────────────────────────────────────────────────────────────────────
type Step = 1 | 2 | 3

interface Asset {
  id:       string
  label:    string
  currency: string
  wallet:   string
  buyRate:  string   // DZD par unité
  balance:  string
  positive: boolean
}

// ─── Mock data ────────────────────────────────────────────────────────────────
const ASSETS: Asset[] = [
  { id: 'usdt_binance', label: 'USDT Binance',   currency: 'USDT', wallet: 'BINANCE',     buyRate: '244.00', balance: '88 650.00', positive: true  },
  { id: 'usdt_redot',   label: 'USDT Redotpay',  currency: 'USDT', wallet: 'REDOTPAY',    buyRate: '244.50', balance: '12 340.00', positive: true  },
  { id: 'usd_espece',   label: 'USD Espèces',    currency: 'USD',  wallet: 'ESPECE_USD',   buyRate: '243.50', balance: '24 580.00', positive: false },
  { id: 'eur_espece',   label: 'EUR Espèces',    currency: 'EUR',  wallet: 'ESPECE_EUR',   buyRate: '268.00', balance: '18 200.00', positive: true  },
  { id: 'eur_virement', label: 'EUR Virement',   currency: 'EUR',  wallet: 'EUR_VIREMENT', buyRate: '267.00', balance: '45 000.00', positive: true  },
  { id: 'cad_espece',   label: 'CAD Espèces',    currency: 'CAD',  wallet: 'ESPECE_CAD',   buyRate: '177.50', balance: '9 750.00',  positive: false },
]

// ─── StepIndicator ────────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: Step }) {
  const steps = [
    { n: 1, label: 'ACTIF'    },
    { n: 2, label: 'MONTANT'  },
    { n: 3, label: 'RÉSUMÉ'   },
  ]
  return (
    <div className="flex items-center justify-center gap-0 mb-6">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              current > s.n
                ? 'bg-success text-surface-lowest'
                : current === s.n
                  ? 'bg-gold-gradient text-[#251A00]'
                  : 'border border-surface-highest text-text-muted'
            }`}>
              {current > s.n ? <Check size={13} /> : s.n}
            </div>
            <span className={`text-[9px] uppercase tracking-widest font-bold ${
              current >= s.n ? 'text-text-primary' : 'text-text-muted'
            }`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-12 h-px mx-1 mb-4 transition-all ${
              current > s.n ? 'bg-success' : 'bg-surface-highest'
            }`} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Step 1 : Sélection actif ─────────────────────────────────────────────────
function Step1({ selected, onSelect }: { selected: Asset | null; onSelect: (a: Asset) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-4">
        Sélectionner l'actif
      </p>
      {ASSETS.map(asset => (
        <button
          key={asset.id}
          onClick={() => onSelect(asset)}
          className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all active:scale-[0.98] ${
            selected?.id === asset.id
              ? 'bg-surface-base border-l-2 border-gold'
              : 'bg-surface-low hover:bg-surface-base border-l-2 border-transparent'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-surface-highest flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-xs font-bold text-gold-dim">{asset.currency}</span>
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-bold text-text-primary">{asset.label}</p>
            <p className="font-mono text-xs text-text-muted">{asset.wallet}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold text-text-primary">{asset.buyRate}</p>
            <p className="text-[10px] text-text-muted">DZD / {asset.currency}</p>
          </div>
          {selected?.id === asset.id && (
            <Check size={16} className="text-gold flex-shrink-0" />
          )}
        </button>
      ))}
    </div>
  )
}

// ─── Step 2 : Montant ─────────────────────────────────────────────────────────
function Step2({
  asset, amountDzd, setAmountDzd
}: {
  asset: Asset
  amountDzd: string
  setAmountDzd: (v: string) => void
}) {
  const rate = new Decimal(asset.buyRate)
  const dzd  = amountDzd ? new Decimal(amountDzd.replace(/\s/g, '')) : new Decimal(0)
  const qty  = dzd.gt(0) ? dzd.div(rate).toFixed(6) : '0.000000'

  return (
    <div className="space-y-5">
      <div className="bg-surface-low rounded-xl p-5">
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-4">Montant de l'achat</p>

        {/* DZD input */}
        <div className="mb-3">
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Vous payez</p>
          <div className="flex items-center gap-2 bg-surface-highest rounded-lg px-4 py-3">
            <input
              type="number"
              value={amountDzd}
              onChange={e => setAmountDzd(e.target.value)}
              placeholder="0"
              className="flex-1 bg-transparent font-mono text-xl font-bold text-text-primary outline-none"
            />
            <span className="font-mono text-sm font-bold text-gold">DZD</span>
          </div>
        </div>

        <div className="flex justify-center my-3">
          <div className="w-8 h-8 rounded-full bg-surface-highest flex items-center justify-center">
            <ArrowUpDown size={14} className="text-gold" />
          </div>
        </div>

        {/* Quantity received */}
        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Vous recevez</p>
          <div className="flex items-center gap-2 bg-surface-base rounded-lg px-4 py-3">
            <span className="flex-1 font-mono text-xl font-bold text-success">{qty}</span>
            <span className="font-mono text-sm font-bold text-success">{asset.currency}</span>
          </div>
        </div>
      </div>

      {/* Rate detail */}
      <div className="bg-surface-low rounded-xl p-4 space-y-2 border-l-2 border-gold/30">
        <div className="flex justify-between">
          <span className="text-xs text-text-muted">Taux d'achat</span>
          <span className="font-mono text-xs font-bold text-text-primary">1 {asset.currency} = {asset.buyRate} DZD</span>
        </div>
        <div className="flex justify-between">
          <span className="text-xs text-text-muted">Portefeuille</span>
          <span className="font-mono text-xs text-text-primary">{asset.wallet}</span>
        </div>
      </div>
    </div>
  )
}

// ─── Step 3 : Résumé ──────────────────────────────────────────────────────────
function Step3({ asset, amountDzd }: { asset: Asset; amountDzd: string }) {
  const [copied, setCopied] = useState<string | null>(null)
  const rate = new Decimal(asset.buyRate)
  const dzd  = new Decimal(amountDzd || '0')
  const qty  = dzd.gt(0) ? dzd.div(rate).toFixed(6) : '0.000000'
  const ref  = 'REF-' + Math.random().toString(36).slice(2, 8).toUpperCase()

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="space-y-4">
      {/* Amount recap */}
      <div className="bg-surface-low rounded-xl p-5 text-center space-y-1">
        <p className="text-[10px] text-text-muted uppercase tracking-widest">Vous recevez</p>
        <p className="font-mono text-4xl font-bold text-gold tracking-tight">
          {qty} <span className="text-xl text-text-secondary">{asset.currency}</span>
        </p>
        <p className="font-mono text-sm text-text-muted">contre {parseFloat(amountDzd || '0').toLocaleString('fr-DZ')} DZD</p>
      </div>

      {/* Copy fields */}
      <div className="bg-surface-low rounded-xl p-4 space-y-3">
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Instructions de paiement</p>
        {[
          { label: 'Bénéficiaire', value: 'AURUM EXCHANGE SARL', key: 'ben' },
          { label: 'Référence',    value: ref,                    key: 'ref' },
        ].map(item => (
          <div key={item.key} className="flex items-center justify-between bg-surface-highest rounded-lg px-3 py-2.5">
            <div>
              <p className="text-[9px] text-text-muted uppercase tracking-widest">{item.label}</p>
              <p className="font-mono text-sm text-text-primary font-medium">{item.value}</p>
            </div>
            <button onClick={() => copy(item.value, item.key)} className="ml-2 text-text-muted hover:text-gold transition-colors">
              {copied === item.key ? <Check size={14} className="text-success" /> : <Copy size={14} />}
            </button>
          </div>
        ))}
      </div>

      {/* Warning */}
      <div className="flex gap-3 bg-warning/5 border-l-2 border-warning rounded-xl p-4">
        <AlertTriangle size={14} className="text-warning flex-shrink-0 mt-0.5" />
        <p className="text-xs text-warning/80">
          Incluez la référence exacte dans votre virement. Toute référence manquante retardera le traitement.
        </p>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AchatPage() {
  const router = useRouter()
  const [step,      setStep]      = useState<Step>(1)
  const [asset,     setAsset]     = useState<Asset | null>(null)
  const [amountDzd, setAmountDzd] = useState('')

  function next() {
    if (step < 3) setStep(s => (s + 1) as Step)
    else router.push('/mobile/historique')
  }

  const canNext =
    (step === 1 && asset !== null) ||
    (step === 2 && parseFloat(amountDzd || '0') > 0) ||
    step === 3

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => step > 1 ? setStep(s => (s - 1) as Step) : router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Achat de Devise</h1>
      </div>

      <div className="flex-1 px-5 py-5 overflow-y-auto">
        <StepIndicator current={step} />

        {step === 1 && <Step1 selected={asset} onSelect={a => { setAsset(a); setStep(2) }} />}
        {step === 2 && asset && <Step2 asset={asset} amountDzd={amountDzd} setAmountDzd={setAmountDzd} />}
        {step === 3 && asset && <Step3 asset={asset} amountDzd={amountDzd} />}
      </div>

      {step > 1 && (
        <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
          <button
            onClick={next}
            disabled={!canNext}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {step === 3 ? 'Confirmer l\'ordre' : 'Continuer'}
            <ChevronRight size={16} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  )
}
