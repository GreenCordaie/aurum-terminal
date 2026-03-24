'use client'

import { useState } from 'react'
import {
  TrendingUp, TrendingDown, DollarSign, Activity,
  Users, BarChart2, ArrowUpRight, ArrowDownLeft, Calendar
} from 'lucide-react'

// ─── Mock data ────────────────────────────────────────────────────────────────
const PERIODS = ['7j', '30j', '3m', '1an'] as const
type Period = typeof PERIODS[number]

const CURRENCY_BREAKDOWN = [
  { currency: 'USDT', volume: '2 450 000', pct: 42, color: '#F0B90B' },
  { currency: 'USD',  volume: '1 120 000', pct: 23, color: '#3FE397' },
  { currency: 'EUR',  volume: '980 000',   pct: 20, color: '#FFD166' },
  { currency: 'CAD',  volume: '650 000',   pct: 14, color: '#FFABAE' },
]

const TOP_CLIENTS = [
  { name: 'Ali Hassan',    transactions: 28, volume: '1 250 000 DZD', delta: '+12%', positive: true  },
  { name: 'Sara Dupont',   transactions: 15, volume: '980 000 DZD',   delta: '+3%',  positive: true  },
  { name: 'Meryem Taleb',  transactions: 12, volume: '720 000 DZD',   delta: '-8%',  positive: false },
  { name: 'Omar Kaddour',  transactions: 9,  volume: '540 000 DZD',   delta: '+21%', positive: true  },
  { name: 'Karim Benzara', transactions: 7,  volume: '310 000 DZD',   delta: '-2%',  positive: false },
]

// Daily volume bars (mock — last 7 days)
const DAILY_BARS = [
  { day: 'Lun', volume: 3200000, profit: 48000 },
  { day: 'Mar', volume: 4100000, profit: 61500 },
  { day: 'Mer', volume: 2800000, profit: 42000 },
  { day: 'Jeu', volume: 5500000, profit: 82500 },
  { day: 'Ven', volume: 4800000, profit: 72000 },
  { day: 'Sam', volume: 3900000, profit: 58500 },
  { day: 'Dim', volume: 4728500, profit: 68420 },
]
const MAX_VOL = Math.max(...DAILY_BARS.map(d => d.volume))

// ─── Sub-components ───────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, delta, positive }: {
  icon: React.ElementType; label: string; value: string
  sub: string; delta: string; positive: boolean
}) {
  return (
    <div className="bg-surface-low rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-xl bg-surface-highest flex items-center justify-center">
          <Icon size={16} className="text-gold-dim" />
        </div>
        <span className={`text-xs font-bold font-mono ${positive ? 'text-success' : 'text-danger'}`}>
          {delta}
        </span>
      </div>
      <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">{label}</p>
      <p className="font-mono font-bold text-2xl text-text-primary tracking-tight">{value}</p>
      <p className="text-[10px] text-text-muted mt-1">{sub}</p>
    </div>
  )
}

function BarChart() {
  return (
    <div className="flex items-end gap-3 h-40 pt-2">
      {DAILY_BARS.map((d, i) => {
        const heightPct = (d.volume / MAX_VOL) * 100
        const isToday = i === DAILY_BARS.length - 1
        return (
          <div key={d.day} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
            <div className="w-full flex flex-col items-center relative" style={{ height: '100%' }}>
              {/* Tooltip */}
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-highest text-text-primary text-[9px] font-mono px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
                {(d.profit / 1000).toFixed(0)}k DZD profit
              </div>
              <div className="w-full flex-1 flex items-end">
                <div
                  className={`w-full rounded-sm transition-all group-hover:brightness-125 ${
                    isToday ? 'bg-gold-gradient' : 'bg-surface-highest'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            </div>
            <span className={`text-[9px] uppercase tracking-wider font-medium ${
              isToday ? 'text-gold' : 'text-text-muted'
            }`}>{d.day}</span>
          </div>
        )
      })}
    </div>
  )
}

function DonutChart() {
  // Simple CSS-based donut using conic-gradient
  const total = CURRENCY_BREAKDOWN.reduce((s, c) => s + c.pct, 0)
  let cumulative = 0
  const stops = CURRENCY_BREAKDOWN.map(c => {
    const start = cumulative
    cumulative += c.pct
    return `${c.color} ${start}% ${cumulative}%`
  }).join(', ')

  return (
    <div className="flex items-center gap-6">
      <div className="relative flex-shrink-0">
        <div
          className="w-32 h-32 rounded-full"
          style={{ background: `conic-gradient(${stops})` }}
        />
        {/* Hole */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-surface-low flex items-center justify-center">
            <p className="text-[9px] text-text-muted text-center uppercase tracking-widest leading-tight">
              Volume<br />24h
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        {CURRENCY_BREAKDOWN.map(c => (
          <div key={c.currency} className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.color }} />
            <span className="text-xs text-text-secondary font-medium w-12">{c.currency}</span>
            <span className="font-mono text-xs text-text-muted">{c.volume} DZD</span>
            <span className="font-mono text-[10px] text-text-muted ml-auto">{c.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('7j')

  return (
    <div className="p-6 space-y-6">

      {/* Period selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-text-muted" />
          <span className="text-[10px] text-text-muted uppercase tracking-widest">Période</span>
        </div>
        <div className="flex gap-1.5">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${
                period === p
                  ? 'bg-gold-gradient text-[#251A00]'
                  : 'bg-surface-low text-text-muted hover:text-text-primary'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard icon={Activity}    label="Volume total"     value="4 728 500"     sub="DZD échangés"          delta="+12%" positive={true}  />
        <KpiCard icon={DollarSign}  label="Profit estimé"    value="68 420 DZD"    sub="Marge nette cumulée"   delta="+8%"  positive={true}  />
        <KpiCard icon={Users}       label="Clients servis"   value="47"            sub="19 tx aujourd'hui"     delta="+3"   positive={true}  />
        <KpiCard icon={BarChart2}   label="Tx annulées"      value="3"             sub="2.1% du volume"        delta="-1"   positive={true}  />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-[1fr_auto] gap-6">

        {/* Volume bar chart */}
        <div className="bg-surface-low rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-[10px] text-text-muted uppercase tracking-widest mb-0.5">Volume journalier</h3>
              <p className="font-mono text-xs text-text-muted">DZD · 7 derniers jours</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-gold inline-block" /> Aujourd'hui
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm bg-surface-highest inline-block" /> Historique
              </span>
            </div>
          </div>
          <BarChart />
        </div>

        {/* Donut */}
        <div className="bg-surface-low rounded-xl p-5 w-80 flex-shrink-0">
          <h3 className="text-[10px] text-text-muted uppercase tracking-widest mb-5">Répartition devises</h3>
          <DonutChart />
        </div>
      </div>

      {/* Top clients table */}
      <div className="bg-surface-low rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-base">
          <h3 className="text-[10px] text-text-muted uppercase tracking-widest">Top Clients</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="bg-surface-base">
              <th className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">#</th>
              <th className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">Client</th>
              <th className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">Transactions</th>
              <th className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">Volume</th>
              <th className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">Évolution</th>
            </tr>
          </thead>
          <tbody>
            {TOP_CLIENTS.map((c, i) => (
              <tr key={c.name} className="border-t border-surface-base hover:bg-surface-base transition-colors cursor-pointer">
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-text-muted">{String(i + 1).padStart(2, '0')}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-surface-highest flex items-center justify-center">
                      <span className="text-[10px] font-bold text-gold-dim">
                        {c.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-text-primary">{c.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-text-primary">{c.transactions} tx</span>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs font-bold text-text-primary">{c.volume}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    {c.positive
                      ? <ArrowUpRight size={12} className="text-success" />
                      : <TrendingDown size={12} className="text-danger" />
                    }
                    <span className={`font-mono text-xs font-bold ${c.positive ? 'text-success' : 'text-danger'}`}>
                      {c.delta}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  )
}
