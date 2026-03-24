import { ChevronLeft } from 'lucide-react'
import type { StepProps, WalletType } from './types'
import { WALLET_CFG } from './types'

const WALLETS = Object.entries(WALLET_CFG) as [WalletType, typeof WALLET_CFG[WalletType]][]

export function StepWallet({ state, update, onNext, onBack }: StepProps) {
  function choose(type: WalletType) {
    update({ wallet: type, method: null })
    onNext()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-surface-base rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-text-muted" />
        </button>
        <div>
          <h2 className="font-extrabold text-xl tracking-tight uppercase text-text-primary">
            Portefeuille
          </h2>
          <p className="text-text-muted text-xs">
            {state.operation === 'ACHAT' ? 'Actif à acquérir' : 'Actif à céder'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {WALLETS.map(([type, cfg]) => (
          <button
            key={type}
            onClick={() => choose(type)}
            className={`p-4 text-left rounded-lg border bg-surface-low hover:bg-surface-base transition-all active:scale-95 ${cfg.border} border-opacity-20 hover:border-opacity-60`}
          >
            <div className="text-2xl mb-2">{cfg.emoji}</div>
            <div className={`text-xs font-black uppercase tracking-widest leading-tight ${cfg.color}`}>
              {cfg.label}
            </div>
            <div className="text-[10px] text-text-muted mt-0.5 font-mono">{cfg.currency}</div>
            <div className="text-[9px] text-text-muted/60 mt-1 leading-tight">{cfg.description}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
