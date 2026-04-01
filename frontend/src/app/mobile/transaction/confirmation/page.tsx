'use client'

import { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, Home } from 'lucide-react'

function GridBg() {
  return (
    <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-[-1] overflow-hidden">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
    </div>
  )
}

function ConfirmationContent() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const orderId   = searchParams.get('orderId') ?? ''
  const ref       = searchParams.get('ref') ?? '—'
  const amountDzd = searchParams.get('amountDzd') ?? '0'
  const currency  = searchParams.get('currency') ?? 'USDT'
  const type      = searchParams.get('type') ?? 'VENTE'
  const fromLabel = searchParams.get('fromLabel') ?? ''
  const toLabel   = searchParams.get('toLabel') ?? ''

  const isTransfer = type === 'TRANSFERT'
  const formattedAmount = parseFloat(amountDzd).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })
  const typeLabel = isTransfer
    ? `VIREMENT ${currency}`
    : type === 'VENTE'
    ? `VENTE ${currency}/DZD`
    : `ACHAT ${currency}/DZD`

  return (
    <>
      <GridBg />
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-gold/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-success/5 blur-[100px] rounded-full" />
      </div>

      <main className="min-h-[calc(100dvh-7rem)] px-6 flex flex-col items-center justify-center">
        <div className="w-full max-w-md flex flex-col items-center text-center">

          {/* Success visual */}
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gold/20 blur-3xl rounded-full scale-150" />
            <div className="relative w-24 h-24 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(240,185,11,0.3)]"
              style={{ background: 'linear-gradient(135deg, #ffd87f 0%, #f0b90b 100%)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#3f2e00" width="48" height="48">
                <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
              </svg>
            </div>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary mb-2 font-headline uppercase">
            Order Received
          </h1>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface-highest/50 rounded-sm mb-12">
            <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-gold-dim font-mono text-xs font-bold tracking-wider uppercase">
              Pending Confirmation
            </span>
          </div>

          {/* Real data grid */}
          <div className="w-full grid grid-cols-2 gap-px bg-surface-highest/10 rounded-lg overflow-hidden border border-surface-highest/10 mb-12">
            {isTransfer ? (
              <>
                <div className="bg-surface-base p-4 flex flex-col items-start gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Depuis</span>
                  <span className="font-mono text-xs text-gold">{fromLabel || '—'}</span>
                </div>
                <div className="bg-surface-base p-4 flex flex-col items-start gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Vers</span>
                  <span className="font-mono text-xs text-gold">{toLabel || '—'}</span>
                </div>
              </>
            ) : (
              <div className="bg-surface-base p-4 flex flex-col items-start gap-1 col-span-2">
                <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Order Reference</span>
                <span className="font-mono text-xs text-gold">{ref}</span>
              </div>
            )}
            <div className="bg-surface-base p-4 flex flex-col items-start gap-1">
              <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Type</span>
              <span className="font-mono text-xs text-text-primary">{typeLabel}</span>
            </div>
            <div className="bg-surface-base p-4 flex flex-col items-start gap-1">
              <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Est. Completion</span>
              <span className="font-mono text-sm text-text-primary">Instantané</span>
            </div>
          </div>

          {/* Amount summary */}
          <div className="w-full bg-surface-low p-6 rounded-lg border-l-2 border-gold mb-12 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <span className="text-xs text-text-muted uppercase font-bold tracking-wider">{isTransfer ? 'Montant' : 'Total DZD'}</span>
              <span className="font-mono text-xl font-bold text-gold">{formattedAmount} {isTransfer ? currency : 'DZD'}</span>
            </div>
            <div className="h-px bg-surface-highest/10" />
            <p className="text-xs text-text-muted leading-relaxed text-left italic">
              Votre ordre est en cours de traitement. Une fois validé, vos soldes seront mis à jour automatiquement dans le registre AURUM.
            </p>
          </div>

          {/* Actions */}
          <div className="w-full flex flex-col gap-3">
            <button
              onClick={() => orderId ? router.push(`/mobile/transaction/${orderId}`) : router.push('/mobile/historique')}
              className="text-[#3f2e00] font-bold py-4 px-6 rounded-sm w-full flex items-center justify-center gap-2 active:scale-95 transition-all shadow-lg uppercase tracking-wider text-sm"
              style={{ background: 'linear-gradient(135deg, #ffd87f 0%, #f0b90b 100%)' }}
            >
              <Eye size={18} />
              Suivre la transaction
            </button>
            <button
              onClick={() => router.push('/mobile/dashboard')}
              className="bg-surface-highest text-text-primary font-bold py-4 px-6 rounded-sm w-full flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-wider text-sm"
            >
              <Home size={16} />
              Retour au Terminal
            </button>
          </div>

        </div>
      </main>
    </>
  )
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ConfirmationContent />
    </Suspense>
  )
}
