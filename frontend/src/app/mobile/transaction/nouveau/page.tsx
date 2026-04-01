'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { TrendingDown, TrendingUp, QrCode, CreditCard, AlertTriangle, Loader2 } from 'lucide-react'
import { Decimal, calcDzd } from '@/lib/decimal'
import { useRates, useWallets, useCreateOrder } from '@/lib/hooks'

const WALLET_CURRENCIES: Record<string, string> = {
  ESPECE_USD:   'USD',
  ESPECE_EUR:   'EUR',
  ESPECE_CAD:   'CAD',
  EUR_VIREMENT: 'EUR',
  REDOTPAY:     'USDT',
  BINANCE:      'USDT',
}

const FALLBACK_RATES: Record<string, { buy: number; sell: number }> = {
  USD:  { buy: 245, sell: 248 },
  EUR:  { buy: 268, sell: 271 },
  CAD:  { buy: 178, sell: 181 },
  USDT: { buy: 245, sell: 248 },
}

function TransactionContent() {
  const router       = useRouter()
  const searchParams = useSearchParams()

  const walletType = searchParams.get('wallet') ?? 'BINANCE'
  const accountId  = searchParams.get('account') ?? ''
  const mode       = searchParams.get('mode') ?? 'vente'
  const currency   = WALLET_CURRENCIES[walletType] ?? 'USDT'

  const { data: ratesData } = useRates()
  const { data: walletsData } = useWallets()
  const { mutate: createOrder, isPending } = useCreateOrder()

  const rateEntry = ratesData?.rates[currency] ?? FALLBACK_RATES[currency] ?? { buy: 245, sell: 248 }
  const rate      = new Decimal(mode === 'achat' ? String(rateEntry.sell) : String(rateEntry.buy))

  const [amount, setAmount]     = useState('')
  const [fullName, setFullName] = useState('')
  const [iban, setIban]         = useState('')
  const [phone, setPhone]       = useState('')
  const [notes, setNotes]       = useState('')
  const [error, setError]       = useState('')

  const amountDzd = amount && new Decimal(amount).gt(0)
    ? calcDzd(amount, rate.toString())
    : new Decimal(0)

  const isValid  = !!amount && new Decimal(amount).gt(0) && !isPending
  const isVente  = mode === 'vente'
  const label    = isVente ? 'SELL ASSETS' : 'BUY ASSETS'
  const sub      = isVente
    ? `Convertissez vos ${currency} en DZD instantanément.`
    : `Achetez des ${currency} avec vos fonds DZD.`

  function handleSubmit() {
    if (!isValid) return
    setError('')

    const wallet = walletsData?.wallets.find(w => w.type === walletType)
    if (!wallet) { setError('Portefeuille introuvable'); return }

    createOrder({
      type: isVente ? 'VENTE' : 'ACHAT',
      walletId: wallet.id,
      accountId: accountId || undefined,
      amountNative: parseFloat(amount),
      rateApplied: parseFloat(rate.toString()),
      client: {
        fullName: fullName.trim() || 'CLIENT PASSAGE',
        phone: phone.trim() || undefined,
        recipientInfo: isVente ? (iban.trim() || undefined) : undefined,
      },
    }, {
      onSuccess: (data) => {
        const order = data.order
        const tx    = order.transaction
        router.push(
          `/mobile/transaction/confirmation?orderId=${order.id}&ref=${order.reference}&amountDzd=${tx.amountDzd}&currency=${tx.currency}&type=${isVente ? 'VENTE' : 'ACHAT'}`
        )
      },
      onError: (err: any) => {
        setError(err?.message ?? 'Erreur lors de la création de l\'ordre')
      },
    })
  }

  return (
    <div className="px-4 pt-6 pb-6 max-w-md mx-auto">

      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[#ffabae] font-mono text-xs font-bold tracking-widest uppercase">
            Transaction Terminal
          </span>
        </div>
        <h1 className="text-3xl font-black text-text-primary font-headline leading-none">
          {label}
        </h1>
        <p className="text-text-muted text-sm mt-2">{sub}</p>
      </div>

      <form className="space-y-6" onSubmit={e => { e.preventDefault(); handleSubmit() }}>

        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-12 bg-surface-base p-4 rounded-lg shadow-sm">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-2">
              {isVente ? 'Sell Amount' : 'Buy Amount'}
            </label>
            <div className="flex items-center justify-between border-b-2 border-surface-highest focus-within:border-gold-dim transition-all pb-1">
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="bg-transparent border-none focus:ring-0 outline-none text-2xl font-mono text-gold w-full p-0"
              />
              <span className="text-gold-dim font-mono font-bold ml-2 flex-shrink-0">{currency}</span>
            </div>
          </div>

          <div className="col-span-12 bg-surface-low p-4 rounded-lg">
            <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-2">
              {isVente ? 'Receive (Estimated)' : 'You Pay (Estimated)'}
            </label>
            <div className="flex items-center justify-between">
              <span className="text-xl font-mono text-text-primary">
                {amount && new Decimal(amount).gt(0)
                  ? amountDzd.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                  : '0.00'
                }
              </span>
              <span className="text-text-muted font-mono text-sm">DZD</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-bold text-gold uppercase tracking-widest flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-gold rounded-full" />
            Recipient Credentials
          </h3>

          <div className="space-y-3">
            <div className="bg-surface-highest rounded-sm p-3 relative group">
              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-1">
                Full Legal Name
              </label>
              <input
                type="text"
                placeholder="AS SPECIFIED ON ID"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full bg-transparent border-none p-0 focus:ring-0 outline-none text-text-primary font-headline text-sm uppercase tracking-wide placeholder:text-text-muted/50"
              />
              <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-gold-dim transition-all group-focus-within:w-full" />
            </div>

            <div className="bg-surface-highest rounded-sm p-3 relative group">
              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-1">
                IBAN / PayID / CCP
              </label>
              <input
                type="text"
                placeholder="00799999000012345678"
                value={iban}
                onChange={e => setIban(e.target.value)}
                className="w-full bg-transparent border-none p-0 focus:ring-0 outline-none text-text-primary font-mono text-sm placeholder:text-text-muted/50"
              />
              <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-gold-dim transition-all group-focus-within:w-full" />
            </div>

            <div className="bg-surface-highest rounded-sm p-3 relative group">
              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-1">
                Phone Number
              </label>
              <div className="flex items-center gap-2">
                <span className="text-text-muted font-mono text-sm border-r border-surface-highest/30 pr-2">+213</span>
                <input
                  type="tel"
                  placeholder="555 12 34 56"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-transparent border-none p-0 focus:ring-0 outline-none text-text-primary font-mono text-sm placeholder:text-text-muted/50"
                />
              </div>
              <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-gold-dim transition-all group-focus-within:w-full" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface-base/80 backdrop-blur-md p-4 rounded-lg border border-surface-highest/10 flex flex-col items-center justify-center text-center group cursor-pointer active:scale-95 transition-transform">
            <div className="w-10 h-10 rounded-full bg-surface-base flex items-center justify-center mb-2 group-hover:bg-gold transition-colors">
              <QrCode size={20} className="text-text-primary group-hover:text-surface-lowest" />
            </div>
            <span className="text-[10px] font-bold text-text-primary uppercase tracking-tight">QR CODE</span>
            <span className="text-[8px] text-text-muted mt-1 uppercase">Payment link</span>
          </div>
          <div className="bg-surface-base/80 backdrop-blur-md p-4 rounded-lg border border-surface-highest/10 flex flex-col items-center justify-center text-center group cursor-pointer active:scale-95 transition-transform">
            <div className="w-10 h-10 rounded-full bg-surface-base flex items-center justify-center mb-2 group-hover:bg-gold transition-colors">
              <CreditCard size={20} className="text-text-primary group-hover:text-surface-lowest" />
            </div>
            <span className="text-[10px] font-bold text-text-primary uppercase tracking-tight">ID DOCUMENT</span>
            <span className="text-[8px] text-text-muted mt-1 uppercase">Verify Identity</span>
          </div>
        </div>

        <div className="bg-surface-highest rounded-sm p-3 relative group">
          <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest block mb-1">
            Notes (optionnel)
          </label>
          <textarea
            placeholder="Remarques sur la transaction..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            className="w-full bg-transparent border-none p-0 focus:ring-0 outline-none text-text-primary text-sm resize-none placeholder:text-text-muted/50"
          />
          <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-gold-dim transition-all group-focus-within:w-full" />
        </div>

        {error && (
          <div className="p-3 rounded bg-danger/10 border border-danger/30 text-danger text-xs font-bold text-center uppercase">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!isValid}
          className="w-full py-4 rounded-sm flex items-center justify-center gap-3 active:scale-[0.98] transition-all font-black uppercase tracking-widest font-headline text-sm
            disabled:opacity-40 disabled:cursor-not-allowed
            bg-gradient-to-br from-[#ffd87f] to-[#f0b90b] text-[#3f2e00] shadow-[0_8px_20px_rgba(240,185,11,0.2)]
            enabled:hover:shadow-[0_8px_32px_rgba(240,185,11,0.35)]"
        >
          {isPending
            ? <><Loader2 size={18} className="animate-spin" /> Traitement...</>
            : isVente
            ? <><TrendingDown size={18} /> Execute Sell Order</>
            : <><TrendingUp size={18} /> Execute Buy Order</>
          }
        </button>

        <div className="p-3 rounded bg-danger/5 border-l-2 border-danger/50">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-danger flex-shrink-0 mt-0.5" />
            <p className="text-[10px] text-danger font-medium leading-relaxed">
              Assurez-vous que l'IBAN correspond au nom légal du bénéficiaire. Toute discordance entraîne un blocage de la transaction pour révision de sécurité.
            </p>
          </div>
        </div>

      </form>
    </div>
  )
}

export default function NouvelleTransactionPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <TransactionContent />
    </Suspense>
  )
}
