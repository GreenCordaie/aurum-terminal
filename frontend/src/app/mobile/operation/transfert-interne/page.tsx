'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowDown, ChevronRight, ChevronDown, Check } from 'lucide-react'
import Decimal from 'decimal.js'

interface Account {
  id:       string
  label:    string
  wallet:   string
  currency: string
  balance:  string
}

const ACCOUNTS: Account[] = [
  { id: '1', label: 'Binance Principal',    wallet: 'BINANCE',      currency: 'USDT', balance: '88 650.00' },
  { id: '2', label: 'Binance Secondaire',   wallet: 'BINANCE',      currency: 'USDT', balance: '12 200.00' },
  { id: '3', label: 'Redotpay Principal',   wallet: 'REDOTPAY',     currency: 'USDT', balance: '12 340.00' },
  { id: '4', label: 'Caisse USD',           wallet: 'ESPECE_USD',   currency: 'USD',  balance: '24 580.00' },
  { id: '5', label: 'Caisse EUR',           wallet: 'ESPECE_EUR',   currency: 'EUR',  balance: '18 200.00' },
  { id: '6', label: 'EUR Virement Compte 1',wallet: 'EUR_VIREMENT', currency: 'EUR',  balance: '45 000.00' },
]

const QUICK_PCT = ['25%', '50%', '75%', 'MAX']

function AccountPicker({ label, value, onChange, exclude }: {
  label: string; value: Account | null; onChange: (a: Account) => void; exclude?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <p className="text-[10px] text-text-muted uppercase tracking-widest mb-2 font-bold">{label}</p>
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-4 bg-surface-low rounded-xl hover:bg-surface-base transition-colors">
        <div className="w-9 h-9 rounded-lg bg-surface-highest flex items-center justify-center flex-shrink-0">
          <span className="font-mono text-xs font-bold text-gold-dim">{value?.currency ?? '—'}</span>
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-bold text-text-primary">{value?.label ?? 'Sélectionner...'}</p>
          {value && <p className="font-mono text-xs text-success">{value.balance} {value.currency}</p>}
        </div>
        <ChevronDown size={16} className={`text-text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-1 bg-surface-base rounded-xl overflow-hidden border border-surface-high">
          {ACCOUNTS.filter(a => a.id !== exclude).map(a => (
            <button key={a.id} onClick={() => { onChange(a); setOpen(false) }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-low transition-colors border-t border-surface-base first:border-t-0">
              <span className="font-mono text-xs font-bold text-gold-dim w-12">{a.currency}</span>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-text-primary">{a.label}</p>
                <p className="font-mono text-xs text-text-muted">{a.wallet}</p>
              </div>
              <span className="font-mono text-xs text-success">{a.balance}</span>
              {value?.id === a.id && <Check size={13} className="text-gold" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function TransfertInternePage() {
  const router = useRouter()
  const [from,   setFrom]   = useState<Account | null>(null)
  const [to,     setTo]     = useState<Account | null>(null)
  const [amount, setAmount] = useState('')

  function applyPct(pct: string) {
    if (!from) return
    const bal = parseFloat(from.balance.replace(/\s/g, ''))
    if (pct === 'MAX') { setAmount(bal.toString()); return }
    const p = parseInt(pct) / 100
    setAmount(new Decimal(bal).mul(p).toFixed(2))
  }

  const canConfirm = from && to && from.id !== to.id && parseFloat(amount || '0') > 0

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Transfert Interne</h1>
      </div>

      <div className="flex-1 px-5 py-5 space-y-4 overflow-y-auto">
        <p className="text-xs text-text-muted">Déplacez des fonds instantanément entre vos comptes.</p>

        {/* From */}
        <AccountPicker label="Depuis le compte" value={from} onChange={setFrom} exclude={to?.id} />

        {/* Arrow */}
        <div className="flex justify-center">
          <div className="w-10 h-10 rounded-full bg-surface-low border border-surface-high flex items-center justify-center">
            <ArrowDown size={16} className="text-gold" />
          </div>
        </div>

        {/* To */}
        <AccountPicker label="Vers le compte" value={to} onChange={setTo} exclude={from?.id} />

        {/* Amount */}
        <div className="bg-surface-low rounded-xl p-5">
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-4 text-center font-bold">Montant du transfert</p>
          <div className="text-center mb-4">
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-3xl font-bold text-gold">{from?.currency ?? '—'}</span>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
                className="bg-transparent font-mono text-5xl font-bold text-text-primary outline-none text-center w-48"
              />
            </div>
            <div className="h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent mt-2" />
          </div>

          {/* Quick % */}
          <div className="grid grid-cols-4 gap-2">
            {QUICK_PCT.map(p => (
              <button key={p} onClick={() => applyPct(p)}
                className="bg-surface-highest rounded-lg py-2 text-xs font-mono font-bold text-text-primary hover:bg-surface-high transition-colors active:scale-95">
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Meta */}
        <div className="bg-surface-low rounded-xl p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-xs text-text-muted">Frais de transfert</span>
            <span className="font-mono text-xs font-bold text-success">GRATUIT</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-text-muted">Délai d'exécution</span>
            <span className="font-mono text-xs font-bold text-text-primary">INSTANTANÉ</span>
          </div>
        </div>
      </div>

      <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
        <button onClick={() => router.push('/mobile/historique')} disabled={!canConfirm}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          Confirmer le Virement
          <ChevronRight size={16} strokeWidth={2.5} />
        </button>
        <p className="text-center font-mono text-[10px] text-text-muted mt-2">
          ID: KNT-{Math.random().toString(36).slice(2, 8).toUpperCase()}
        </p>
      </div>
    </div>
  )
}
