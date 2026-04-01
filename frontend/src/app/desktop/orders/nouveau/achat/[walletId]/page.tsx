'use client'

import { useParams, useRouter } from 'next/navigation'
import { useWallets, useRates, useCreateOrder } from '@/lib/hooks'
import { ArrowLeft, Loader2, Info, ChevronRight, CreditCard, QrCode } from 'lucide-react'
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

export default function AchatAccountSelectionPage() {
    const { walletId } = useParams()
    const router = useRouter()
    const { data: walletsData, isLoading: isLoadingWallets } = useWallets()
    const { data: ratesData } = useRates()

    const [selectedStep, setSelectedStep] = useState<'account' | 'amount'>('account')
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
    const [amount, setAmount] = useState('')
    const [clientName, setClientName] = useState('')
    const [clientPhone, setClientPhone] = useState('')
    const { mutate: createOrder, isPending: isCreating } = useCreateOrder()

    const wallet = walletsData?.wallets.find((w: any) => w.id === walletId)
    const account = wallet?.accounts.find((a: any) => a.id === selectedAccountId)

    if (isLoadingWallets) {
        return (
            <div className="min-h-full bg-surface-lowest flex items-center justify-center">
                <Loader2 className="text-gold animate-spin" size={32} />
            </div>
        )
    }

    if (!wallet) return (
        <div className="min-h-full bg-surface-lowest flex items-center justify-center">
            <div className="text-center space-y-4">
                <p className="text-danger font-mono text-sm uppercase tracking-widest">Portefeuille introuvable</p>
                <button onClick={() => router.back()} className="text-gold text-xs uppercase tracking-widest hover:underline">Retour</button>
            </div>
        </div>
    )

    const rate = ratesData?.rates[wallet.currency]
    const currentPrice = rate?.buy ?? 0

    const totalDzd = (parseFloat(amount) || 0) * currentPrice

    return (
        <div className="min-h-full bg-surface-lowest flex flex-col">
            {/* ── Header ──────────────────────────────────────────────────────── */}
            <div className="px-8 py-6 border-b border-surface-base flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => router.back()}
                        className="w-10 h-10 flex items-center justify-center bg-surface-base hover:bg-surface-high transition-colors rounded-sm"
                    >
                        <ArrowLeft size={20} className="text-gold" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight uppercase text-text-primary">
                            {selectedStep === 'account' ? 'Compte de Réception' : 'Saisie du Montant'}
                        </h1>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">Portefeuille:</span>
                            <span className="font-mono text-[10px] text-gold font-bold uppercase tracking-widest">{wallet.label} ({wallet.currency})</span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-4">
                    <div className="px-4 py-2 bg-surface-base border border-surface-lowest flex flex-col items-end">
                        <span className="text-[10px] uppercase text-text-muted">Cours Achat</span>
                        <span className="font-mono text-sm font-bold text-success">{currentPrice.toLocaleString()} DZD</span>
                    </div>
                </div>
            </div>

            <main className="flex-1 p-8 overflow-y-auto">
                <div className="max-w-4xl mx-auto">
                    {selectedStep === 'account' ? (
                        <div className="grid grid-cols-1 gap-4">
                            <p className="text-text-muted text-sm mb-4">Sélectionnez le compte sur lequel le client va effectuer le transfert :</p>
                            {wallet.accounts.length === 0 ? (
                                <div className="col-span-full py-16 flex flex-col items-center gap-4 text-center">
                                    <CreditCard size={40} className="text-text-muted/30" />
                                    <div>
                                        <p className="text-text-muted font-bold uppercase tracking-widest text-sm">Aucun compte configuré</p>
                                        <p className="text-text-muted/60 text-xs mt-1">Ajoutez des comptes depuis Paramètres → Portefeuilles</p>
                                    </div>
                                </div>
                            ) : wallet.accounts.map((acc: any) => (
                                <button
                                    key={acc.id}
                                    onClick={() => {
                                        setSelectedAccountId(acc.id)
                                        setSelectedStep('amount')
                                    }}
                                    className="bg-surface-base p-6 border border-surface-lowest hover:border-gold transition-all flex justify-between items-center group text-left"
                                >
                                    <div className="flex items-center gap-6">
                                        {/* Mini QR preview */}
                                        <div className="w-14 h-14 bg-white flex items-center justify-center shrink-0 p-0.5">
                                            {acc.qrCodeUrl ? (
                                                <img src={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}${acc.qrCodeUrl}`} alt="QR" className="w-full h-full object-contain" />
                                            ) : acc.identifier ? (
                                                <QRCodeSVG value={acc.identifier} size={48} bgColor="#ffffff" fgColor="#000000" level="L" />
                                            ) : (
                                                <CreditCard size={24} className="text-surface-highest" />
                                            )}
                                        </div>
                                        <div>
                                            <h4 className="font-bold uppercase text-text-primary group-hover:text-gold transition-colors">{acc.label}</h4>
                                            {acc.holderName && (
                                                <p className="text-[11px] text-gold font-bold mt-0.5">{acc.holderName}</p>
                                            )}
                                            <p className="font-mono text-[11px] text-text-muted mt-0.5 truncate max-w-[320px]">{acc.identifier || 'Sans numéro de compte'}</p>
                                        </div>
                                    </div>
                                    <ChevronRight className="text-surface-lowest group-hover:text-gold transition-colors shrink-0" />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Left: Account Info & QR Simulation */}
                            <div className="space-y-6">
                                <div className="bg-surface-base border border-surface-lowest p-8 flex flex-col items-center">
                                    {(wallet.type.includes('ESPECE')) ? (
                                        <div className="flex flex-col items-center py-12 text-center">
                                            <span className="material-symbols-outlined text-6xl text-gold mb-4" style={{ fontSize: '72px' }}>payments</span>
                                            <h3 className="text-xl font-black uppercase tracking-widest text-text-primary">Réception Espèces</h3>
                                            <p className="text-xs text-text-muted mt-2 max-w-xs">Remettez les fonds physiques au caissier pour validation immédiate.</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* QR Code large */}
                                            <div className="w-56 h-56 bg-white p-3 mb-6 flex items-center justify-center">
                                                {account?.qrCodeUrl ? (
                                                    <img
                                                        src={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}${account.qrCodeUrl}`}
                                                        alt="QR Code"
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : account?.identifier ? (
                                                    <QRCodeSVG
                                                        value={account.identifier}
                                                        size={200}
                                                        bgColor="#ffffff"
                                                        fgColor="#000000"
                                                        level="M"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-text-muted text-[10px] text-center uppercase tracking-widest">
                                                        Aucun numéro de compte
                                                    </div>
                                                )}
                                            </div>
                                            <div className="w-full space-y-3">
                                                {account?.holderName && (
                                                    <div className="flex justify-between border-b border-surface-lowest pb-2">
                                                        <span className="text-[10px] uppercase text-text-muted font-bold">Titulaire</span>
                                                        <span className="text-xs font-bold text-text-primary text-right">{account.holderName}</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between border-b border-surface-lowest pb-2">
                                                    <span className="text-[10px] uppercase text-text-muted font-bold">Compte</span>
                                                    <span className="text-xs font-mono font-bold">{account?.label}</span>
                                                </div>
                                                <div className="flex flex-col gap-1 border-b border-surface-lowest pb-2">
                                                    <span className="text-[10px] uppercase text-text-muted font-bold">Numéro de compte</span>
                                                    <span className="text-xs font-mono text-gold break-all">{account?.identifier || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="flex items-start gap-4 p-4 bg-info/5 border border-info/20 text-info">
                                    <Info size={16} className="shrink-0 mt-0.5" />
                                    <p className="text-[11px] leading-relaxed uppercase font-bold tracking-tight">
                                        Veuillez montrer ces informations au client pour qu'il procède au transfert.
                                    </p>
                                </div>
                            </div>

                            {/* Right: Saisie du montant */}
                            <div className="bg-surface-base p-8 space-y-8 border-l-4 border-gold">
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold mb-6">Simulation & Validation</h3>

                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase font-bold text-text-muted">Nom Complet (Optionnel)</label>
                                        <input
                                            type="text"
                                            value={clientName}
                                            onChange={e => setClientName(e.target.value)}
                                            className="w-full bg-surface-highest border-b-2 border-surface-lowest focus:border-gold outline-none p-3 font-mono text-sm text-text-primary transition-all"
                                            placeholder="CLIENT PASSAGE"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] uppercase font-bold text-text-muted">Téléphone (Optionnel)</label>
                                        <input
                                            type="tel"
                                            value={clientPhone}
                                            onChange={e => setClientPhone(e.target.value)}
                                            className="w-full bg-surface-highest border-b-2 border-surface-lowest focus:border-gold outline-none p-3 font-mono text-sm text-text-primary transition-all"
                                            placeholder="05XX XX XX XX"
                                        />
                                    </div>
                                    <div className="space-y-2 mt-4">
                                        <label className="text-[10px] uppercase font-bold text-text-muted">Montant à recevoir ({wallet.currency})</label>
                                        <div className="relative">
                                            <input
                                                autoFocus
                                                type="number"
                                                value={amount}
                                                onChange={e => setAmount(e.target.value)}
                                                className="w-full bg-surface-highest border-b-2 border-surface-lowest focus:border-gold outline-none p-4 font-mono text-2xl font-bold text-text-primary transition-all"
                                                placeholder="0.00"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-lg text-text-muted">{wallet.currency}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4">
                                <div className="flex justify-between items-end">
                                    <span className="text-[10px] font-bold uppercase text-text-muted">Total à payer au client</span>
                                    <span className="text-2xl font-black text-white font-mono">{totalDzd.toLocaleString()} <span className="text-sm font-bold text-gold">DZD</span></span>
                                </div>

                                <div className="h-px bg-surface-lowest" />

                                <button
                                    disabled={!amount || parseFloat(amount) <= 0 || isCreating}
                                    onClick={() => {
                                        createOrder({
                                            type: 'ACHAT',
                                            walletId: wallet.id,
                                            accountId: selectedAccountId!,
                                            amountNative: parseFloat(amount),
                                            rateApplied: currentPrice,
                                            client: {
                                                fullName: clientName || 'CLIENT PASSAGE',
                                                phone: clientPhone || undefined,
                                            }
                                        }, {
                                            onSuccess: (data) => {
                                                router.push(`/desktop/orders/suivi/${data.order.id}`)
                                            }
                                        })
                                    }}
                                    className="w-full py-4 bg-gold-gradient text-[#251A00] font-black uppercase tracking-[0.2em] shadow-lg hover:brightness-110 active:scale-95 transition-all text-sm disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-2"
                                >
                                    {isCreating && <Loader2 size={16} className="animate-spin" />}
                                    Valider la Réception
                                </button>

                                <button
                                    onClick={() => setSelectedStep('account')}
                                    className="w-full py-3 border border-surface-lowest text-text-muted font-bold uppercase tracking-widest text-[10px] hover:text-white transition-colors"
                                >
                                    Changer de compte
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
