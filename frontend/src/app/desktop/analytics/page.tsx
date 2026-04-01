'use client'

import { useState } from 'react'
import { ArrowUpRight, Calendar, Loader2 } from 'lucide-react'
import { useAnalytics, useWallets, useFinanceAnalytics } from '@/lib/hooks'

const CCY_COLORS: Record<string, string> = {
  USDT: '#F0B90B',
  USD:  '#3FE397',
  EUR:  '#FFD166',
  CAD:  '#FFABAE',
}

type PeriodTab = 'today' | 'week' | 'month' | 'custom'

const PERIOD_TABS: { key: PeriodTab; label: string }[] = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'week',  label: 'Semaine' },
  { key: 'month', label: 'Mois' },
  { key: 'custom', label: 'Personnalisé' },
]

function fmtDzd(n: number) {
  return n.toLocaleString('fr-DZ', { maximumFractionDigits: 0 }) + ' DZD'
}

// ─── KpiCard (existing base preserved) ────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, delta, positive, loading }: {
  icon: React.ElementType; label: string; value: string
  sub: string; delta: string; positive: boolean; loading?: boolean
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
      {loading
        ? <div className="h-7 w-24 bg-surface-highest animate-pulse rounded mt-1" />
        : <p className="font-mono font-bold text-2xl text-text-primary tracking-tight">{value}</p>
      }
      <p className="text-[10px] text-text-muted mt-1">{sub}</p>
    </div>
  )
}

// ─── FinanceCard ───────────────────────────────────────────────────────────────
function FinanceCard({ label, value, sub, colorClass, loading }: {
  label: string; value: string; sub?: string; colorClass: string; loading?: boolean
}) {
  return (
    <div className="bg-surface-low rounded-xl p-5 space-y-2">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">{label}</p>
      {loading
        ? <div className="h-8 w-32 bg-surface-highest animate-pulse rounded" />
        : <p className={`font-mono font-bold text-2xl tracking-tight ${colorClass}`}>{value}</p>
      }
      {sub && <p className="text-[10px] text-text-muted">{sub}</p>}
    </div>
  )
}

// ─── DonutChart ────────────────────────────────────────────────────────────────
function DonutChart({ wallets, loading }: { wallets: { currency: string; totalNative: number }[]; loading: boolean }) {
  if (loading) {
    return <div className="w-32 h-32 rounded-full bg-surface-highest animate-pulse" />
  }

  const total = wallets.reduce((s, w) => s + w.totalNative, 0)
  if (total === 0) return <p className="text-text-muted text-xs">Aucune donnée</p>

  let cumulative = 0
  const stops = wallets.map(w => {
    const pct = (w.totalNative / total) * 100
    const start = cumulative
    cumulative += pct
    return `${CCY_COLORS[w.currency] ?? '#848E9C'} ${start.toFixed(1)}% ${cumulative.toFixed(1)}%`
  }).join(', ')

  return (
    <div className="flex items-center gap-6">
      <div className="relative flex-shrink-0">
        <div
          className="w-32 h-32 rounded-full"
          style={{ background: `conic-gradient(${stops})` }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-surface-low flex items-center justify-center">
            <p className="text-[9px] text-text-muted text-center uppercase tracking-widest leading-tight">
              Total<br />Actifs
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        {wallets.map(w => {
          const pct = total > 0 ? ((w.totalNative / total) * 100).toFixed(0) : '0'
          return (
            <div key={w.currency} className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: CCY_COLORS[w.currency] ?? '#848E9C' }} />
              <span className="text-xs text-text-secondary font-medium w-12">{w.currency}</span>
              <span className="font-mono text-xs text-text-muted">
                {w.totalNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
              </span>
              <span className="font-mono text-[10px] text-text-muted ml-auto">{pct}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [periodTab, setPeriodTab] = useState<PeriodTab>('month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const { data: analytics, isLoading: aLoading } = useAnalytics()
  const { data: walletsData, isLoading: wLoading } = useWallets()

  const finFrom = periodTab === 'custom' ? customFrom || undefined : undefined
  const finTo   = periodTab === 'custom' ? customTo   || undefined : undefined
  const { data: finance, isLoading: fLoading } = useFinanceAnalytics(periodTab, finFrom, finTo)

  const wallets = walletsData?.wallets ?? []

  const currencyAgg = wallets.reduce<Record<string, number>>((acc, w) => {
    acc[w.currency] = (acc[w.currency] ?? 0) + w.totalNative
    return acc
  }, {})
  const walletBreakdown = Object.entries(currencyAgg).map(([currency, totalNative]) => ({ currency, totalNative }))

  const topClientsMap = new Map<string, { name: string; phone: string; txCount: number; volume: number }>()
  for (const order of analytics?.recentOrders ?? []) {
    if (!order.client?.fullName) continue
    const key = order.client.fullName
    const existing = topClientsMap.get(key)
    if (existing) {
      existing.txCount++
      existing.volume += order.amount
    } else {
      topClientsMap.set(key, { name: key, phone: order.client.phone ?? '', txCount: 1, volume: order.amount })
    }
  }
  const topClients = [...topClientsMap.values()].sort((a, b) => b.volume - a.volume).slice(0, 5)

  const benefice = finance?.benefice ?? 0

  return (
    <div className="p-6 space-y-6">

      {/* Period selector */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-text-muted" />
          <span className="text-[10px] text-text-muted uppercase tracking-widest">Période</span>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {PERIOD_TABS.map(p => (
            <button
              key={p.key}
              onClick={() => setPeriodTab(p.key)}
              className={`px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${
                periodTab === p.key
                  ? 'bg-gold-gradient text-[#251A00]'
                  : 'bg-surface-low text-text-muted hover:text-text-primary'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom date range */}
      {periodTab === 'custom' && (
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={customFrom}
            onChange={e => setCustomFrom(e.target.value)}
            className="bg-surface-low border border-surface-highest text-text-primary text-xs rounded px-3 py-2 font-mono focus:outline-none focus:border-gold"
          />
          <span className="text-text-muted text-xs">→</span>
          <input
            type="date"
            value={customTo}
            onChange={e => setCustomTo(e.target.value)}
            className="bg-surface-low border border-surface-highest text-text-primary text-xs rounded px-3 py-2 font-mono focus:outline-none focus:border-gold"
          />
        </div>
      )}

      {/* Finance KPI cards — 3 columns */}
      <div className="grid grid-cols-3 gap-4">
        <FinanceCard
          label="Chiffre d'affaires"
          value={fLoading ? '—' : fmtDzd(finance?.ca ?? 0)}
          sub="Volume total ordres complétés"
          colorClass="text-text-primary"
          loading={fLoading}
        />
        <FinanceCard
          label="Encaissé"
          value={fLoading ? '—' : fmtDzd(finance?.encaisse ?? 0)}
          sub="VENTE complétées — DZD reçu"
          colorClass="text-success"
          loading={fLoading}
        />
        <FinanceCard
          label="Décaissé"
          value={fLoading ? '—' : fmtDzd(finance?.decaisse ?? 0)}
          sub="ACHAT complétés — DZD payé"
          colorClass="text-danger"
          loading={fLoading}
        />
        <FinanceCard
          label="Bénéfice net"
          value={fLoading ? '—' : fmtDzd(benefice)}
          sub="Encaissé − Décaissé"
          colorClass={benefice >= 0 ? 'text-gold' : 'text-danger'}
          loading={fLoading}
        />
        <FinanceCard
          label="Non perçu"
          value={fLoading ? '—' : fmtDzd(finance?.nonPercu ?? 0)}
          sub="VENTE en attente de paiement"
          colorClass="text-warning"
          loading={fLoading}
        />
        <FinanceCard
          label="À remettre"
          value={fLoading ? '—' : fmtDzd(finance?.aRemettre ?? 0)}
          sub="ACHAT en attente — DZD à remettre"
          colorClass="text-warning"
          loading={fLoading}
        />
      </div>

      {/* Quick stats row */}
      <div className="bg-surface-low rounded-xl px-5 py-4 flex items-center gap-8">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-text-muted uppercase tracking-widest">Total ordres</span>
          {fLoading
            ? <div className="h-4 w-10 bg-surface-highest animate-pulse rounded" />
            : <span className="font-mono font-bold text-sm text-text-primary">{finance?.ordersCount ?? 0}</span>
          }
        </div>
        <div className="w-px h-5 bg-surface-highest" />
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-text-muted uppercase tracking-widest">Complétés</span>
          {fLoading
            ? <div className="h-4 w-10 bg-surface-highest animate-pulse rounded" />
            : <span className="font-mono font-bold text-sm text-success">{finance?.completedCount ?? 0}</span>
          }
        </div>
        <div className="w-px h-5 bg-surface-highest" />
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-text-muted uppercase tracking-widest">En attente</span>
          {fLoading
            ? <div className="h-4 w-10 bg-surface-highest animate-pulse rounded" />
            : <span className="font-mono font-bold text-sm text-warning">{finance?.pendingCount ?? 0}</span>
          }
        </div>
      </div>

      {/* Donut */}
      <div className="bg-surface-low rounded-xl p-5 w-full">
        <h3 className="text-[10px] text-text-muted uppercase tracking-widest mb-5">Répartition devises</h3>
        <DonutChart wallets={walletBreakdown} loading={wLoading} />
      </div>

      {/* Top clients table */}
      <div className="bg-surface-low rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-base flex items-center justify-between">
          <h3 className="text-[10px] text-text-muted uppercase tracking-widest">Top Clients (transactions récentes)</h3>
          {aLoading && <Loader2 size={14} className="text-gold animate-spin" />}
        </div>
        <table className="w-full">
          <thead>
            <tr className="bg-surface-base">
              {['#', 'Client', 'Transactions', 'Volume', 'Devise'].map(h => (
                <th key={h} className="px-5 py-2.5 text-left text-[9px] text-text-muted uppercase tracking-wider font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topClients.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-text-muted text-sm">
                  {aLoading ? 'Chargement...' : 'Aucune transaction récente'}
                </td>
              </tr>
            ) : topClients.map((c, i) => (
              <tr key={c.name} className="border-t border-surface-base hover:bg-surface-base transition-colors cursor-pointer">
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-text-muted">{String(i + 1).padStart(2, '0')}</span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-surface-highest flex items-center justify-center">
                      <span className="text-[10px] font-bold text-gold-dim">
                        {c.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-text-primary">{c.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-text-primary">{c.txCount} tx</span>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs font-bold text-text-primary">
                    {c.volume.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <ArrowUpRight size={12} className="text-success" />
                    <span className="font-mono text-xs font-bold text-success">Live</span>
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
