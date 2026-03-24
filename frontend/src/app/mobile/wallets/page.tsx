'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Wallet, Network, Zap, Building2, DollarSign, Euro, Loader2 } from 'lucide-react'
import { Suspense } from 'react'
import { useWallets } from '@/lib/hooks'
import type { ApiWallet } from '@/lib/hooks'

// ─── Config statique par type ─────────────────────────────────────────────────
const WALLET_STATIC: Record<string, { label: string; description: string; Icon: React.ElementType }> = {
  ESPECE_USD:   { label: 'Espèce',     description: 'Liquidités physiques',                Icon: DollarSign },
  BINANCE:      { label: 'Binance',    description: 'CEX exchange ecosystem',              Icon: Network    },
  REDOTPAY:     { label: 'Redotpay',   description: 'Crypto debit & global payments',      Icon: Zap        },
  EUR_VIREMENT: { label: 'EUR',        description: 'Fiat banking & SEPA rails',           Icon: Building2  },
  ESPECE_EUR:   { label: 'Espèce EUR', description: 'Liquidités physiques en euros',       Icon: Euro       },
  ESPECE_CAD:   { label: 'Espèce CAD', description: 'Liquidités en dollars canadiens',     Icon: DollarSign },
}

// ─── Composant carte wallet ───────────────────────────────────────────────────
function WalletCard({ wallet, onClick }: { wallet: ApiWallet; onClick: () => void }) {
  const cfg   = WALLET_STATIC[wallet.type] ?? { label: wallet.label, description: '', Icon: Wallet }
  const Icon  = cfg.Icon
  const count = wallet.accounts.length

  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col justify-between p-5 h-48 bg-surface-base transition-all duration-200 cursor-pointer overflow-hidden active:scale-[0.97] hover:border-b-2 hover:border-gold"
    >
      <div className="absolute top-2 right-2 opacity-20 group-hover:opacity-30 transition-opacity">
        <Icon size={32} />
      </div>
      <div className="mt-auto">
        <div className="mb-3 w-10 h-10 flex items-center justify-center bg-surface-highest rounded-sm">
          <Icon size={20} className="text-gold" />
        </div>
        <h3 className="text-lg font-bold text-text-primary font-headline">{cfg.label}</h3>
        <p className="font-mono text-xs font-bold text-text-primary mt-1.5">
          {wallet.totalNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}{' '}
          <span className="text-text-muted font-normal">{wallet.currency}</span>
        </p>
        <p className="text-[10px] text-text-muted mt-1">
          {count} compte{count > 1 ? 's' : ''}
        </p>
      </div>
    </button>
  )
}

// ─── Inner page (needs Suspense for useSearchParams) ─────────────────────────
function WalletsContent() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const mode         = searchParams.get('mode') ?? 'achat'

  const { data, isLoading } = useWallets()
  const wallets = data?.wallets ?? []

  const modeLabels: Record<string, string> = {
    achat:     'ACHAT',
    vente:     'VENTE',
    transfert: 'TRANSFERT',
    espece:    'ESPÈCES',
  }

  return (
    <div className="px-4 pt-6 pb-4">

      {/* Status bar */}
      <div className="mb-10 flex items-center justify-between bg-surface-low p-4 rounded-lg">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-text-muted">System Status</span>
        </div>
        <span className="text-[11px] font-bold text-success tracking-wider">
          {modeLabels[mode] ?? 'OPÉRATION'}
        </span>
      </div>

      {/* Titre */}
      <div className="mb-8">
        <h1 className="text-3xl font-headline font-extrabold tracking-tight text-text-primary leading-tight">
          Portfolio<br /><span className="text-gold">Selection</span>
        </h1>
        <p className="text-text-muted text-sm mt-2 max-w-[200px]">
          Choisissez un portefeuille pour cette opération.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 size={28} className="text-gold animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {wallets.map(wallet => (
            <WalletCard
              key={wallet.type}
              wallet={wallet}
              onClick={() => router.push(`/mobile/wallets/${wallet.type}/comptes?mode=${mode}`)}
            />
          ))}
        </div>
      )}

      <div className="mt-12 p-6 bg-surface-low rounded-lg relative overflow-hidden">
        <p className="text-[10px] font-mono text-gold uppercase tracking-[0.25em] mb-2">Portfolio Insights</p>
        <p className="text-sm text-text-muted leading-relaxed">
          Vue agrégée de votre liquidité multi-plateforme. Sélectionnez une entité pour initier{' '}
          <span className="text-text-primary font-semibold">une transaction précise</span>{' '}
          ou gérer la sécurité du coffre.
        </p>
      </div>
    </div>
  )
}

export default function WalletsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <WalletsContent />
    </Suspense>
  )
}
