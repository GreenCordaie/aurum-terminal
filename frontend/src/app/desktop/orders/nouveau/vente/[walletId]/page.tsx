'use client'

import { useParams, useRouter } from 'next/navigation'
import { useWallets, useRates, useCreateOrder } from '@/lib/hooks'
import { ArrowLeft, Loader2, Info, User, MapPin, DollarSign, Upload } from 'lucide-react'
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

export default function VenteClientInfoPage() {
    const { walletId } = useParams()
    const router = useRouter()
    const { data: walletsData, isLoading: isLoadingWallets } = useWallets()
    const { data: ratesData } = useRates()

    const [amount, setAmount] = useState('')
    const [clientName, setClientName] = useState('')
    const [clientPhone, setClientPhone] = useState('')
    const [clientDestination, setClientDestination] = useState('')
    const { mutate: createOrder, isPending: isCreating } = useCreateOrder()

    const wallet = walletsData?.wallets.find((w: any) => w.id === walletId)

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
    const currentPrice = rate?.sell ?? 0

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
                            Informations Transaction
                        </h1>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[10px] text-text-muted uppercase tracking-widest">Actif:</span>
                            <span className="font-mono text-[10px] text-gold font-bold uppercase tracking-widest">{wallet.label} ({wallet.currency})</span>
                        </div>
                    </div>
                </div>

                <div className="px-4 py-2 bg-surface-base border border-surface-lowest flex flex-col items-end">
                    <span className="text-[10px] uppercase text-text-muted">Cours Vente</span>
                    <span className="font-mono text-sm font-bold text-danger">{currentPrice.toLocaleString()} DZD</span>
                </div>
            </div>

            <main className="flex-1 p-8 overflow-y-auto">
                <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* Left: Client Form */}
                    <div className="space-y-6">
                        <section className="bg-surface-base p-6 border-l-2 border-gold space-y-4">
                            <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2 flex items-center gap-2">
                                <User size={14} className="text-gold" /> Coordonnées Client
                            </h3>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-text-muted/60 ml-1">Nom Complet</label>
                                    <input
                                        type="text"
                                        value={clientName}
                                        onChange={e => setClientName(e.target.value)}
                                        className="w-full bg-surface-highest border border-surface-lowest focus:border-gold/50 outline-none px-4 py-3 text-sm font-medium transition-all"
                                        placeholder="EX: MOHAMED ALAMI"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-text-muted/60 ml-1">Téléphone</label>
                                    <input
                                        type="tel"
                                        value={clientPhone}
                                        onChange={e => setClientPhone(e.target.value)}
                                        className="w-full bg-surface-highest border border-surface-lowest focus:border-gold/50 outline-none px-4 py-3 text-sm font-medium transition-all"
                                        placeholder="05XX XX XX XX"
                                    />
                                </div>
                            </div>
                        </section>

                        <section className="bg-surface-base p-6 border-l-2 border-gold space-y-4">
                            <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2 flex items-center gap-2">
                                <MapPin size={14} className="text-gold" /> Destination des Fonds
                            </h3>
                            <div className="space-y-1">
                                <label className="text-[10px] uppercase font-bold text-text-muted/60 ml-1">IBAN / Adresse Portefeuille</label>
                                <textarea
                                    rows={3}
                                    value={clientDestination}
                                    onChange={e => setClientDestination(e.target.value)}
                                    className="w-full bg-surface-highest border border-surface-lowest focus:border-gold/50 outline-none px-4 py-3 text-sm font-mono transition-all resize-none"
                                    placeholder="Collez ici l'adresse du client..."
                                />
                            </div>

                            {/* QR code de l'adresse de destination */}
                            {clientDestination.trim().length > 5 && (
                                <div className="flex flex-col items-center gap-3 pt-2">
                                    <div className="bg-white p-3">
                                        <QRCodeSVG
                                            value={clientDestination.trim()}
                                            size={140}
                                            bgColor="#ffffff"
                                            fgColor="#000000"
                                            level="M"
                                        />
                                    </div>
                                    <p className="text-[9px] uppercase tracking-widest text-text-muted text-center">
                                        Vérifiez l'adresse avec le client
                                    </p>
                                </div>
                            )}

                            <button className="flex items-center gap-2 text-[10px] font-bold uppercase text-gold/60 hover:text-gold transition-colors ml-1">
                                <Upload size={14} /> Scanner une pièce d'identité
                            </button>
                        </section>
                    </div>

                    {/* Right: Amount & Validation */}
                    <div className="space-y-6">
                        <section className="bg-surface-base p-8 space-y-8 border-l-4 border-gold h-full">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold mb-8 flex items-center gap-3">
                                    <DollarSign size={18} /> Calcul du Montant
                                </h3>

                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-text-muted">Le client souhaite acheter ({wallet.currency})</label>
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

                            <div className="space-y-6 pt-6">
                                <div className="p-4 bg-surface-lowest border border-surface-base">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold uppercase text-text-muted">Total DZD à percevoir</span>
                                        <span className="font-mono text-[10px] text-gold">TX FEE: 0.00%</span>
                                    </div>
                                    <div className="text-3xl font-black text-white font-mono flex items-baseline gap-2">
                                        {totalDzd.toLocaleString()}
                                        <span className="text-sm font-bold text-gold">DZD</span>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-4 bg-warning/5 border border-warning/20 text-warning/80 rounded-sm">
                                    <Info size={16} className="shrink-0 mt-0.5" />
                                    <p className="text-[10px] leading-relaxed uppercase font-bold tracking-tight">
                                        Vérifiez bien l'adresse de destination avec le client avant de valider.
                                    </p>
                                </div>

                                <button
                                    disabled={!amount || !clientName || !clientDestination || isCreating}
                                    onClick={() => {
                                        createOrder({
                                            type: 'VENTE',
                                            walletId: wallet.id,
                                            amountNative: parseFloat(amount),
                                            rateApplied: currentPrice,
                                            client: {
                                                fullName: clientName,
                                                phone: clientPhone,
                                                recipientInfo: clientDestination,
                                            }
                                        }, {
                                            onSuccess: (data) => {
                                                router.push(`/desktop/orders/suivi/${data.order.id}`)
                                            }
                                        })
                                    }}
                                    className="w-full py-5 bg-gold-gradient text-[#251A00] font-black uppercase tracking-[0.2em] shadow-lg hover:brightness-110 active:scale-95 transition-all text-sm disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-2"
                                >
                                    {isCreating && <Loader2 size={16} className="animate-spin" />}
                                    Confirmer la Vente
                                </button>
                            </div>
                        </section>
                    </div>

                </div>
            </main>
        </div>
    )
}
