'use client'

import { useRouter } from 'next/navigation'

export default function OperationPage() {
  const router = useRouter()

  return (
    <div className="min-h-[calc(100dvh-7rem)] flex flex-col justify-center px-6 py-8 space-y-6">

      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="text-center space-y-2 mb-4">
        <h2 className="text-text-primary font-extrabold text-2xl tracking-tight uppercase">
          Que souhaitez-vous faire ?
        </h2>
        <p className="text-text-muted text-sm font-medium">
          Sélectionnez le type d'opération terminale
        </p>
      </div>

      {/* ── Action grid ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4">

        {/* Buy card */}
        <button
          onClick={() => router.push('/mobile/wallets?mode=achat')}
          className="group relative overflow-hidden bg-surface-low hover:bg-surface-base transition-colors p-6 rounded-lg text-left flex items-center gap-6 active:scale-95 duration-100 w-full"
        >
          <div className="w-16 h-16 rounded-lg bg-success/10 flex items-center justify-center flex-shrink-0 group-hover:bg-success/20 transition-colors">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#3FE397" stroke="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
            </svg>
          </div>
          <div className="flex-grow">
            <h3 className="font-black text-lg text-text-primary leading-tight tracking-tight">
              ACHETER DES ACTIFS
            </h3>
            <p className="text-text-muted text-xs mt-1 font-medium">
              Approvisionnez votre portefeuille via virement ou carte.
            </p>
          </div>
          {/* Right accent bar */}
          <div className="absolute right-0 top-0 h-full w-1 bg-success opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>

        {/* Sell card */}
        <button
          onClick={() => router.push('/mobile/wallets?mode=vente')}
          className="group relative overflow-hidden bg-surface-low hover:bg-surface-base transition-colors p-6 rounded-lg text-left flex items-center gap-6 active:scale-95 duration-100 w-full"
        >
          <div className="w-16 h-16 rounded-lg bg-danger/10 flex items-center justify-center flex-shrink-0 group-hover:bg-danger/20 transition-colors">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="#FFB4AB" stroke="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
            </svg>
          </div>
          <div className="flex-grow">
            <h3 className="font-black text-lg text-text-primary leading-tight tracking-tight">
              VENDRE DES ACTIFS
            </h3>
            <p className="text-text-muted text-xs mt-1 font-medium">
              Liquidez vos positions vers votre compte bancaire.
            </p>
          </div>
          {/* Right accent bar */}
          <div className="absolute right-0 top-0 h-full w-1 bg-danger opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>

      </div>

      {/* ── Portfolio Summary Card ─────────────────────────────────────── */}
      <div className="mt-8 bg-surface-highest/30 p-6 rounded-xl border border-surface-highest/10">
        <div className="flex justify-between items-end">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em]">Solde Disponible</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-text-primary tracking-tighter">14,250.45</span>
              <span className="font-mono text-sm text-text-muted font-bold">EUR</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-success uppercase tracking-[0.2em]">+2.45%</span>
            <span className="font-mono text-xs text-text-muted">Last 24h</span>
          </div>
        </div>
        {/* Asset mini list */}
        <div className="mt-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-gold" />
              <span className="font-mono text-xs font-bold text-text-primary">BTC / EUR</span>
            </div>
            <span className="font-mono text-xs text-text-primary">0.4521 BTC</span>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-success" />
              <span className="font-mono text-xs font-bold text-text-primary">ETH / EUR</span>
            </div>
            <span className="font-mono text-xs text-text-primary">12.842 ETH</span>
          </div>
        </div>
      </div>

      {/* Background blobs */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-[20%] -right-[20%] w-[60%] h-[60%] rounded-full bg-gold/5 blur-[120px]" />
        <div className="absolute -bottom-[20%] -left-[20%] w-[60%] h-[60%] rounded-full bg-success/5 blur-[120px]" />
      </div>

    </div>
  )
}
