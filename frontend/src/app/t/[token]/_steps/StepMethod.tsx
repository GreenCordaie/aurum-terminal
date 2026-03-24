import { ChevronLeft, ArrowRight } from 'lucide-react'
import type { StepProps, TransferMethod } from './types'
import { WALLET_CFG, getMethodOptions } from './types'

export function StepMethod({ state, update, onNext, onBack }: StepProps) {
  if (!state.wallet) return null
  const options  = getMethodOptions(state.wallet)
  const cfg      = WALLET_CFG[state.wallet]

  function choose(method: TransferMethod) {
    update({ method })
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
            Méthode de transfert
          </h2>
          <p className={`text-xs font-bold ${cfg.color}`}>{cfg.label}</p>
        </div>
      </div>

      <div className="space-y-3">
        {options.map(opt => (
          <button
            key={opt.value}
            onClick={() => choose(opt.value)}
            className="group w-full p-5 bg-surface-low hover:bg-surface-base border border-surface-highest hover:border-gold/30 rounded-lg text-left flex items-center gap-4 transition-all active:scale-[0.98]"
          >
            <div className="flex-1">
              <div className="font-bold text-sm text-text-primary mb-1">{opt.label}</div>
              <div className="text-xs text-text-muted leading-relaxed">{opt.sub}</div>
            </div>
            <ArrowRight size={16} className="text-text-muted group-hover:text-gold transition-colors flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  )
}
