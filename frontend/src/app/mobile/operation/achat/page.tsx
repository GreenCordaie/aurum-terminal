'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Check, ArrowUpDown, Loader2, Copy, QrCode } from 'lucide-react'
import Decimal from 'decimal.js'
import { QRCodeCanvas } from 'qrcode.react'
import { useWallets, useRates, useCreateOrder } from '@/lib/hooks'

type Step = 1 | 2 | 3

// ─── Types ────────────────────────────────────────────────────────────────────
interface WalletOption {
  id: string
  label: string
  type: string
  currency: string
  buyRate: string
}

interface AccountOption {
  id: string
  label: string
  identifier: string | null
  holderName: string | null
  qrCodeUrl: string | null
  balanceNative: number
}

const CURRENCY_FOR_TYPE: Record<string, string> = {
  BINANCE: 'USDT', REDOTPAY: 'USDT',
  ESPECE_USD: 'USD', ESPECE_EUR: 'EUR',
  ESPECE_CAD: 'CAD', EUR_VIREMENT: 'EUR',
}

const IDENTIFIER_LABEL: Record<string, string> = {
  BINANCE: 'Binance UID', REDOTPAY: 'RedotPay ID',
  ESPECE_USD: 'Caisse', ESPECE_EUR: 'Caisse',
  ESPECE_CAD: 'Caisse', EUR_VIREMENT: 'IBAN',
}

// ─── StepIndicator ────────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: Step }) {
  const steps = [{ n: 1, label: 'ACTIF' }, { n: 2, label: 'COMPTE' }, { n: 3, label: 'MONTANT' }]
  return (
    <div className="flex items-center justify-center mb-6">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              current > s.n ? 'bg-success text-surface-lowest'
              : current === s.n ? 'bg-gold-gradient text-[#251A00]'
              : 'border border-surface-highest text-text-muted'
            }`}>
              {current > s.n ? <Check size={13} /> : s.n}
            </div>
            <span className={`text-[9px] uppercase tracking-widest font-bold ${current >= s.n ? 'text-text-primary' : 'text-text-muted'}`}>
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-10 h-px mx-1 mb-4 ${current > s.n ? 'bg-success' : 'bg-surface-highest'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Step 1 : Choix du wallet ─────────────────────────────────────────────────
function Step1({ wallets, onSelect, isLoading }: {
  wallets: WalletOption[]
  onSelect: (w: WalletOption) => void
  isLoading: boolean
}) {
  if (isLoading) return <div className="flex justify-center py-12"><Loader2 size={24} className="text-gold animate-spin" /></div>
  return (
    <div className="space-y-3">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-4">Sélectionner le portefeuille</p>
      {wallets.map(w => (
        <button key={w.id} onClick={() => onSelect(w)}
          className="w-full flex items-center gap-4 p-4 rounded-xl bg-surface-low hover:bg-surface-base border-l-2 border-transparent hover:border-gold transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-surface-highest flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-xs font-bold text-gold-dim">{w.currency}</span>
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-bold text-text-primary">{w.label}</p>
            <p className="font-mono text-xs text-text-muted">{w.type}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold text-text-primary">{w.buyRate}</p>
            <p className="text-[10px] text-text-muted">DZD / {w.currency}</p>
          </div>
          <ChevronRight size={16} className="text-text-muted flex-shrink-0" />
        </button>
      ))}
    </div>
  )
}

// ─── Step 2 : Choix du compte + affichage infos ───────────────────────────────
function Step2({ wallet, accounts, selectedAccount, onSelect }: {
  wallet: WalletOption
  accounts: AccountOption[]
  selectedAccount: AccountOption | null
  onSelect: (a: AccountOption) => void
}) {
  const [copied, setCopied] = useState(false)
  const idLabel = IDENTIFIER_LABEL[wallet.type] ?? 'Identifiant'

  function copy(text: string) {
    navigator.clipboard.writeText(text).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

  return (
    <div className="space-y-4">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Sélectionner le compte</p>

      {accounts.map(acc => (
        <button key={acc.id} onClick={() => onSelect(acc)}
          className={`w-full text-left p-4 rounded-xl transition-all active:scale-[0.98] border-l-2 ${
            selectedAccount?.id === acc.id
              ? 'bg-surface-base border-gold'
              : 'bg-surface-low border-transparent hover:bg-surface-base'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-text-primary">{acc.label}</p>
            {selectedAccount?.id === acc.id && <Check size={16} className="text-gold" />}
          </div>
          {acc.holderName && (
            <p className="font-mono text-xs text-text-muted mt-0.5">{acc.holderName}</p>
          )}
          <p className="font-mono text-xs text-gold-dim mt-1">{acc.identifier ?? '—'}</p>
        </button>
      ))}

      {/* Détails du compte sélectionné */}
      {selectedAccount && (
        <div className="bg-surface-low rounded-xl p-5 space-y-4 border border-gold/10">
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">
            Informations de réception — communiquer au client
          </p>

          {selectedAccount.holderName && (
            <div>
              <p className="text-[9px] text-text-muted uppercase tracking-widest mb-1">Titulaire</p>
              <p className="font-mono text-sm font-bold text-text-primary">{selectedAccount.holderName}</p>
            </div>
          )}

          {selectedAccount.identifier && (
            <div>
              <p className="text-[9px] text-text-muted uppercase tracking-widest mb-1">{idLabel}</p>
              <div className="flex items-center gap-3 bg-surface-highest rounded-lg px-4 py-3">
                <span className="flex-1 font-mono text-sm text-text-primary break-all">{selectedAccount.identifier}</span>
                <button onClick={() => copy(selectedAccount.identifier!)} className="text-text-muted hover:text-gold transition-colors flex-shrink-0">
                  {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* QR Code du compte */}
          {(selectedAccount.qrCodeUrl || selectedAccount.identifier) && (
            <div>
              <p className="text-[9px] text-text-muted uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <QrCode size={11} className="text-gold-dim" />
                QR Code de réception
              </p>
              <div className="flex justify-center">
                <div className="bg-white p-3 rounded-xl shadow-inner">
                  {selectedAccount.qrCodeUrl ? (
                    <img
                      src={selectedAccount.qrCodeUrl.startsWith('http') ? selectedAccount.qrCodeUrl : `${API_URL}${selectedAccount.qrCodeUrl}`}
                      alt="QR Code"
                      className="w-44 h-44 object-contain"
                    />
                  ) : (
                    <QRCodeCanvas value={selectedAccount.identifier!} size={176} />
                  )}
                </div>
              </div>
              <p className="text-[10px] text-text-muted text-center mt-2">
                Le client scanne ce QR pour envoyer les fonds
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Step 3 : Montant ─────────────────────────────────────────────────────────
function Step3({ wallet, amountNative, setAmountNative, customRate, setCustomRate }: {
  wallet: WalletOption
  amountNative: string
  setAmountNative: (v: string) => void
  customRate: string
  setCustomRate: (v: string) => void
}) {
  const defaultRate = wallet.buyRate
  const hasRate = customRate !== '' && parseFloat(customRate) > 0
  const rate = hasRate ? new Decimal(customRate) : new Decimal(0)
  const qty = amountNative ? new Decimal(amountNative) : new Decimal(0)
  const dzd = hasRate && qty.gt(0) ? qty.mul(rate).toFixed(2) : '—'
  const rateModified = customRate !== defaultRate

  return (
    <div className="space-y-5">
      <div className="bg-surface-low rounded-xl p-5">
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-4">Montant de la transaction</p>

        <div className="mb-3">
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Le client envoie</p>
          <div className="flex items-center gap-2 bg-surface-highest rounded-lg px-4 py-3">
            <input
              type="number" value={amountNative}
              onChange={e => setAmountNative(e.target.value)}
              placeholder="0"
              className="flex-1 bg-transparent font-mono text-xl font-bold text-text-primary outline-none"
            />
            <span className="font-mono text-sm font-bold text-success">{wallet.currency}</span>
          </div>
        </div>

        <div className="flex justify-center my-3">
          <div className="w-8 h-8 rounded-full bg-surface-highest flex items-center justify-center">
            <ArrowUpDown size={14} className="text-gold" />
          </div>
        </div>

        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Le bureau reçoit</p>
          <div className="flex items-center gap-2 bg-surface-base rounded-lg px-4 py-3">
            <span className={`flex-1 font-mono text-xl font-bold ${hasRate && qty.gt(0) ? 'text-gold' : 'text-text-muted'}`}>
              {dzd === '—' ? '—' : parseFloat(dzd).toLocaleString('fr-DZ')}
            </span>
            <span className="font-mono text-sm font-bold text-gold">DZD</span>
          </div>
        </div>
      </div>

      {/* Taux éditable — pré-rempli depuis les paramètres */}
      <div className="bg-surface-low rounded-xl p-4 space-y-3 border-l-2 border-success/30">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Taux d'achat</span>
            <span className="ml-2 text-[9px] text-text-muted opacity-60 uppercase tracking-wider">depuis paramètres</span>
          </div>
          {rateModified && (
            <span className="text-[9px] font-bold text-warning uppercase tracking-wider px-2 py-0.5 bg-warning/10 rounded">
              Modifié
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 bg-surface-highest rounded-lg px-4 py-3">
          <span className="text-xs text-text-muted font-mono whitespace-nowrap">1 {wallet.currency} =</span>
          <input
            type="number"
            value={customRate}
            onChange={e => setCustomRate(e.target.value)}
            className="flex-1 bg-transparent font-mono text-base font-bold text-text-primary outline-none text-right"
          />
          <span className="font-mono text-sm font-bold text-text-muted">DZD</span>
        </div>
        {rateModified && (
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-text-muted">Paramètres : {defaultRate} DZD</span>
            <button onClick={() => setCustomRate(defaultRate)} className="text-gold underline font-bold">
              Réinitialiser
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AchatPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(1)
  const [wallet, setWallet] = useState<WalletOption | null>(null)
  const [account, setAccount] = useState<AccountOption | null>(null)
  const [amountNative, setAmountNative] = useState('')
  const [customRate, setCustomRate] = useState('')
  const [error, setError] = useState('')

  const { data: walletsData, isLoading: walletsLoading } = useWallets()
  const { data: ratesData, isLoading: ratesLoading } = useRates()
  const { mutate: createOrder, isPending: isCreating } = useCreateOrder()
  const isLoading = walletsLoading || ratesLoading

  const wallets: WalletOption[] = (walletsData?.wallets ?? []).map(w => {
    const currency = CURRENCY_FOR_TYPE[w.type] ?? w.currency
    const rate = ratesData?.rates[currency]
    const buyRate = rate ? String(rate.buy) : '0'
    return { id: w.id, label: w.label, type: w.type, currency, buyRate }
  }).filter(w => parseFloat(w.buyRate) > 0)

  const accounts: AccountOption[] = wallet
    ? (walletsData?.wallets.find(w => w.id === wallet.id)?.accounts ?? []).map(a => ({
        id: a.id, label: a.label, identifier: a.identifier,
        holderName: a.holderName, qrCodeUrl: a.qrCodeUrl,
        balanceNative: a.balanceNative,
      }))
    : []

  function handleWalletSelect(w: WalletOption) {
    setWallet(w)
    setAccount(null)
    setCustomRate(w.buyRate)
    setStep(2)
  }

  function handleConfirm() {
    if (!wallet || !account) return
    setError('')
    const qty = new Decimal(amountNative || '0')
    const finalRate = parseFloat(customRate || wallet.buyRate)
    createOrder({
      type: 'ACHAT',
      walletId: wallet.id,
      accountId: account.id,
      amountNative: parseFloat(qty.toFixed(6)),
      rateApplied: finalRate,
      client: { fullName: 'CLIENT PASSAGE' },
    }, {
      onSuccess: (data: any) => router.push(`/mobile/transaction/${data.order.id}`),
      onError: (err: any) => setError(err?.message ?? 'Erreur lors de la création de l\'ordre'),
    })
  }

  const canNext =
    (step === 2 && account !== null) ||
    (step === 3 && parseFloat(amountNative || '0') > 0 && parseFloat(customRate || '0') > 0)
  // taux obligatoire — toujours pré-rempli depuis les paramètres

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button
          onClick={() => step > 1 ? setStep(s => (s - 1) as Step) : router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Achat de Devise</h1>
      </div>

      <div className="flex-1 px-5 py-5 overflow-y-auto">
        <StepIndicator current={step} />

        {step === 1 && (
          <Step1 wallets={wallets} onSelect={handleWalletSelect} isLoading={isLoading} />
        )}
        {step === 2 && wallet && (
          <Step2
            wallet={wallet}
            accounts={accounts}
            selectedAccount={account}
            onSelect={setAccount}
          />
        )}
        {step === 3 && wallet && (
          <Step3
            wallet={wallet}
            amountNative={amountNative}
            setAmountNative={setAmountNative}
            customRate={customRate}
            setCustomRate={setCustomRate}
          />
        )}

        {error && (
          <div className="mt-4 p-4 bg-danger/10 border border-danger/20 rounded-xl text-danger text-xs text-center font-medium">
            {error}
          </div>
        )}
      </div>

      {step > 1 && (
        <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
          <button
            onClick={() => step === 3 ? handleConfirm() : setStep(s => (s + 1) as Step)}
            disabled={!canNext || isCreating}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isCreating
              ? <Loader2 size={16} className="animate-spin" />
              : step === 3 ? "Valider la transaction" : 'Continuer'
            }
            {!isCreating && <ChevronRight size={16} strokeWidth={2.5} />}
          </button>
        </div>
      )}
    </div>
  )
}
