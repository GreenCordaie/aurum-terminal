'use client'

import { useState } from 'react'
import { Eye, EyeOff, Copy } from 'lucide-react'

type OrderStatus = 'Pending_Payment' | 'Paid_Processing' | 'Completed' | 'Cancelled' | 'Partially_Paid'

interface Order {
  id: string; client: string; pair: string; amount: string
  status: OrderStatus; time: string
}

const MOCK_ORDERS: Order[] = [
  { id: '#99201', client: 'Ahmed Benali',  pair: 'USDT/DZD', amount: '2,400.00',   status: 'Pending_Payment', time: '14:21:45' },
  { id: '#99200', client: 'Sarah Mansour', pair: 'EUR/DZD',  amount: '120,500.00', status: 'Paid_Processing', time: '14:19:12' },
  { id: '#99198', client: 'Kamel Rezig',   pair: 'USD/EUR',  amount: '1.42',       status: 'Completed',       time: '14:15:30' },
  { id: '#99197', client: 'Sami Dridi',    pair: 'USDT/DZD', amount: '5,000.00',   status: 'Cancelled',       time: '14:10:01' },
  { id: '#99196', client: 'Lydia Hamadi',  pair: 'EUR/DZD',  amount: '45.00',      status: 'Completed',       time: '13:58:22' },
]

const WALLETS = [
  { key: 'binance', label: 'Binance USDT', currency: 'USDT', initValue: '••••••••', initMasked: true,  sub: 'Locked: 2,400.00', subColor: 'text-success'     },
  { key: 'rdp',     label: 'Redotpay USD', currency: 'USD',  initValue: '••••••••', initMasked: true,  sub: 'Daily Cap: 5,000',  subColor: 'text-text-muted'  },
  { key: 'eur',     label: 'EUR Caisse',   currency: 'EUR',  initValue: '12,450.00',initMasked: false, sub: 'Rate: 268.00 DZD',  subColor: 'text-gold-dim'    },
  { key: 'dzd',     label: 'Cash DZD',     currency: 'DZD',  initValue: '••••••••', initMasked: true,  sub: '82% Cap',           subColor: 'text-text-muted'  },
]

const TODO_INIT = [
  { id: 1, text: 'Verify Binance deposit (#99201)', done: false },
  { id: 2, text: 'Update EUR rates (P2P)',          done: true  },
  { id: 3, text: 'Audit daily DZD caisse',          done: false },
  { id: 4, text: "Call supplier 'Z-Crypto'",        done: false },
]

const STATUS_CFG: Record<OrderStatus, { label: string; cls: string }> = {
  Pending_Payment: { label: 'Pending Payment',  cls: 'bg-gold/10 text-gold-dim'       },
  Paid_Processing: { label: 'Paid · Processing',cls: 'bg-success/10 text-success'     },
  Completed:       { label: 'Completed',         cls: 'bg-success/10 text-success'     },
  Cancelled:       { label: 'Cancelled',         cls: 'bg-danger/10 text-danger'       },
  Partially_Paid:  { label: 'Partially Paid',    cls: 'bg-gold-dim/10 text-gold-dim'  },
}

function WalletTile({ label, currency, initValue, initMasked, sub, subColor }: typeof WALLETS[0]) {
  const [masked, setMasked] = useState(initMasked)
  const displayValue = masked ? '••••••••' : initValue
  return (
    <div className="bg-surface-base p-5 border-b-2 border-transparent hover:border-gold/30 transition-all">
      <div className="flex justify-between items-start mb-2">
        <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{label}</span>
        <button onClick={() => setMasked(m => !m)} className="text-text-muted hover:text-gold transition-colors">
          {masked ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      <div className="flex items-baseline gap-2">
        <h2 className={`text-2xl font-black font-mono ${masked ? 'tracking-[0.1em]' : ''}`}>{displayValue}</h2>
        <span className="text-[10px] font-bold text-text-muted">{currency}</span>
      </div>
      <div className={`mt-1 text-[10px] font-bold uppercase tracking-tighter ${subColor}`}>{sub}</div>
    </div>
  )
}

export default function DashboardPage() {
  const [todos, setTodos] = useState(TODO_INIT)

  return (
    <div className="p-6 space-y-6">

      {/* ── Wallet KPI row ──────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {WALLETS.map(({ key, ...w }) => <WalletTile key={key} {...w} />)}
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
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-low text-[10px] font-black uppercase tracking-widest text-text-muted">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Client / Asset</th>
                  <th className="px-6 py-3">Montant</th>
                  <th className="px-6 py-3">Statut</th>
                  <th className="px-6 py-3 text-right">Heure</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-surface-highest/30">
                {MOCK_ORDERS.map(o => {
                  const { label, cls } = STATUS_CFG[o.status]
                  return (
                    <tr key={o.id} className="hover:bg-surface-high transition-colors">
                      <td className="px-6 py-4 font-mono text-text-muted">{o.id}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-text-primary">{o.client}</div>
                        <div className="text-[10px] text-gold-dim font-mono">{o.pair}</div>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold">{o.amount}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-sm text-[9px] font-black uppercase tracking-wider ${cls}`}>
                          {label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-text-muted">{o.time}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-auto p-4 bg-surface-low border-t border-surface-highest">
            <button className="w-full py-2 bg-surface-base hover:bg-surface-highest text-[10px] font-black uppercase tracking-widest text-text-muted transition-colors">
              Load Previous Transactions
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

          {/* Performance sparkline */}
          <section className="bg-surface-base p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-text-muted">Daily Peak</h3>
              <span className="text-xs font-black text-success">+22.4%</span>
            </div>
            <div className="relative h-16 w-full">
              <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
                <path d="M0 40 L0 30 L20 35 L40 20 L60 25 L80 5 L100 15 L100 40 Z" fill="rgba(240,185,11,0.1)" />
                <path d="M0 30 L20 35 L40 20 L60 25 L80 5 L100 15" fill="none" stroke="#F0B90B" strokeWidth="1.5" />
              </svg>
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}
