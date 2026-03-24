import type { StepProps } from './types'

export function StepOperation({ update, onNext }: StepProps) {
  function choose(op: 'ACHAT' | 'VENTE') {
    update({ operation: op })
    onNext()
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2 mb-2">
        <h2 className="font-extrabold text-2xl tracking-tight uppercase text-text-primary">
          Que souhaitez-vous faire ?
        </h2>
        <p className="text-text-muted text-sm">Sélectionnez le type d'opération</p>
      </div>

      <div className="space-y-4">
        {/* ACHAT */}
        <button
          onClick={() => choose('ACHAT')}
          className="group relative overflow-hidden bg-surface-low hover:bg-surface-base transition-colors p-6 rounded-lg text-left flex items-center gap-5 active:scale-95 duration-100 w-full"
        >
          <div className="w-14 h-14 rounded-lg bg-success/10 flex items-center justify-center flex-shrink-0 group-hover:bg-success/20 transition-colors">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="#3FE397">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
            </svg>
          </div>
          <div className="flex-grow">
            <h3 className="font-black text-lg text-text-primary leading-tight">ACHETER DES ACTIFS</h3>
            <p className="text-text-muted text-xs mt-1">Approvisionnez votre portefeuille via virement ou espèces.</p>
          </div>
          <div className="absolute right-0 top-0 h-full w-1 bg-success opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>

        {/* VENTE */}
        <button
          onClick={() => choose('VENTE')}
          className="group relative overflow-hidden bg-surface-low hover:bg-surface-base transition-colors p-6 rounded-lg text-left flex items-center gap-5 active:scale-95 duration-100 w-full"
        >
          <div className="w-14 h-14 rounded-lg bg-danger/10 flex items-center justify-center flex-shrink-0 group-hover:bg-danger/20 transition-colors">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="#FFB4AB">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z"/>
            </svg>
          </div>
          <div className="flex-grow">
            <h3 className="font-black text-lg text-text-primary leading-tight">VENDRE DES ACTIFS</h3>
            <p className="text-text-muted text-xs mt-1">Liquidez vos positions vers votre compte bancaire.</p>
          </div>
          <div className="absolute right-0 top-0 h-full w-1 bg-danger opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      </div>
    </div>
  )
}
