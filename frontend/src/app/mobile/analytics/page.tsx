'use client'

import { TrendingUp, TrendingDown, Activity, DollarSign, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

const MONTHLY_BARS = [
  { month: 'AVR', pct: 50, active: false },
  { month: 'MAI', pct: 67, active: false },
  { month: 'JUN', pct: 80, active: true  },
  { month: 'JUL', pct: 33, active: false },
  { month: 'AOÛ', pct: 50, active: false },
]

const ACCOUNTS = [
  { label: 'Binance Exchange',  sub: 'USDT BEP-20',      balance: '88 650.00', currency: 'USDT', change: '+1 204.00', positive: true  },
  { label: 'EUR Virement',      sub: 'Wise / Revolut',   balance: '45 000.00', currency: 'EUR',  change: 'Stable',    positive: true  },
  { label: 'Redotpay',          sub: 'USDT BEP-20',      balance: '12 340.00', currency: 'USDT', change: '-320.00',   positive: false },
  { label: 'Espèces USD',       sub: 'Coffre boutique',  balance: '24 580.00', currency: 'USD',  change: 'Non alloué',positive: true  },
  { label: 'Espèces EUR',       sub: 'Coffre boutique',  balance: '18 200.00', currency: 'EUR',  change: 'Stable',    positive: true  },
  { label: 'Espèces CAD',       sub: 'Coffre boutique',  balance: '9 750.00',  currency: 'CAD',  change: '+210.00',   positive: true  },
]

export default function AnalyticsMobilePage() {
  const [masked, setMasked] = useState(false)

  return (
    <div className="px-4 pt-6 pb-4 space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Vue exécutive</p>
          <h1 className="text-2xl font-black uppercase tracking-tight text-text-primary">Analytics Hub</h1>
        </div>
        <button onClick={() => setMasked(m => !m)} className="text-text-muted hover:text-text-primary transition-colors p-2">
          {masked ? <Eye size={16} /> : <EyeOff size={16} />}
        </button>
      </div>

      {/* Bento KPI */}
      <div className="grid grid-cols-2 gap-3">
        {/* Large card */}
        <div className="col-span-2 bg-surface-low rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Volume 24h</p>
            <Activity size={14} className="text-gold" />
          </div>
          <p className="font-mono text-3xl font-bold text-gold tracking-tight">
            {masked ? '••••••••' : '4 728 500'}
            <span className="text-lg ml-2 text-text-secondary">DZD</span>
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <TrendingUp size={11} className="text-success" />
            <span className="font-mono text-xs text-success font-bold">+12.4%</span>
            <span className="text-xs text-text-muted">vs hier</span>
          </div>
          {/* Mini bar */}
          <div className="mt-3 h-1.5 bg-surface-highest rounded-full overflow-hidden">
            <div className="h-full w-3/4 bg-gold-gradient rounded-full" />
          </div>
        </div>

        {/* Assets */}
        <div className="bg-surface-low rounded-xl p-4">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-2">Actifs totaux</p>
          <p className="font-mono text-xl font-bold text-text-primary">
            {masked ? '••••' : '198.8K'}
          </p>
          <p className="text-[10px] text-text-muted font-mono mt-0.5">DZD équiv.</p>
        </div>

        {/* Profit */}
        <div className="bg-surface-low rounded-xl p-4">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-2">Profit net</p>
          <div className="flex items-center gap-1.5">
            <TrendingUp size={13} className="text-success" />
            <p className="font-mono text-xl font-bold text-success">
              {masked ? '••••' : '+68 420'}
            </p>
          </div>
          <p className="text-[10px] text-text-muted font-mono mt-0.5">DZD aujourd'hui</p>
        </div>
      </div>

      {/* Monthly chart */}
      <div className="bg-surface-low rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Performance mensuelle</p>
          <span className="text-[10px] text-gold font-bold uppercase tracking-wider">Q3</span>
        </div>
        <div className="flex items-end gap-3 h-28">
          {MONTHLY_BARS.map(b => (
            <div key={b.month} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex items-end" style={{ height: '80px' }}>
                <div
                  className={`w-full rounded-sm transition-all ${b.active ? 'bg-gold-gradient' : 'bg-surface-highest'}`}
                  style={{ height: `${b.pct}%` }}
                />
              </div>
              <span className={`text-[9px] uppercase tracking-wider font-bold ${b.active ? 'text-gold' : 'text-text-muted'}`}>
                {b.month}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Wallets */}
      <div>
        <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3">
          Comptes &amp; Liquidités
        </p>
        <div className="space-y-2">
          {ACCOUNTS.map(acc => (
            <div key={acc.label} className="bg-surface-low rounded-xl p-4 flex items-center gap-3 hover:bg-surface-base transition-colors">
              <div className="w-9 h-9 rounded-lg bg-surface-highest flex items-center justify-center flex-shrink-0">
                <span className="font-mono text-[10px] font-bold text-gold-dim">{acc.currency}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-text-primary">{acc.label}</p>
                <p className="font-mono text-[10px] text-text-muted uppercase tracking-wider">{acc.sub}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-mono text-sm font-bold text-text-primary">
                  {masked ? '••••••' : acc.balance}
                </p>
                <p className={`font-mono text-[10px] ${acc.positive ? 'text-success' : 'text-danger'}`}>
                  {acc.change}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
