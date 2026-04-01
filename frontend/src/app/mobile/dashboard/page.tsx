'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  EyeOff, Eye, TrendingUp, TrendingDown,
  PlusCircle, Banknote, RefreshCw, LayoutGrid,
  ArrowLeftRight, Loader2
} from 'lucide-react'
import { formatCurrency } from '@/lib/decimal'
import { useWallets, useAnalytics } from '@/lib/hooks'

// ─── Types ────────────────────────────────────────────────────────────────────
interface WalletBalance {
  id: string
  currency: string
  balanceNative: string
  balanceDzd: string
  change: number
  color: 'gold' | 'success' | 'danger'
}

interface RecentOrder {
  id: string; reference: string
  type: 'ACHAT' | 'VENTE' | 'TRANSFERT'
  currency: string; amount: string; time: string
  status: 'PENDING' | 'COMPLETED' | 'PARTIAL'
}

// ─── Couleur par devise ───────────────────────────────────────────────────────
function currencyColor(currency: string): 'gold' | 'success' | 'danger' {
  if (currency === 'EUR') return 'success'
  if (currency === 'CAD') return 'gold'
  return 'gold'
}

// ─── Mapping order status ─────────────────────────────────────────────────────
function mapOrderStatus(s: string): 'PENDING' | 'COMPLETED' | 'PARTIAL' {
  if (s === 'COMPLETED') return 'COMPLETED'
  if (s === 'PROCESSING' || s === 'PARTIAL') return 'PARTIAL'
  return 'PENDING'
}

// ─── Composants ───────────────────────────────────────────────────────────────
function BalanceCard({ wallet, masked }: { wallet: WalletBalance; masked: boolean }) {
  const isGold = wallet.color === 'gold'
  const isSuccess = wallet.color === 'success'

  return (
    <div className={`min-w-[160px] flex-1 bg-surface-base p-4 rounded-xl space-y-2 ${isGold ? 'border-l-2 border-gold' : ''
      }`}>
      <div className="flex justify-between items-start">
        <span className="font-mono text-xs text-text-muted">{wallet.currency}</span>
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${wallet.change > 0 ? 'text-success bg-success/10'
            : wallet.change < 0 ? 'text-danger bg-danger/10'
              : 'text-text-muted bg-surface-highest'
          }`}>
          {wallet.change > 0 ? '+' : ''}{wallet.change}%
        </span>
      </div>
      <div className="font-mono text-lg font-bold tracking-tighter">
        {masked ? '••••••' : formatCurrency(wallet.balanceNative, wallet.currency)}
      </div>
      <div className="h-1 w-full bg-surface-highest rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${isGold ? 'bg-gold' : isSuccess ? 'bg-success' : 'bg-danger'}`}
          style={{ width: '40%' }}
        />
      </div>
    </div>
  )
}

function OrderCard({ order, onClick }: { order: RecentOrder; onClick: () => void }) {
  const isBuy = order.type === 'ACHAT'
  const isTransfer = order.type === 'TRANSFERT'

  return (
    <div onClick={onClick} className={`bg-surface-base p-4 rounded-xl flex items-center justify-between gap-4 border-l-4 cursor-pointer active:scale-[0.98] transition-transform ${isBuy ? 'border-success/30' : isTransfer ? 'border-gold/30' : 'border-danger/30'
      }`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-sm bg-surface-highest flex items-center justify-center flex-shrink-0">
          {isBuy
            ? <TrendingUp size={18} className="text-success" />
            : isTransfer
              ? <ArrowLeftRight size={18} className="text-gold" />
              : <TrendingDown size={18} className="text-danger" />
          }
        </div>
        <div>
          <div className="font-mono text-sm font-bold">{order.reference}</div>
          <div className="text-[10px] text-text-muted">{order.type} · {order.time}</div>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className={`font-mono text-sm font-bold ${isBuy ? 'text-success' : isTransfer ? 'text-gold-light' : 'text-danger'
          }`}>
          {order.amount} <span className="text-xs text-text-muted">{order.currency}</span>
        </div>
        <span className={`badge text-[9px] mt-1 inline-block ${order.status === 'COMPLETED' ? 'badge-success'
            : order.status === 'PARTIAL' ? 'badge-partial'
              : 'badge-pending'
          }`}>
          {order.status === 'COMPLETED' ? 'Soldé' : order.status === 'PARTIAL' ? 'Partiel' : 'En attente'}
        </span>
      </div>
    </div>
  )
}

// ─── Page principale ──────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter()
  const [masked, setMasked] = useState(true)

  const { data: walletsData, isLoading: wLoading } = useWallets()
  const { data: analytics, isLoading: aLoading } = useAnalytics()

  const balances: WalletBalance[] = (walletsData?.wallets ?? []).map(w => ({
    id: w.id,
    currency: w.currency,
    balanceNative: w.totalNative.toFixed(2),
    balanceDzd: w.totalBalanceDzd.toFixed(2),
    change: 0,
    color: currencyColor(w.currency),
  }))

  const recentOrders: RecentOrder[] = (analytics?.recentOrders ?? []).slice(0, 3).map(o => ({
    id: o.id,
    reference: o.reference,
    type: (o.txType === 'ACHAT' ? 'ACHAT' : o.txType === 'VENTE' ? 'VENTE' : 'TRANSFERT') as RecentOrder['type'],
    currency: o.currency,
    amount: o.amount.toFixed(2),
    time: new Date(o.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    status: mapOrderStatus(o.status),
  }))

  const isLoading = wLoading || aLoading

  return (
    <div className="px-4 pt-6 pb-4 space-y-8">

      {/* ── Section Soldes ─────────────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-label-xs text-text-muted uppercase tracking-widest font-bold">Solde Total</h2>
          <button onClick={() => setMasked(m => !m)} className="text-gold-dim hover:opacity-80 transition-opacity">
            {masked ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="min-w-[160px] flex-1 bg-surface-base p-4 rounded-xl h-24 animate-pulse" />
            ))
            : balances.map(w => <BalanceCard key={w.id} wallet={w} masked={masked} />)
          }
        </div>
      </section>

      {/* ── Quick Actions ──────────────────────────────────────────────────── */}
      <section className="grid grid-cols-4 gap-3">
        {[
          { Icon: PlusCircle, label: 'Dépôt', action: () => router.push('/mobile/operation?type=depot') },
          { Icon: Banknote, label: 'Retrait', action: () => router.push('/mobile/operation?type=retrait') },
          { Icon: RefreshCw, label: 'Transfert', action: () => router.push('/mobile/operation?type=transfert') },
          { Icon: LayoutGrid, label: 'Plus', action: () => router.push('/mobile/wallets') },
        ].map(({ Icon, label, action }) => (
          <button key={label} onClick={action} className="flex flex-col items-center gap-2 active:scale-95 transition-transform">
            <div className="w-12 h-12 rounded-xl bg-surface-highest flex items-center justify-center text-gold-light hover:bg-surface-high transition-colors">
              <Icon size={20} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</span>
          </button>
        ))}
      </section>

      {/* ── Flux Commandes Récentes ─────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-label-xs text-text-muted uppercase tracking-widest font-bold">Commandes récentes</h2>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <span className="text-[10px] text-success font-bold tracking-widest">LIVE</span>
          </div>
        </div>
        <div className="space-y-3">
          {aLoading
            ? <div className="flex justify-center py-6"><Loader2 size={20} className="text-gold animate-spin" /></div>
            : recentOrders.length === 0
              ? <p className="text-center text-xs text-text-muted py-6">Aucune commande aujourd'hui</p>
              : recentOrders.map(order => <OrderCard key={order.id} order={order} onClick={() => router.push(`/mobile/transaction/${order.id}`)} />)
          }
        </div>
      </section>

      {/* ── FAB Nouvelle Opération ─────────────────────────────────────────── */}
      <button
        onClick={() => router.push('/mobile/operation')}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-xl bg-gold-gradient shadow-modal flex items-center justify-center text-[#251A00] active:scale-90 transition-transform z-40"
      >
        <ArrowLeftRight size={24} strokeWidth={2.5} />
      </button>
    </div>
  )
}
