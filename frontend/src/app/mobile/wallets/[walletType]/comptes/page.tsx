'use client'

import { useState, Suspense } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { CheckCircle, Plus, Building2, Lock, Copy, Loader2 } from 'lucide-react'
import { useWallets } from '@/lib/hooks'

// ─── Labels par type de wallet ────────────────────────────────────────────────
const WALLET_LABELS: Record<string, { name: string; currency: string; identifierLabel: string; gateway: string }> = {
  ESPECE_USD:    { name: 'Espèce USD',   currency: 'USD',  identifierLabel: 'Caisse',     gateway: 'Cash Gateway'   },
  ESPECE_EUR:    { name: 'Espèce EUR',   currency: 'EUR',  identifierLabel: 'Caisse',     gateway: 'Cash Gateway'   },
  ESPECE_CAD:    { name: 'Espèce CAD',   currency: 'CAD',  identifierLabel: 'Caisse',     gateway: 'Cash Gateway'   },
  EUR_VIREMENT:  { name: 'EUR Virement', currency: 'EUR',  identifierLabel: 'IBAN',       gateway: 'Fiat Gateway'   },
  REDOTPAY:      { name: 'Redotpay',     currency: 'USDT', identifierLabel: 'ID Compte',  gateway: 'Crypto Gateway' },
  BINANCE:       { name: 'Binance',      currency: 'USDT', identifierLabel: 'UID',        gateway: 'CEX Gateway'    },
}

// ─── Composant carte compte ───────────────────────────────────────────────────
function AccountCard({
  account,
  isSelected,
  identifierLabel,
  onSelect,
}: {
  account: { id: string; label: string; identifier: string | null; balanceNative: number; currency: string; isActive?: boolean; note?: string }
  isSelected: boolean
  identifierLabel: string
  onSelect: () => void
}) {
  const inactive = !account.isActive

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).catch(() => {})
  }

  return (
    <div
      onClick={inactive ? undefined : onSelect}
      className={`relative bg-surface-base p-5 rounded-lg shadow-xl overflow-hidden group
        transition-all duration-200 active:scale-[0.98]
        ${inactive
          ? 'opacity-50 cursor-not-allowed'
          : isSelected
            ? 'border-l-2 border-gold cursor-pointer'
            : 'border-l-2 border-transparent hover:bg-surface-high cursor-pointer'
        }`}
    >
      {/* Active indicator (ping) — only on selected */}
      {isSelected && !inactive && (
        <div className="absolute top-3 right-3">
          <span className="flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-gold" />
          </span>
        </div>
      )}

      {/* Header: icon + name + status */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${
            isSelected ? 'bg-gold/10' : 'bg-surface-highest'
          }`}>
            {inactive
              ? <Lock size={18} className="text-text-muted" />
              : <Building2 size={20} className={isSelected ? 'text-gold-dim' : 'text-text-muted'} />
            }
          </div>
          <div>
            <h3 className="font-bold text-text-primary tracking-wide text-sm">{account.label}</h3>
            {inactive ? (
              <span className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Inactif</span>
            ) : (
              <span className="text-[10px] text-success font-bold uppercase tracking-widest">
                {isSelected ? 'Sélectionné' : 'Compte Actif'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Identifier row */}
      <div className="bg-surface-low p-3 rounded-sm border border-surface-highest/10 mb-3">
        <label className="text-[10px] uppercase text-text-muted font-bold tracking-tighter mb-1 block">
          {identifierLabel}
        </label>
        <div className="flex justify-between items-center">
          <span className="font-mono text-sm font-medium tracking-tight text-text-primary truncate">
            {account.identifier}
          </span>
          {!inactive && (
            <button
              onClick={e => { e.stopPropagation(); copyToClipboard(account.identifier ?? '') }}
              className="text-gold ml-2 flex-shrink-0"
            >
              <Copy size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Balance + note row */}
      <div className="flex justify-between items-end">
        <div>
          <span className="text-[10px] uppercase text-text-muted font-bold block mb-1">Solde disponible</span>
          <span className="font-mono text-sm font-bold text-text-primary">
            {account.balanceNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}{' '}
            <span className="text-text-muted text-xs font-normal">{account.currency}</span>
          </span>
        </div>
        {account.note && (
          <div className="text-right max-w-[50%]">
            <span className="text-[10px] text-text-muted italic truncate block">{account.note}</span>
          </div>
        )}
      </div>

      {/* Check */}
      {isSelected && !inactive && (
        <div className="absolute right-4 bottom-4">
          <CheckCircle size={18} className="text-gold fill-gold/20" />
        </div>
      )}
    </div>
  )
}

// ─── Inner content ────────────────────────────────────────────────────────────
function ComptesContent() {
  const router      = useRouter()
  const params      = useParams()
  const searchParams = useSearchParams()

  const walletType   = (params.walletType as string)?.toUpperCase()
  const mode         = searchParams.get('mode') ?? 'achat'

  const walletInfo  = WALLET_LABELS[walletType] ?? { name: walletType, currency: 'DZD', identifierLabel: 'Compte', gateway: 'Gateway' }

  const { data: walletsData, isLoading } = useWallets()
  const walletData  = walletsData?.wallets.find(w => w.type === walletType)
  const accounts    = walletData?.accounts ?? []

  const [selectedId, setSelectedId] = useState<string | null>(null)

  function handleConfirm() {
    if (!selectedId) return
    router.push(`/mobile/transaction/nouveau?wallet=${walletType}&account=${selectedId}&mode=${mode}`)
  }

  return (
    <div className="px-4 pt-6 pb-6 max-w-md mx-auto">

      {/* Section header */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-gold text-xs font-bold tracking-widest uppercase">
            {walletInfo.gateway}
          </span>
          <div className="h-[1px] flex-1 bg-surface-highest" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-text-primary">
          Sélection Compte {walletInfo.name}
        </h2>
        <p className="text-text-muted text-sm mt-1">
          Choisissez le compte pour cette opération{' '}
          <span className="text-gold font-bold uppercase text-xs">{mode}</span>.
        </p>
      </section>

      {/* Liste des comptes */}
      <div className="space-y-4 mb-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 size={24} className="text-gold animate-spin" />
          </div>
        ) : accounts.map(account => (
          <AccountCard
            key={account.id}
            account={{ ...account, isActive: true }}
            isSelected={selectedId === account.id}
            identifierLabel={walletInfo.identifierLabel}
            onSelect={() => setSelectedId(account.id)}
          />
        ))}

        {/* Ajouter un compte */}
        <button className="w-full py-4 border-2 border-dashed border-surface-highest rounded-lg flex flex-col items-center justify-center gap-2 text-text-muted hover:border-gold hover:text-gold transition-colors group">
          <Plus size={28} className="group-hover:scale-110 transition-transform" />
          <span className="text-xs font-bold uppercase tracking-widest">
            Lier un nouveau compte
          </span>
        </button>
      </div>

      {/* Security reminder */}
      <div className="mb-6 p-4 bg-surface-low rounded border border-surface-highest/10">
        <div className="flex items-start gap-3">
          <span className="text-gold mt-0.5 flex-shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </span>
          <div>
            <h4 className="text-xs font-bold text-text-primary uppercase mb-1">Rappel de Sécurité</h4>
            <p className="text-[11px] text-text-muted leading-relaxed">
              Le nom du titulaire doit correspondre exactement au profil{' '}
              <span className="text-gold font-bold">AURUM</span> pour éviter tout rejet.
            </p>
          </div>
        </div>
      </div>

      {/* Bouton confirmer */}
      <button
        onClick={handleConfirm}
        disabled={!selectedId}
        className="btn-primary w-full"
      >
        Confirmer le compte
      </button>
    </div>
  )
}

// ─── Page avec Suspense ───────────────────────────────────────────────────────
export default function ComptesPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ComptesContent />
    </Suspense>
  )
}
