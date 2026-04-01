'use client'

import { TrendingUp, TrendingDown, Activity, Eye, EyeOff, Loader2, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAnalytics, useWallets } from '@/lib/hooks'

export default function AnalyticsMobilePage() {
  const router = useRouter()
  const [masked, setMasked] = useState(false)

  const { data: analytics, isLoading: analyticsLoading } = useAnalytics()
  const { data: walletsData, isLoading: walletsLoading  } = useWallets()

  const isLoading  = analyticsLoading || walletsLoading
  const wallets    = walletsData?.wallets ?? []
  const totalDzd   = wallets.reduce((s, w) => s + w.totalBalanceDzd, 0)
  const volumeDzd  = analytics?.month.volumeDzd ?? 0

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

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="text-gold animate-spin" />
        </div>
      ) : (
        <>
          {/* Bento KPI */}
          <div className="grid grid-cols-2 gap-3">
            {/* Volume mensuel */}
            <div className="col-span-2 bg-surface-low rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Volume mensuel</p>
                <Activity size={14} className="text-gold" />
              </div>
              <p className="font-mono text-3xl font-bold text-gold tracking-tight">
                {masked ? '••••••••' : volumeDzd.toLocaleString('fr-DZ', { maximumFractionDigits: 0 })}
                <span className="text-lg ml-2 text-text-secondary">DZD</span>
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <TrendingUp size={11} className="text-success" />
                <span className="font-mono text-xs text-success font-bold">{analytics?.month.transactions ?? 0} txn</span>
                <span className="text-xs text-text-muted">ce mois</span>
              </div>
              <div className="mt-3 h-1.5 bg-surface-highest rounded-full overflow-hidden">
                <div className="h-full w-3/4 bg-gold-gradient rounded-full" />
              </div>
            </div>

            {/* Actifs totaux */}
            <div className="bg-surface-low rounded-xl p-4">
              <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-2">Actifs totaux</p>
              <p className="font-mono text-xl font-bold text-text-primary">
                {masked ? '••••' : totalDzd.toLocaleString('fr-DZ', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-[10px] text-text-muted font-mono mt-0.5">DZD équiv.</p>
            </div>

            {/* Ordres today */}
            <div className="bg-surface-low rounded-xl p-4">
              <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-2">Ordres aujourd'hui</p>
              <div className="flex items-center gap-1.5">
                <TrendingUp size={13} className="text-success" />
                <p className="font-mono text-xl font-bold text-success">
                  {masked ? '••••' : analytics?.today.ordersCreated ?? 0}
                </p>
              </div>
              <p className="text-[10px] text-text-muted font-mono mt-0.5">
                {analytics?.today.ordersPending ?? 0} en attente
              </p>
            </div>
          </div>

          {/* Wallets */}
          <div>
            <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3">
              Comptes &amp; Liquidités
            </p>
            <div className="space-y-2">
              {wallets.map(w => (
                <button key={w.type} onClick={() => router.push('/mobile/wallets')}
                  className="w-full bg-surface-low rounded-xl p-4 flex items-center gap-3 hover:bg-surface-base active:scale-[0.98] transition-all text-left">
                  <div className="w-9 h-9 rounded-lg bg-surface-highest flex items-center justify-center flex-shrink-0">
                    <span className="font-mono text-[10px] font-bold text-gold-dim">{w.currency}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-text-primary">{w.label}</p>
                    <p className="font-mono text-[10px] text-text-muted uppercase tracking-wider">
                      {w.accounts.length} compte{w.accounts.length > 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-mono text-sm font-bold text-text-primary">
                      {masked ? '••••••' : w.totalNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="font-mono text-[10px] text-text-muted">{w.currency}</p>
                  </div>
                  <ChevronRight size={14} className="text-text-muted flex-shrink-0 ml-1" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}

    </div>
  )
}
