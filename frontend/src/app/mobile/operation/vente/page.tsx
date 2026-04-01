'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, ChevronRight, Check, TrendingDown, Loader2,
  QrCode, ScanLine, User, X, Camera
} from 'lucide-react'
import Decimal from 'decimal.js'
import { QRCodeCanvas } from 'qrcode.react'
import { useWallets, useRates, useCreateOrder, useCreateClient } from '@/lib/hooks'
import jsQR from 'jsqr'

type Step = 1 | 2 | 3 | 4

// ─── Types ────────────────────────────────────────────────────────────────────
interface WalletOption {
  id: string; label: string; type: string; currency: string; sellRate: string
}
interface AccountOption {
  id: string; label: string; identifier: string | null; holderName: string | null; balanceNative: number
}
interface ClientInfo {
  fullName: string; phone: string
  identifier: string     // raw parsed value (IBAN, Binance ID, etc.)
  identifierType: 'iban' | 'binanceId' | 'redotPayId' | 'other'
  qrRawText: string      // original QR content to regenerate
}

const CURRENCY_FOR_TYPE: Record<string, string> = {
  BINANCE: 'USDT', REDOTPAY: 'USDT',
  ESPECE_USD: 'USD', ESPECE_EUR: 'EUR',
  ESPECE_CAD: 'CAD', EUR_VIREMENT: 'EUR',
}

// ─── QR Content Parser ────────────────────────────────────────────────────────
function parseQRContent(text: string): Pick<ClientInfo, 'identifier' | 'identifierType'> {
  const t = text.trim()
  // IBAN pattern
  if (/^[A-Z]{2}\d{2}[A-Z0-9]{4,}$/i.test(t.replace(/\s/g, ''))) {
    return { identifier: t.replace(/\s/g, ''), identifierType: 'iban' }
  }
  // Binance: numeric UID or binance URL
  if (/^\d{6,12}$/.test(t) || t.toLowerCase().includes('binance')) {
    const id = t.replace(/.*pay\//, '').replace(/[^0-9]/g, '') || t
    return { identifier: id, identifierType: 'binanceId' }
  }
  // RedotPay
  if (t.toLowerCase().includes('redotpay') || t.toLowerCase().includes('redot')) {
    return { identifier: t.replace(/.*\//, ''), identifierType: 'redotPayId' }
  }
  return { identifier: t, identifierType: 'other' }
}

// ─── StepIndicator ────────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: Step }) {
  const steps = [
    { n: 1, label: 'ACTIF' }, { n: 2, label: 'COMPTE' },
    { n: 3, label: 'MONTANT' }, { n: 4, label: 'CLIENT' },
  ]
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
            <div className={`w-8 h-px mx-1 mb-4 ${current > s.n ? 'bg-success' : 'bg-surface-highest'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Step 1 : Wallet ──────────────────────────────────────────────────────────
function Step1({ wallets, onSelect, isLoading }: {
  wallets: WalletOption[]; onSelect: (w: WalletOption) => void; isLoading: boolean
}) {
  if (isLoading) return <div className="flex justify-center py-12"><Loader2 size={24} className="text-gold animate-spin" /></div>
  return (
    <div className="space-y-3">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-4">Sélectionner le portefeuille</p>
      {wallets.map(w => (
        <button key={w.id} onClick={() => onSelect(w)}
          className="w-full flex items-center gap-4 p-4 rounded-xl bg-surface-low hover:bg-surface-base border-l-2 border-transparent hover:border-danger transition-all active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-xl bg-surface-highest flex items-center justify-center flex-shrink-0">
            <span className="font-mono text-xs font-bold text-gold-dim">{w.currency}</span>
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-bold text-text-primary">{w.label}</p>
            <p className="font-mono text-xs text-text-muted">{w.type}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold text-text-primary">{w.sellRate}</p>
            <p className="text-[10px] text-text-muted">DZD / {w.currency}</p>
          </div>
          <ChevronRight size={16} className="text-text-muted flex-shrink-0" />
        </button>
      ))}
    </div>
  )
}

// ─── Step 2 : Compte ──────────────────────────────────────────────────────────
function Step2({ accounts, selectedAccount, onSelect }: {
  accounts: AccountOption[]; selectedAccount: AccountOption | null; onSelect: (a: AccountOption) => void
}) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Sélectionner le compte</p>
      {accounts.map(acc => (
        <button key={acc.id} onClick={() => onSelect(acc)}
          className={`w-full text-left p-4 rounded-xl transition-all border-l-2 active:scale-[0.98] ${
            selectedAccount?.id === acc.id
              ? 'bg-surface-base border-danger'
              : 'bg-surface-low border-transparent hover:bg-surface-base'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-text-primary">{acc.label}</p>
            {selectedAccount?.id === acc.id && <Check size={16} className="text-danger" />}
          </div>
          {acc.holderName && <p className="font-mono text-xs text-text-muted mt-0.5">{acc.holderName}</p>}
          {acc.identifier && <p className="font-mono text-xs text-gold-dim mt-1">{acc.identifier}</p>}
        </button>
      ))}
    </div>
  )
}

// ─── Step 3 : Montant ─────────────────────────────────────────────────────────
function Step3({ wallet, amountNative, setAmountNative, customRate, setCustomRate }: {
  wallet: WalletOption; amountNative: string; setAmountNative: (v: string) => void
  customRate: string; setCustomRate: (v: string) => void
}) {
  const defaultRate = wallet.sellRate
  const hasRate = customRate !== '' && parseFloat(customRate) > 0
  const rate = hasRate ? new Decimal(customRate) : new Decimal(0)
  const qty = amountNative ? new Decimal(amountNative) : new Decimal(0)
  const dzd = hasRate && qty.gt(0) ? qty.mul(rate).toFixed(2) : '—'
  const rateModified = customRate !== defaultRate

  return (
    <div className="space-y-5">
      <div className="bg-surface-low rounded-xl p-5">
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-4">Montant à vendre au client</p>

        <div className="mb-3">
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Le bureau donne</p>
          <div className="flex items-center gap-2 bg-surface-highest rounded-lg px-4 py-3">
            <input
              type="number" value={amountNative}
              onChange={e => setAmountNative(e.target.value)}
              placeholder="0"
              className="flex-1 bg-transparent font-mono text-xl font-bold text-text-primary outline-none"
            />
            <span className="font-mono text-sm font-bold text-danger">{wallet.currency}</span>
          </div>
        </div>

        <div className="flex justify-center my-3">
          <div className="w-8 h-8 rounded-full bg-surface-highest flex items-center justify-center">
            <TrendingDown size={14} className="text-danger" />
          </div>
        </div>

        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1">Le client paie</p>
          <div className="flex items-center gap-2 bg-surface-base rounded-lg px-4 py-3">
            <span className={`flex-1 font-mono text-xl font-bold ${hasRate && qty.gt(0) ? 'text-success' : 'text-text-muted'}`}>
              {dzd === '—' ? '—' : parseFloat(dzd).toLocaleString('fr-DZ')}
            </span>
            <span className="font-mono text-sm font-bold text-success">DZD</span>
          </div>
        </div>
      </div>

      {/* Taux éditable — pré-rempli depuis les paramètres */}
      <div className="bg-surface-low rounded-xl p-4 space-y-3 border-l-2 border-danger/30">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Taux de vente</span>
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

// ─── QR Scanner ───────────────────────────────────────────────────────────────
function QRScannerView({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const [error, setError] = useState('')

  const scan = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(scan)
      return
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.drawImage(video, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, imageData.width, imageData.height)
    if (code?.data) {
      onResult(code.data)
    } else {
      rafRef.current = requestAnimationFrame(scan)
    }
  }, [onResult])

  useEffect(() => {
    let stream: MediaStream | null = null
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(s => {
        stream = s
        if (videoRef.current) {
          videoRef.current.srcObject = s
          videoRef.current.play().then(() => { rafRef.current = requestAnimationFrame(scan) })
        }
      })
      .catch(() => setError('Caméra non accessible. Vérifiez les permissions.'))
    return () => {
      cancelAnimationFrame(rafRef.current)
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [scan])

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden bg-black">
        <video ref={videoRef} className="w-full aspect-square object-cover" playsInline muted />
        <canvas ref={canvasRef} className="hidden" />
        {/* Scan frame */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-52 h-52 relative">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-gold rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-gold rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-gold rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-gold rounded-br-lg" />
            <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-0.5 bg-gold/50 animate-pulse" />
          </div>
        </div>
        <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center text-white">
          <X size={16} />
        </button>
      </div>
      {error && <p className="text-xs text-danger text-center">{error}</p>}
      <p className="text-[10px] text-text-muted text-center uppercase tracking-wider">
        Pointez vers le QR code du client
      </p>
    </div>
  )
}

// ─── Step 4 : Identification client ──────────────────────────────────────────
function Step4({ clientInfo, setClientInfo }: {
  clientInfo: ClientInfo | null
  setClientInfo: (c: ClientInfo) => void
}) {
  const [mode, setMode] = useState<'scan' | 'manual'>('scan')
  const [scanning, setScanning] = useState(false)
  const [form, setForm] = useState({ fullName: '', phone: '', identifier: '', identifierType: 'other' as ClientInfo['identifierType'] })

  function handleQRResult(text: string) {
    setScanning(false)
    const parsed = parseQRContent(text)
    setClientInfo({
      fullName: form.fullName || 'CLIENT',
      phone: form.phone,
      identifier: parsed.identifier,
      identifierType: parsed.identifierType,
      qrRawText: text,
    })
  }

  function handleManualConfirm() {
    if (!form.fullName) return
    setClientInfo({
      fullName: form.fullName,
      phone: form.phone,
      identifier: form.identifier,
      identifierType: form.identifierType,
      qrRawText: form.identifier,
    })
  }

  const idTypeLabels: Record<ClientInfo['identifierType'], string> = {
    iban: 'IBAN', binanceId: 'Binance ID', redotPayId: 'RedotPay ID', other: 'Identifiant',
  }

  return (
    <div className="space-y-4">
      {/* Tab switcher */}
      <div className="flex gap-2 bg-surface-base rounded-xl p-1">
        {([['scan', 'Scanner QR', QrCode], ['manual', 'Saisie manuelle', User]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => { setMode(key); setScanning(false) }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
              mode === key ? 'bg-gold text-[#251A00]' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {/* Résultat du scan / données client */}
      {clientInfo && (
        <div className="bg-surface-low rounded-xl p-4 space-y-3 border border-success/20">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-success uppercase tracking-widest font-bold flex items-center gap-1.5">
              <Check size={11} className="text-success" /> Client identifié
            </p>
            <button onClick={() => setClientInfo(null as any)} className="text-text-muted hover:text-danger">
              <X size={14} />
            </button>
          </div>
          {clientInfo.fullName && clientInfo.fullName !== 'CLIENT' && (
            <div>
              <p className="text-[9px] text-text-muted uppercase">Nom</p>
              <p className="text-sm font-bold">{clientInfo.fullName}</p>
            </div>
          )}
          {clientInfo.identifier && (
            <div>
              <p className="text-[9px] text-text-muted uppercase">{idTypeLabels[clientInfo.identifierType]}</p>
              <p className="font-mono text-sm break-all">{clientInfo.identifier}</p>
            </div>
          )}
          {clientInfo.qrRawText && (
            <div className="flex justify-center pt-2">
              <div className="bg-white p-2 rounded-lg">
                <QRCodeCanvas value={clientInfo.qrRawText} size={120} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode Scan */}
      {mode === 'scan' && !clientInfo && (
        <div className="space-y-3">
          {!scanning ? (
            <button
              onClick={() => setScanning(true)}
              className="w-full flex flex-col items-center justify-center gap-3 p-8 bg-surface-base rounded-xl border-2 border-dashed border-surface-highest hover:border-gold transition-colors"
            >
              <Camera size={32} className="text-gold" />
              <p className="text-sm font-bold text-text-muted uppercase tracking-wider">Lancer le scanner</p>
              <p className="text-[10px] text-text-muted">Pointez vers le QR code du client</p>
            </button>
          ) : (
            <QRScannerView onResult={handleQRResult} onClose={() => setScanning(false)} />
          )}
          {scanning && (
            <div className="space-y-2">
              <p className="text-[10px] text-text-muted uppercase tracking-widest">Nom du client (optionnel)</p>
              <input
                type="text"
                placeholder="Nom du client"
                value={form.fullName}
                onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                className="w-full bg-surface-highest rounded-lg px-4 py-3 text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold/30"
              />
              <input
                type="tel"
                placeholder="Téléphone (optionnel)"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full bg-surface-highest rounded-lg px-4 py-3 font-mono text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold/30"
              />
            </div>
          )}
        </div>
      )}

      {/* Mode Saisie manuelle */}
      {mode === 'manual' && !clientInfo && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Nom du client *"
            value={form.fullName}
            onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
            className="w-full bg-surface-highest rounded-lg px-4 py-3 text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold/30"
          />
          <input
            type="tel"
            placeholder="Téléphone (optionnel)"
            value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            className="w-full bg-surface-highest rounded-lg px-4 py-3 font-mono text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold/30"
          />
          <div className="flex gap-2">
            {(['iban', 'binanceId', 'redotPayId'] as const).map(t => (
              <button key={t} onClick={() => setForm(f => ({ ...f, identifierType: t }))}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                  form.identifierType === t ? 'bg-gold text-[#251A00]' : 'bg-surface-highest text-text-muted'
                }`}
              >
                {idTypeLabels[t]}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder={idTypeLabels[form.identifierType] + ' du client'}
            value={form.identifier}
            onChange={e => setForm(f => ({ ...f, identifier: e.target.value }))}
            className="w-full bg-surface-highest rounded-lg px-4 py-3 font-mono text-sm text-text-primary outline-none focus:ring-1 focus:ring-gold/30"
          />
          <button
            onClick={handleManualConfirm}
            disabled={!form.fullName}
            className="w-full py-3 bg-surface-base border border-gold/30 text-gold font-bold text-xs uppercase tracking-widest rounded-xl disabled:opacity-40"
          >
            Confirmer les données client
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function VentePage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(1)
  const [wallet, setWallet] = useState<WalletOption | null>(null)
  const [account, setAccount] = useState<AccountOption | null>(null)
  const [amountNative, setAmountNative] = useState('')
  const [customRate, setCustomRate] = useState('')
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null)
  const [error, setError] = useState('')

  const { data: walletsData, isLoading: walletsLoading } = useWallets()
  const { data: ratesData, isLoading: ratesLoading } = useRates()
  const { mutate: createOrder, isPending: isCreating } = useCreateOrder()
  const { mutate: createClient, isPending: isCreatingClient } = useCreateClient()
  const isLoading = walletsLoading || ratesLoading

  const wallets: WalletOption[] = (walletsData?.wallets ?? []).map(w => {
    const currency = CURRENCY_FOR_TYPE[w.type] ?? w.currency
    const rate = ratesData?.rates[currency]
    const sellRate = rate ? String(rate.sell) : '0'
    return { id: w.id, label: w.label, type: w.type, currency, sellRate }
  }).filter(w => parseFloat(w.sellRate) > 0)

  const accounts: AccountOption[] = wallet
    ? (walletsData?.wallets.find(w => w.id === wallet.id)?.accounts ?? []).map(a => ({
        id: a.id, label: a.label, identifier: a.identifier,
        holderName: a.holderName, balanceNative: a.balanceNative,
      }))
    : []

  function handleWalletSelect(w: WalletOption) {
    setWallet(w); setAccount(null); setCustomRate(w.sellRate); setStep(2)
  }

  function buildClientPayload(info: ClientInfo) {
    const base = {
      fullName: info.fullName || 'CLIENT PASSAGE',
      phone: info.phone || undefined,
    }
    if (info.identifierType === 'iban')       return { ...base, iban: info.identifier }
    if (info.identifierType === 'binanceId')  return { ...base, binanceId: info.identifier }
    if (info.identifierType === 'redotPayId') return { ...base, redotPayId: info.identifier }
    return base
  }

  function handleConfirm() {
    if (!wallet || !account) return
    setError('')
    const qty = new Decimal(amountNative || '0')

    const finalRate = parseFloat(customRate || wallet.sellRate)
    const submitOrder = (clientName: string, clientPhone?: string) => {
      createOrder({
        type: 'VENTE',
        walletId: wallet.id,
        accountId: account.id,
        amountNative: parseFloat(qty.toFixed(6)),
        rateApplied: finalRate,
        client: { fullName: clientName, phone: clientPhone },
      }, {
        onSuccess: (data: any) => router.push(`/mobile/transaction/${data.order.id}`),
        onError: (err: any) => setError(err?.message ?? 'Erreur lors de la création de l\'ordre'),
      })
    }

    if (clientInfo && (clientInfo.fullName !== 'CLIENT' || clientInfo.identifier)) {
      const payload = buildClientPayload(clientInfo)
      createClient(payload, {
        onSuccess: () => submitOrder(payload.fullName, payload.phone),
        onError: () => submitOrder(clientInfo.fullName || 'CLIENT PASSAGE', clientInfo.phone || undefined),
      })
    } else {
      submitOrder('CLIENT PASSAGE')
    }
  }

  const canNext =
    (step === 2 && account !== null) ||
    (step === 3 && parseFloat(amountNative || '0') > 0) ||
    (step === 4)

  const isPending = isCreating || isCreatingClient

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button
          onClick={() => step > 1 ? setStep(s => (s - 1) as Step) : router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="font-bold text-base uppercase tracking-widest">Vente de Devise</h1>
      </div>

      <div className="flex-1 px-5 py-5 overflow-y-auto">
        <StepIndicator current={step} />

        {step === 1 && <Step1 wallets={wallets} onSelect={handleWalletSelect} isLoading={isLoading} />}
        {step === 2 && wallet && <Step2 accounts={accounts} selectedAccount={account} onSelect={setAccount} />}
        {step === 3 && wallet && <Step3 wallet={wallet} amountNative={amountNative} setAmountNative={setAmountNative} customRate={customRate} setCustomRate={setCustomRate} />}
        {step === 4 && <Step4 clientInfo={clientInfo} setClientInfo={setClientInfo} />}

        {error && (
          <div className="mt-4 p-4 bg-danger/10 border border-danger/20 rounded-xl text-danger text-xs text-center font-medium">
            {error}
          </div>
        )}
      </div>

      {step > 1 && (
        <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
          <button
            onClick={() => step === 4 ? handleConfirm() : setStep(s => (s + 1) as Step)}
            disabled={!canNext || isPending}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isPending
              ? <Loader2 size={16} className="animate-spin" />
              : step === 4 ? "Créer l'ordre" : 'Continuer'
            }
            {!isPending && <ChevronRight size={16} strokeWidth={2.5} />}
          </button>
        </div>
      )}
    </div>
  )
}
