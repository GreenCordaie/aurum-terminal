'use client'

import { useState } from 'react'
import { Eye, EyeOff, Copy, Loader2, UserPlus } from 'lucide-react'
import { useWallets, useAnalytics } from '@/lib/hooks'
import { AddClientModal } from '@/components/desktop/modals/AddClientModal'

const TODO_INIT = [
  { id: 1, text: 'Verify Binance deposit', done: false },
  { id: 2, text: 'Update EUR rates (P2P)', done: true },
  { id: 3, text: 'Audit daily DZD caisse', done: false },
  { id: 4, text: "Call supplier 'Z-Crypto'", done: false },
]

function statusStyle(status: string) {
  return ({
    PENDING: 'bg-gold/10 text-gold-dim',
    ASSIGNED: 'bg-gold-dim/10 text-gold-dim',
    PROCESSING: 'bg-gold/10 text-gold',
    COMPLETED: 'bg-success/10 text-success',
    REJECTED: 'bg-danger/10 text-danger',
  } as Record<string, string>)[status] ?? 'bg-surface-highest text-text-muted'
}

function statusLabel(status: string) {
  return ({
    PENDING: 'Pending',
    ASSIGNED: 'Assigned',
    PROCESSING: 'Processing',
    COMPLETED: 'Completed',
    REJECTED: 'Rejected',
  } as Record<string, string>)[status] ?? status
}

function WalletTile({ label, currency, totalNative, totalBalanceDzd }: {
  label: string; currency: string; totalNative: number; totalBalanceDzd: number
}) {
  const [masked, setMasked] = useState(true)
  return (
    <div className="bg-surface-base p-5 border-b-2 border-transparent hover:border-gold/30 transition-all">
      <div className="flex justify-between items-start mb-2">
        <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{label}</span>
        <button onClick={() => setMasked(m => !m)} className="text-text-muted hover:text-gold transition-colors">
          {masked ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      <div className="flex items-baseline gap-2">
        <h2 className={`text-2xl font-black font-mono ${masked ? 'tracking-[0.1em]' : ''}`}>
          {masked ? '••••••••' : totalNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
        </h2>
        <span className="text-[10px] font-bold text-text-muted">{currency}</span>
      </div>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-tighter text-gold-dim">
        {masked ? '••••' : totalBalanceDzd.toLocaleString('fr-DZ', { maximumFractionDigits: 0 })} DZD
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [todos, setTodos] = useState(TODO_INIT)
  const [modalOpen, setModalOpen] = useState(false)

  const { data: walletsData, isLoading: walletsLoading } = useWallets()
  const { data: analytics, isLoading: analyticsLoading } = useAnalytics()

  const wallets = walletsData?.wallets ?? []
  const recentOrders = analytics?.recentOrders ?? []

  return (
    <div className="p-6 space-y-6">

      {/* ── Header Actions ─────────────────────────────────────────────────── */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-black text-text-primary tracking-tight uppercase">Terminal Overview</h1>
          <p className="text-text-muted text-xs font-bold uppercase tracking-widest mt-1">Aurum Crypto & Cash Management</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 bg-surface-base px-6 py-3 text-gold hover:bg-surface-highest border-b-2 border-gold-dim transition-all active:scale-[0.98] font-bold text-xs uppercase tracking-widest shadow-xl"
        >
          <UserPlus size={16} />
          Nouveau Client
        </button>
      </div>

      {/* ── Wallet KPI row ──────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {walletsLoading
          ? Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-surface-base p-5 animate-pulse h-24" />
          ))
          : wallets.slice(0, 4).map(w => (
            <WalletTile
              key={w.type}
              label={w.label}
              currency={w.currency}
              totalNative={w.totalNative}
              totalBalanceDzd={w.totalBalanceDzd}
            />
          ))
        }
      </section>

      {/* ── Main 3-col grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Orders feed — 2/3 */}
        <section className="lg:col-span-2 bg-surface-base overflow-hidden flex flex-col">
          <div className="p-5 border-b border-surface-highest flex justify-between items-center">
            <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-success rounded-full animate-pulse" />
              Real-Time Orders Feed
            </h3>
            <span className="text-[10px] px-2 py-0.5 bg-surface-highest font-mono text-text-muted">
              Last Update: {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
          <div className="overflow-x-auto">
            {analyticsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 size={24} className="text-gold animate-spin" />
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-low text-[10px] font-black uppercase tracking-widest text-text-muted">
                  <tr>
                    <th className="px-6 py-3">Référence</th>
                    <th className="px-6 py-3">Client</th>
                    <th className="px-6 py-3">Montant</th>
                    <th className="px-6 py-3">Statut</th>
                    <th className="px-6 py-3 text-right">Heure</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-surface-highest/30">
                  {recentOrders.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-text-muted text-sm">
                        Aucune transaction récente
                      </td>
                    </tr>
                  ) : recentOrders.map(o => (
                    <tr key={o.id} className="hover:bg-surface-high transition-colors">
                      <td className="px-6 py-4 font-mono text-gold-dim text-[10px]">{o.reference}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-text-primary">{o.client?.fullName ?? '—'}</div>
                        <div className="text-[10px] text-gold-dim font-mono">{o.txType} / {o.currency}</div>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold">
                        {o.amount.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} {o.currency}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-sm text-[9px] font-black uppercase tracking-wider ${statusStyle(o.status)}`}>
                          {statusLabel(o.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-text-muted">
                        {new Date(o.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="mt-auto p-4 bg-surface-low border-t border-surface-highest">
            <button className="w-full py-2 bg-surface-base hover:bg-surface-highest text-[10px] font-black uppercase tracking-widest text-text-muted transition-colors">
              View All Transactions →
            </button>
          </div>
        </section>

        {/* Right column — 1/3 */}
        <div className="space-y-6">

          {/* Team tasks */}
          <section className="bg-surface-base">
            <div className="p-4 border-b border-surface-highest flex justify-between items-center">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-text-muted">Team Tasks</h3>
              <button className="text-gold text-lg leading-none font-bold hover:opacity-80">+</button>
            </div>
            <div className="p-4 space-y-3">
              {todos.map(t => (
                <label key={t.id} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => setTodos(ts => ts.map(x => x.id === t.id ? { ...x, done: !x.done } : x))}
                    className="w-4 h-4 rounded-sm border-surface-highest bg-surface-high accent-[#F0B90B] focus:ring-0"
                  />
                  <span className={`text-xs transition-colors ${t.done ? 'line-through text-text-muted' : 'text-text-primary group-hover:text-gold-dim'}`}>
                    {t.text}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Available accounts */}
          <section className="bg-surface-base overflow-hidden border border-gold/10">
            <div className="p-4 bg-surface-high flex justify-between items-center">
              <h3 className="text-[10px] font-black uppercase tracking-widest">Available Accounts</h3>
              <select className="bg-surface-lowest text-[9px] font-bold border-none py-1 pl-2 pr-1 text-gold focus:ring-0 outline-none">
                <option>Binance</option><option>Redotpay</option><option>Wise</option><option>Revolut</option>
              </select>
            </div>
            <div className="p-5 space-y-4">
              <div className="space-y-1">
                <div className="text-[9px] uppercase tracking-tighter text-text-muted font-bold">Binance PayID</div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black font-mono">548201994</span>
                  <button className="text-text-muted hover:text-gold transition-colors"><Copy size={14} /></button>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[9px] uppercase tracking-tighter text-text-muted font-bold">Network Address (TRC20)</div>
                <div className="flex items-center justify-between p-2 bg-surface-lowest border border-surface-highest">
                  <span className="text-[10px] font-medium truncate pr-2 text-gold-dim font-mono">TWhM...u9Zp</span>
                  <button className="text-text-muted hover:text-gold flex-shrink-0"><Copy size={13} /></button>
                </div>
              </div>
              <div className="pt-2 border-t border-surface-highest">
                <div className="flex justify-between text-[9px] font-bold uppercase tracking-tighter text-text-muted mb-2">
                  <span>Status</span>
                  <span className="text-success">Ready to receive</span>
                </div>
                <div className="h-1 w-full bg-surface-lowest overflow-hidden">
                  <div className="h-full bg-success w-full" />
                </div>
              </div>
            </div>
            <button className="w-full py-3 bg-surface-low text-[9px] font-black uppercase tracking-widest text-text-muted hover:bg-surface-highest hover:text-text-primary transition-all">
              View All Details
            </button>
          </section>

          {/* KPI summary */}
          <section className="bg-surface-base p-5 space-y-3">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-text-muted mb-4">Ce mois</h3>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Transactions</span>
              <span className="font-mono font-bold">{analytics?.month.transactions ?? '—'}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Volume DZD</span>
              <span className="font-mono font-bold text-gold">
                {analytics ? (analytics.month.volumeDzd / 1_000_000).toFixed(2) + 'M' : '—'}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">En attente</span>
              <span className="font-mono font-bold text-warning">{analytics?.today.ordersPending ?? '—'}</span>
            </div>
            <div className="relative h-16 w-full mt-2">
              <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                <path d="M0 40 L0 30 L20 35 L40 20 L60 25 L80 5 L100 15 L100 40 Z" fill="rgba(240,185,11,0.1)" />
                <path d="M0 30 L20 35 L40 20 L60 25 L80 5 L100 15" fill="none" stroke="#F0B90B" strokeWidth="1.5" />
              </svg>
            </div>
          </section>

        </div>
      </div>

      <AddClientModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  )
}
