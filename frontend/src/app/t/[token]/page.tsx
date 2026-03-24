'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Loader2, Clock, XCircle, ShieldCheck, CheckCircle } from 'lucide-react'
import { getDeviceFingerprint, getSessionId } from '@/lib/fingerprint'

import type { WizardState, WizardStep, RatesMap, CustomRate } from './_steps/types'
import { needsMethod, MOCK_RATES } from './_steps/types'
import { StepOperation }   from './_steps/StepOperation'
import { StepWallet }      from './_steps/StepWallet'
import { StepMethod }      from './_steps/StepMethod'
import { StepMontant }     from './_steps/StepMontant'
import { StepCompte }      from './_steps/StepCompte'
import { StepCoordonnees } from './_steps/StepCoordonnees'
import { StepRecap }       from './_steps/StepRecap'
import { StepConfirmation } from './_steps/StepConfirmation'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

type TokenPhase = 'loading' | 'ready' | 'expired' | 'consumed' | 'invalid' | 'wrong_device'

const INITIAL_STATE: WizardState = {
  operation: null, wallet: null, method: null, montant: '',
  client: { nom: '', prenom: '', telephone: '', iban: '', adresseWallet: '' },
  rates: null, customRate: null,
  queueNumber: null, orderRef: null, orderStatus: null,
}

// ─── Error screen ─────────────────────────────────────────────────────────────
function ErrorScreen({ phase }: { phase: TokenPhase }) {
  const cfg = {
    expired:      { Icon: Clock,       color: 'text-warning', title: 'Lien expiré',            sub: "Ce lien QR a expiré. Demandez un nouveau lien à l'agent." },
    consumed:     { Icon: CheckCircle, color: 'text-success', title: 'Déjà validé',             sub: 'Cette transaction a déjà été validée.' },
    invalid:      { Icon: XCircle,     color: 'text-danger',  title: 'Lien invalide',           sub: "Ce lien est invalide ou n'existe pas." },
    wrong_device: { Icon: ShieldCheck, color: 'text-danger',  title: 'Appareil non reconnu',   sub: 'Ce lien est verrouillé sur un autre appareil.' },
  } as const
  const { Icon, color, title, sub } = cfg[phase as keyof typeof cfg] ?? cfg.invalid

  return (
    <div className="flex flex-col items-center gap-5 text-center py-12">
      <div className="w-16 h-16 rounded-2xl bg-surface-low flex items-center justify-center">
        <Icon size={32} className={color} />
      </div>
      <div>
        <h2 className={`text-xl font-bold ${color}`}>{title}</h2>
        <p className="text-sm text-text-muted mt-2 max-w-xs leading-relaxed">{sub}</p>
      </div>
    </div>
  )
}

// ─── Step flow ────────────────────────────────────────────────────────────────
function getFlow(state: WizardState): WizardStep[] {
  const steps: WizardStep[] = ['OPERATION', 'WALLET']
  if (needsMethod(state.wallet)) steps.push('METHOD')
  steps.push('MONTANT')
  if (state.operation === 'VENTE') steps.push('COMPTE')
  steps.push('COORDONNEES', 'RECAP', 'CONFIRMATION')
  return steps
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function TokenPage() {
  const { token }                 = useParams<{ token: string }>()
  const [phase, setPhase]         = useState<TokenPhase>('loading')
  const [step, setStep]           = useState<WizardStep>('OPERATION')
  const [state, setState]         = useState<WizardState>(INITIAL_STATE)

  // 1. Lock token on mount
  useEffect(() => {
    async function lock() {
      try {
        const fingerprint = await getDeviceFingerprint()
        const sessionId   = getSessionId()
        const res = await fetch(`${API_URL}/api/tokens/${token}/lock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ fingerprint, sessionId }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          if      (data.code === 'TOKEN_EXPIRED')  setPhase('expired')
          else if (data.code === 'TOKEN_CONSUMED') setPhase('consumed')
          else if (data.code === 'WRONG_DEVICE')   setPhase('wrong_device')
          else                                      setPhase('invalid')
          return
        }

        // Le serveur retourne { rates, customRate } — fallback MOCK_RATES si DB vide
        const rates:      RatesMap | null   = data.rates      ?? MOCK_RATES
        const customRate: CustomRate | null = data.customRate ?? null

        setState(prev => ({ ...prev, rates, customRate }))
        setPhase('ready')
      } catch {
        setPhase('invalid')
      }
    }
    lock()
  }, [token])

  function update(partial: Partial<WizardState>) {
    setState(prev => ({ ...prev, ...partial }))
  }

  function onNext() {
    const flow = getFlow(state)
    const idx  = flow.indexOf(step)
    if (idx < flow.length - 1) setStep(flow[idx + 1])
  }

  function onBack() {
    const flow = getFlow(state)
    const idx  = flow.indexOf(step)
    if (idx > 0) setStep(flow[idx - 1])
  }

  // 2. Submit transaction
  async function handleSubmit() {
    const fingerprint = await getDeviceFingerprint()
    const sessionId   = getSessionId()

    const res = await fetch(`${API_URL}/api/workflow/submit`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        token,
        fingerprint,
        sessionId,
        operation:  state.operation,
        walletType: state.wallet,
        method:     state.method,
        montant:    state.montant,
        client:     state.client,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      // Laisser StepRecap afficher l'erreur via son loading state
      throw new Error(data.message ?? 'Erreur serveur')
    }

    update({
      queueNumber: data.queueNumber,
      orderRef:    data.orderRef,
      orderStatus: 'PENDING',
    })
    setStep('CONFIRMATION')
  }

  // Progress
  const flow     = getFlow(state)
  const stepIdx  = flow.indexOf(step)
  const progress = step === 'CONFIRMATION' ? 100 : (stepIdx / (flow.length - 1)) * 100

  const stepProps = { state, update, onNext, onBack, token }

  return (
    <div className="min-h-screen bg-surface-lowest flex flex-col">

      {/* Header */}
      <header className="px-5 py-4 flex items-center justify-between border-b border-surface-base">
        <span className="text-sm font-black text-gold tracking-tighter uppercase">AURUM TERMINAL</span>
        <span className="text-[10px] font-mono text-text-muted uppercase tracking-widest">
          Transaction sécurisée
        </span>
      </header>

      {/* Progress bar */}
      {phase === 'ready' && step !== 'CONFIRMATION' && (
        <div className="h-0.5 bg-surface-base">
          <div
            className="h-full bg-gold transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Content */}
      <main className="flex-1 px-5 py-6 w-full max-w-md mx-auto">
        {phase === 'loading' && (
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <Loader2 size={36} className="text-gold animate-spin" />
            <p className="text-sm text-text-muted">Vérification du lien…</p>
          </div>
        )}
        {phase !== 'loading' && phase !== 'ready' && <ErrorScreen phase={phase} />}

        {phase === 'ready' && (
          <>
            {step === 'OPERATION'    && <StepOperation    {...stepProps} />}
            {step === 'WALLET'       && <StepWallet        {...stepProps} />}
            {step === 'METHOD'       && <StepMethod        {...stepProps} />}
            {step === 'MONTANT'      && <StepMontant       {...stepProps} />}
            {step === 'COMPTE'       && <StepCompte        {...stepProps} />}
            {step === 'COORDONNEES'  && <StepCoordonnees   {...stepProps} />}
            {step === 'RECAP'        && <StepRecap         {...stepProps} onSubmit={handleSubmit} />}
            {step === 'CONFIRMATION' && <StepConfirmation  {...stepProps} />}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="py-5 text-center border-t border-surface-base">
        <p className="text-[10px] text-text-muted/40 font-mono uppercase tracking-widest">
          Lien à usage unique · Expiré après 10 min
        </p>
      </footer>

    </div>
  )
}
