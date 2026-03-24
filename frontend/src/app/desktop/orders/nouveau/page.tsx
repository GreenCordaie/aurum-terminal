import Link from 'next/link'

export default function NouvelleTransactionPage() {
  return (
    <div className="min-h-full bg-surface-lowest flex flex-col">

      {/* ── Main content ─────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 py-20">

        {/* Header */}
        <div className="max-w-5xl w-full text-center mb-16">
          <h1 className="font-black text-5xl tracking-tight mb-4 uppercase text-text-primary">
            Choisissez votre opération
          </h1>
          <div className="h-1 w-24 bg-gold mx-auto" />
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-2 gap-8 w-full max-w-5xl">

          {/* ── ACHETER ───────────────────────────────────────────────── */}
          <Link
            href="/desktop/orders/nouveau/achat"
            className="group relative cursor-pointer bg-surface-base hover:bg-surface-highest hover:ring-1 hover:ring-gold p-12 transition-all duration-300 flex flex-col items-center text-center"
          >
            {/* Icon */}
            <div className="mb-8 w-20 h-20 rounded-full flex items-center justify-center bg-surface-highest group-hover:bg-gold/10 transition-colors">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F0B90B" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="16"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
            </div>

            {/* Title + description */}
            <h2 className="font-extrabold text-2xl tracking-wide mb-4 uppercase">
              ACHETER DES ACTIFS
            </h2>
            <p className="text-text-muted leading-relaxed max-w-[280px]">
              Obtenez des devises digitales en quelques minutes
            </p>

            {/* CTA (appears on hover) */}
            <div className="mt-12 w-full">
              <div className="bg-gold-gradient py-4 text-[#251A00] font-bold uppercase tracking-widest text-sm shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Accéder au terminal
              </div>
            </div>

            {/* OP badge */}
            <div className="absolute top-4 right-4 opacity-20 group-hover:opacity-100 transition-opacity">
              <span className="font-mono text-[10px] text-gold tracking-tighter">OP_TYPE: BUY_ORD</span>
            </div>
          </Link>

          {/* ── VENDRE ────────────────────────────────────────────────── */}
          <Link
            href="/desktop/orders/nouveau/vente"
            className="group relative cursor-pointer bg-surface-base hover:bg-surface-highest hover:ring-1 hover:ring-gold p-12 transition-all duration-300 flex flex-col items-center text-center"
          >
            {/* Icon */}
            <div className="mb-8 w-20 h-20 rounded-full flex items-center justify-center bg-surface-highest group-hover:bg-gold/10 transition-colors">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F0B90B" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
            </div>

            {/* Title + description */}
            <h2 className="font-extrabold text-2xl tracking-wide mb-4 uppercase">
              VENDRE DES ACTIFS
            </h2>
            <p className="text-text-muted leading-relaxed max-w-[280px]">
              Convertissez vos devises digitales en monnaie locale
            </p>

            {/* CTA (appears on hover) */}
            <div className="mt-12 w-full">
              <div className="bg-gold-gradient py-4 text-[#251A00] font-bold uppercase tracking-widest text-sm shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                Accéder au terminal
              </div>
            </div>

            {/* OP badge */}
            <div className="absolute top-4 right-4 opacity-20 group-hover:opacity-100 transition-opacity">
              <span className="font-mono text-[10px] text-gold tracking-tighter">OP_TYPE: SELL_ORD</span>
            </div>
          </Link>

        </div>

        {/* Bottom divider */}
        <div className="mt-16 flex items-center gap-4 opacity-30">
          <div className="h-px w-12 bg-text-muted" />
          <span className="font-mono text-xs tracking-widest uppercase">Encryption Active</span>
          <div className="h-px w-12 bg-text-muted" />
        </div>

      </main>

      {/* ── Footer terminal ───────────────────────────────────────────── */}
      <footer className="py-6 flex justify-center items-center border-t border-surface-base">
        <div className="font-mono text-[10px] text-text-muted/40 tracking-[0.3em] uppercase">
          AURUM TERMINAL v4.2.0 —{' '}
          <span className="text-gold/60">System Ready</span>
        </div>
      </footer>

    </div>
  )
}
