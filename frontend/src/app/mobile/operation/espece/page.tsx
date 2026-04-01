'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Delete, TrendingUp, TrendingDown, ChevronRight, Loader2 } from 'lucide-react'
import Decimal from 'decimal.js'
import { useRates, useWallets, useCreateOrder } from '@/lib/hooks'

const FALLBACK: Record<string, { buy: number; sell: number }> = {
  USD: { buy: 243, sell: 246 },
  EUR: { buy: 268, sell: 271 },
  CAD: { buy: 177, sell: 180 },
}

const CURRENCY_LABELS: Record<string, string> = {
  USD: 'USD Cash', EUR: 'EUR Cash', CAD: 'CAD Cash',
}

// Map currency → ESPECE wallet type
const CCY_TO_WALLET: Record<string, string> = {
  USD: 'ESPECE_USD',
  EUR: 'ESPECE_EUR',
  CAD: 'ESPECE_CAD',
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']

type Mode = 'depot' | 'retrait'

export default function EspecePage() {
  const router = useRouter()
  const [input, setInput] = useState('0')
  const [selectedCcy, setSelectedCcy] = useState('USD')
  const [mode, setMode] = useState<Mode>('depot')

  const { data: ratesData, isLoading } = useRates()
  const { data: walletsData } = useWallets()
  const { mutate: createOrder, isPending } = useCreateOrder()

  const currencies = useMemo(() => {
    const rates = ratesData?.rates ?? FALLBACK
    return Object.entries(FALLBACK).map(([ccy]) => ({
      ccy,
      label: CURRENCY_LABELS[ccy] ?? ccy,
      rate: new Decimal(String((rates[ccy] ?? FALLBACK[ccy])[mode === 'depot' ? 'buy' : 'sell'])),
    }))
  }, [ratesData, mode])

  const current = currencies.find(c => c.ccy === selectedCcy) ?? currencies[0]

  function press(key: string) {
    if (key === '⌫') {
      setInput(p => p.length > 1 ? p.slice(0, -1) : '0')
      return
    }
    if (key === '.' && input.includes('.')) return
    if (input === '0' && key !== '.') { setInput(key); return }
    if (input.replace('.', '').length >= 10) return
    setInput(p => p + key)
  }

  const dzd       = new Decimal(input || '0')
  // input is in DZD → convert to native
  const converted = dzd.gt(0) && current ? dzd.div(current.rate) : new Decimal(0)
  const fee       = dzd.gt(0) ? dzd.mul('0.005').toFixed(2) : '0.00'

  function handleConfirm() {
    if (dzd.lte(0) || isPending) return

    const walletType = CCY_TO_WALLET[selectedCcy]
    const wallet     = walletsData?.wallets.find(w => w.type === walletType)
    if (!wallet) {
      // Wallet not configured — still navigate to a generic confirmation
      router.push(`/mobile/transaction/confirmation?type=${mode === 'depot' ? 'ACHAT' : 'VENTE'}&currency=${selectedCcy}`)
      return
    }

    createOrder({
      type: mode === 'depot' ? 'ACHAT' : 'VENTE',
      walletId: wallet.id,
      amountNative: parseFloat(converted.toFixed(8)),
      rateApplied: parseFloat(current.rate.toString()),
      client: { fullName: 'CLIENT PASSAGE' },
    }, {
      onSuccess: (data) => {
        const order = data.order
        const tx    = order.transaction
        router.push(
          `/mobile/transaction/confirmation?orderId=${order.id}&ref=${order.reference}&amountDzd=${tx.amountDzd}&currency=${tx.currency}&type=${mode === 'depot' ? 'ACHAT' : 'VENTE'}`
        )
      },
      onError: () => {
        router.push(`/mobile/transaction/confirmation?type=${mode === 'depot' ? 'ACHAT' : 'VENTE'}&currency=${selectedCcy}`)
      },
    })
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-bold text-base uppercase tracking-widest">Cash Desk</h1>
          <p className="font-mono text-[10px] text-text-muted uppercase tracking-wider">Espèces</p>
        </div>
        <div className="ml-auto flex bg-surface-low rounded-lg p-0.5 gap-0.5">
          {(['depot', 'retrait'] as Mode[]).map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${mode === m ? 'bg-gold text-[#251A00]' : 'text-text-muted hover:text-text-primary'}`}>
              {m === 'depot' ? 'Dépôt' : 'Retrait'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Currency selector */}
        <div className="px-5 pt-4 pb-2">
          {isLoading ? (
            <div className="flex justify-center py-2"><Loader2 size={16} className="text-gold animate-spin" /></div>
          ) : (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {currencies.map(c => (
                <button key={c.ccy} onClick={() => setSelectedCcy(c.ccy)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors flex-shrink-0 ${selectedCcy === c.ccy ? 'bg-gold-gradient text-[#251A00]' : 'bg-surface-low text-text-muted hover:text-text-primary'}`}>
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Display */}
        <div className="px-5 py-4 bg-surface-low mx-5 rounded-xl my-3 space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">
                {mode === 'depot' ? 'Client dépose' : 'Client retire'}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-text-primary">
                  {parseFloat(input).toLocaleString('fr-DZ')}
                </span>
                <span className="font-mono text-xl text-gold font-bold">DZD</span>
              </div>
            </div>
            <div className="text-right">
              <div className={`flex items-center gap-1.5 justify-end ${mode === 'depot' ? 'text-success' : 'text-warning'}`}>
                {mode === 'depot' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                <span className="text-[10px] font-mono font-bold uppercase">Live</span>
              </div>
              <p className="font-mono text-[10px] text-text-muted">
                1 {selectedCcy} = {current?.rate.toString()} DZD
              </p>
            </div>
          </div>

          <div className="h-px bg-surface-highest" />

          <div className="flex justify-between items-center">
            <span className="text-xs text-text-muted">
              {mode === 'depot' ? 'Vous remettez' : 'Vous recevez'}
            </span>
            <span className="font-mono text-xl font-bold text-success">
              {converted.toFixed(4)} <span className="text-sm">{selectedCcy}</span>
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xs text-text-muted">Frais (0.5%)</span>
            <span className="font-mono text-sm text-warning">{parseFloat(fee).toLocaleString('fr-DZ')} DZD</span>
          </div>
        </div>

        {/* Keypad */}
        <div className="px-5 pb-4">
          <div className="grid grid-cols-3 gap-1">
            {KEYS.map(k => (
              <button key={k} onClick={() => press(k)}
                className="h-16 flex items-center justify-center bg-surface-low hover:bg-surface-base active:scale-95 transition-all rounded-lg">
                {k === '⌫'
                  ? <Delete size={20} className="text-text-muted" />
                  : <span className="font-mono text-xl font-medium text-text-primary">{k}</span>
                }
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Confirm */}
      <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
        <button
          onClick={handleConfirm}
          disabled={dzd.lte(0) || isPending}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isPending ? <><Loader2 size={16} className="animate-spin" /> Traitement...</> : <>Confirmer Transaction <ChevronRight size={16} strokeWidth={2.5} /></>}
        </button>
      </div>
    </div>
  )
}
