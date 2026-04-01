'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowDown, ChevronRight, ChevronDown, Check, Loader2 } from 'lucide-react'
import Decimal from 'decimal.js'
import { useWallets } from '@/lib/hooks'

interface FlatAccount {
  id: string
  label: string
  wallet: string
  currency: string
  balance: number
}

const QUICK_PCT = ['25%', '50%', '75%', 'MAX']

function AccountPicker({ label, value, onChange, exclude, accounts, loading }: {
  label: string
  value: FlatAccount | null
  onChange: (a: FlatAccount) => void
  exclude?: string
  accounts: FlatAccount[]
  loading: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <p className="text-[10px] text-text-muted uppercase tracking-widest mb-2 font-bold">{label}</p>
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-4 bg-surface-low rounded-xl hover:bg-surface-base transition-colors">
        <div className="w-9 h-9 rounded-lg bg-surface-highest flex items-center justify-center flex-shrink-0">
          {loading
            ? <Loader2 size={14} className="text-gold animate-spin" />
            : <span className="font-mono text-xs font-bold text-gold-dim">{value?.currency ?? '—'}</span>
          }
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-bold text-text-primary">{value?.label ?? 'Sélectionner...'}</p>
          {value && (
            <p className="font-mono text-xs text-success">
              {value.balance.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} {value.currency}
            </p>
          )}
        </div>
        <ChevronDown size={16} className={`text-text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-1 bg-surface-base rounded-xl overflow-hidden border border-surface-high">
          {accounts.filter(a => a.id !== exclude).map(a => (
            <button key={a.id} onClick={() => { onChange(a); setOpen(false) }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-low transition-colors border-t border-surface-base first:border-t-0">
              <span className="font-mono text-xs font-bold text-gold-dim w-12">{a.currency}</span>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-text-primary">{a.label}</p>
                <p className="font-mono text-xs text-text-muted uppercase tracking-wider">{a.wallet}</p>
              </div>
              <span className="font-mono text-xs text-success">
                {a.balance.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
              </span>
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
  const [from, setFrom] = useState<FlatAccount | null>(null)
  const [to, setTo] = useState<FlatAccount | null>(null)
  const [amount, setAmount] = useState('')

  const { data: walletsData, isLoading } = useWallets()

  const accounts: FlatAccount[] = useMemo(() => {
    if (!walletsData) return []
    return walletsData.wallets.flatMap(w =>
      w.accounts.map(acc => ({
        id: acc.id,
        label: acc.label,
        wallet: w.type,
        currency: w.currency,
        balance: acc.balanceNative,
      }))
    )
  }, [walletsData])

  function applyPct(pct: string) {
    if (!from) return
    if (pct === 'MAX') { setAmount(from.balance.toString()); return }
    const p = parseInt(pct) / 100
    setAmount(new Decimal(from.balance).mul(p).toFixed(2))
  }

  const canConfirm = from && to && from.id !== to.id && parseFloat(amount || '0') > 0

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Virement Interne</h1>
      </div>

      <div className="flex-1 px-5 py-5 space-y-4 overflow-y-auto">
        <p className="text-xs text-text-muted">Déplacez des fonds instantanément entre vos comptes.</p>

        {/* From */}
        <AccountPicker
          label="Depuis le compte"
          value={from}
          onChange={setFrom}
          exclude={to?.id}
          accounts={accounts}
          loading={isLoading}
        />

        {/* Arrow */}
        <div className="flex justify-center">
          <div className="w-10 h-10 rounded-full bg-surface-low border border-surface-high flex items-center justify-center">
            <ArrowDown size={16} className="text-gold" />
          </div>
        </div>

        {/* To */}
        <AccountPicker
          label="Vers le compte"
          value={to}
          onChange={setTo}
          exclude={from?.id}
          accounts={accounts}
          loading={isLoading}
        />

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
        <button
          onClick={() => {
            if (!canConfirm || !from || !to) return
            const params = new URLSearchParams({
              type: 'TRANSFERT',
              currency: from.currency,
              amountDzd: amount,
              fromLabel: from.label,
              toLabel: to.label,
            })
            router.push(`/mobile/transaction/confirmation?${params.toString()}`)
          }}
          disabled={!canConfirm}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          Confirmer le Virement
          <ChevronRight size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}
