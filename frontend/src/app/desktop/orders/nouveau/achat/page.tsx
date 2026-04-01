'use client'

import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useWallets } from '@/lib/hooks'

// ─── Currency SVG icons ───────────────────────────────────────────────────────

function IconUSD() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="19" stroke="#F0B90B" strokeWidth="1.5" />
      <text x="20" y="27" textAnchor="middle" fill="#F0B90B" fontSize="20" fontWeight="900" fontFamily="monospace">$</text>
    </svg>
  )
}

function IconEUR() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="19" stroke="#F0B90B" strokeWidth="1.5" />
      <text x="20" y="27" textAnchor="middle" fill="#F0B90B" fontSize="20" fontWeight="900" fontFamily="monospace">€</text>
    </svg>
  )
}

function IconCAD() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="19" stroke="#F0B90B" strokeWidth="1.5" />
      <text x="20" y="25" textAnchor="middle" fill="#F0B90B" fontSize="13" fontWeight="900" fontFamily="monospace">C$</text>
    </svg>
  )
}

function IconVirement() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <rect x="1" y="1" width="38" height="38" rx="2" stroke="#F0B90B" strokeWidth="1.5" />
      {/* bank columns */}
      <rect x="9" y="18" width="4" height="12" fill="#F0B90B" opacity="0.9" />
      <rect x="18" y="18" width="4" height="12" fill="#F0B90B" opacity="0.9" />
      <rect x="27" y="18" width="4" height="12" fill="#F0B90B" opacity="0.9" />
      {/* base */}
      <rect x="7" y="30" width="26" height="2.5" fill="#F0B90B" />
      {/* roof */}
      <polygon points="5,17 20,8 35,17" fill="#F0B90B" opacity="0.9" />
    </svg>
  )
}

function IconRedotpay() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      <rect x="1" y="8" width="38" height="24" rx="3" stroke="#F0B90B" strokeWidth="1.5" />
      <rect x="1" y="14" width="38" height="6" fill="#F0B90B" opacity="0.25" />
      <rect x="7" y="24" width="10" height="3" rx="1" fill="#F0B90B" opacity="0.7" />
      <rect x="20" y="24" width="6" height="3" rx="1" fill="#F0B90B" opacity="0.4" />
      <circle cx="30" cy="13" r="3" fill="#F0B90B" opacity="0.5" />
      <circle cx="34" cy="13" r="3" fill="#F0B90B" opacity="0.9" />
    </svg>
  )
}

function IconBinance() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
      {/* BNB diamond shape */}
      <polygon points="20,4 30,12 36,20 30,28 20,36 10,28 4,20 10,12" stroke="#F0B90B" strokeWidth="1.5" fill="none" />
      <polygon points="20,10 26,16 20,22 14,16" fill="#F0B90B" opacity="0.85" />
      <polygon points="20,18 26,24 20,30 14,24" fill="#F0B90B" opacity="0.85" />
      <rect x="17" y="14" width="6" height="12" rx="1" fill="#F0B90B" opacity="0.3" />
    </svg>
  )
}

function WalletIcon({ type }: { type: string }) {
  if (type === 'ESPECE_USD') return <IconUSD />
  if (type === 'ESPECE_EUR') return <IconEUR />
  if (type === 'ESPECE_CAD') return <IconCAD />
  if (type === 'EUR_VIREMENT') return <IconVirement />
  if (type === 'REDOTPAY') return <IconRedotpay />
  if (type === 'BINANCE') return <IconBinance />
  return <IconUSD />
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AchatPortfolioPage() {
  const router = useRouter()
  const { data, isLoading } = useWallets()
  const wallets = data?.wallets ?? []

  return (
    <div className="min-h-full bg-surface-lowest flex flex-col">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="px-8 py-6 border-b border-surface-base flex items-center gap-6">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 flex items-center justify-center bg-surface-base hover:bg-surface-high transition-colors rounded-sm"
        >
          <ArrowLeft size={20} className="text-gold" />
        </button>
        <div>
          <h1 className="text-2xl font-black tracking-tight uppercase text-text-primary">
            Sélection du Portefeuille
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">Flux d'opération:</span>
            <span className="font-mono text-[10px] text-gold font-bold uppercase tracking-widest">ACHAT</span>
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 py-12">
        {isLoading ? (
          <div className="flex flex-col items-center gap-4 py-24">
            <Loader2 className="text-gold animate-spin" size={32} />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold/60">Localisation des nœuds...</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-6 w-full max-w-4xl">
            {wallets.map((w, idx) => (
              <Link
                key={w.id}
                href={`/desktop/orders/nouveau/achat/${w.id}`}
                className="group relative bg-surface-base p-8 hover:bg-surface-high transition-all duration-300 flex flex-col justify-between h-64 border-l-4 border-transparent hover:border-gold shadow-card overflow-hidden"
              >
                <div className="flex justify-between items-start">
                  <WalletIcon type={w.type} />
                  <span className="font-mono text-[10px] text-text-muted opacity-40 uppercase">
                    {String(idx + 1).padStart(2, '0')} / {w.type}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold mb-1 text-text-primary group-hover:text-gold transition-colors uppercase">
                    {w.label}
                  </h3>
                  <p className="text-text-muted text-sm opacity-70">
                    Règlement en {w.currency} via le réseau {w.type.split('_')[0]}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Terminal Info */}
        <div className="mt-12 w-full max-w-4xl flex justify-between items-center text-text-muted/40">
          <div className="flex gap-8">
            <div className="flex flex-col">
              <span className="font-mono text-[10px] uppercase">Node ID</span>
              <span className="font-mono text-xs">KX-POS-0842-FR</span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-[10px] uppercase">Latency</span>
              <span className="font-mono text-xs">14ms</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="font-mono text-[10px] uppercase">Session Status</span>
            <span className="font-mono text-xs text-gold/60 uppercase">System Active</span>
          </div>
        </div>
      </main>
    </div>
  )
}
