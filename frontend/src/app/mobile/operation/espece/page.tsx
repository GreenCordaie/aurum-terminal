'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Delete, TrendingUp, ChevronRight } from 'lucide-react'
import Decimal from 'decimal.js'

const RATE_USDT = new Decimal('234.50')
const RATE_USD = new Decimal('243.50')
const RATE_EUR = new Decimal('268.00')
const RATE_CAD = new Decimal('177.50')

const CURRENCIES = [
  { id: 'DZD→USDT', label: 'DZD → USDT', rate: RATE_USDT, out: 'USDT' },
  { id: 'DZD→USD', label: 'DZD → USD', rate: RATE_USD, out: 'USD' },
  { id: 'DZD→EUR', label: 'DZD → EUR', rate: RATE_EUR, out: 'EUR' },
  { id: 'DZD→CAD', label: 'DZD → CAD', rate: RATE_CAD, out: 'CAD' },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']

export default function EspecePage() {
  const router = useRouter()
  const [input, setInput] = useState('0')
  const [currency, setCurrency] = useState(CURRENCIES[0])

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

  const dzd = new Decimal(input || '0')
  const converted = dzd.gt(0) ? dzd.div(currency.rate).toFixed(6) : '0.000000'
  const fee = dzd.gt(0) ? dzd.mul('0.005').toFixed(2) : '0.00'

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-bold text-base uppercase tracking-widest">Cash Desk</h1>
          <p className="font-mono text-[10px] text-text-muted">
            TXN-{Math.random().toString(36).slice(2, 8).toUpperCase()}
          </p>
        </div>
        <span className="ml-auto text-[10px] bg-surface-low px-2.5 py-1 rounded-full text-text-muted font-mono uppercase tracking-wider">
          Espèces
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Currency selector */}
        <div className="px-5 pt-4 pb-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {CURRENCIES.map(c => (
              <button key={c.id} onClick={() => setCurrency(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors flex-shrink-0 ${currency.id === c.id ? 'bg-gold-gradient text-[#251A00]' : 'bg-surface-low text-text-muted hover:text-text-primary'
                  }`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Display */}
        <div className="px-5 py-4 bg-surface-low mx-5 rounded-xl my-3 space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Montant saisi</p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-text-primary">
                  {parseFloat(input).toLocaleString('fr-DZ')}
                </span>
                <span className="font-mono text-xl text-gold font-bold">DZD</span>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1.5 justify-end text-success">
                <TrendingUp size={12} />
                <span className="text-[10px] font-mono font-bold uppercase">Live</span>
              </div>
              <p className="font-mono text-[10px] text-text-muted">1 {currency.out} = {currency.rate.toString()} DZD</p>
            </div>
          </div>

          <div className="h-px bg-surface-highest" />

          <div className="flex justify-between items-center">
            <span className="text-xs text-text-muted">Conversion estimée</span>
            <span className="font-mono text-xl font-bold text-success">
              {converted} <span className="text-sm">{currency.out}</span>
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
          onClick={() => router.push('/mobile/historique')}
          disabled={dzd.lte(0)}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Confirmer Transaction
          <ChevronRight size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}
