'use client'

import { useParams, useRouter } from 'next/navigation'
import { useOrder } from '@/lib/hooks'
import { Loader2, ArrowLeft, CheckCircle2, Clock, Smartphone, ShieldCheck, ExternalLink, XCircle, AlertTriangle, Info } from 'lucide-react'
const cn = (...classes: any[]) => classes.filter(Boolean).join(' ')

export default function OrderTrackingPage() {
    const { id } = useParams()
    const router = useRouter()
    const { data, isLoading } = useOrder(id as string, {
        refetchInterval: (query: any) => {
            const d = query.state.data as any
            const status = d?.order?.status
            return (status === 'COMPLETED' || status === 'REJECTED') ? false : 3000
        }
    })

    const handlePrint = () => {
        window.print()
    }

    if (isLoading) {
        return (
            <div className="min-h-full bg-surface-lowest flex items-center justify-center">
                <Loader2 className="text-gold animate-spin" size={32} />
            </div>
        )
    }

    if (!data?.order) return (
        <div className="min-h-full bg-surface-lowest flex items-center justify-center">
            <div className="text-center space-y-4">
                <XCircle size={48} className="text-danger mx-auto" />
                <p className="text-text-primary font-bold uppercase tracking-widest">Ordre introuvable</p>
                <button onClick={() => router.push('/desktop/orders')} className="text-gold text-xs uppercase tracking-widest hover:underline">
                    Retour aux ordres
                </button>
            </div>
        </div>
    )

    const { order } = data
    const isAchat = order.transaction.type === 'VENTE' // DB Vente = UI Achat

    const steps = [
        {
            id: 'init',
            label: isAchat ? 'Transfert Initié' : 'Paiement Reçu',
            icon: Clock,
            done: ['PENDING', 'ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED'].includes(order.status)
        },
        {
            id: 'process',
            label: isAchat ? 'Réception Traiteur' : 'Envoi en cours',
            icon: Smartphone,
            done: ['ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED'].includes(order.status),
            active: ['ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER'].includes(order.status)
        },
        {
            id: 'complete',
            label: 'Terminé',
            icon: CheckCircle2,
            done: order.status === 'COMPLETED'
        }
    ]

    // Status badge config
    const isCompleted = order.status === 'COMPLETED'
    const isRejected = order.status === 'REJECTED'
    const isPartial = order.status === 'PARTIAL'
    const isARecuperer = order.status === 'A_RECUPERER'
    const isInProgress = !isCompleted && !isRejected && !isPartial && !isARecuperer

    const statusBadgeClass = cn(
        "px-4 py-2 border font-black uppercase text-[10px] tracking-widest",
        isCompleted && "bg-success/10 border-success text-success",
        isRejected && "bg-danger/10 border-danger text-danger",
        isPartial && "bg-warning/10 border-warning text-warning animate-pulse",
        isARecuperer && "bg-info/10 border-info text-info animate-pulse",
        isInProgress && "bg-warning/10 border-warning text-warning animate-pulse"
    )

    const statusBadgeText =
        isCompleted ? 'Transaction Confirmée'
        : isRejected ? 'Transaction Rejetée'
        : isPartial ? 'Paiement Partiel'
        : isARecuperer ? 'Fonds Disponibles'
        : 'Traitement en cours'

    // Security box config
    const secBoxClass = cn(
        "p-8 flex flex-col justify-between border-t-2",
        isRejected ? "bg-danger/5 border-danger"
        : isPartial ? "bg-warning/5 border-warning"
        : isARecuperer ? "bg-info/5 border-info"
        : "bg-surface-highest border-gold"
    )

    return (
        <div className="min-h-full bg-surface-lowest flex flex-col">
            <div className="px-8 py-6 border-b border-surface-base flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => router.push('/desktop/orders')}
                        className="w-10 h-10 flex items-center justify-center bg-surface-base hover:bg-surface-high transition-colors rounded-sm"
                    >
                        <ArrowLeft size={20} className="text-gold" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight uppercase text-text-primary">
                            Suivi de Transaction
                        </h1>
                        <p className="font-mono text-[10px] text-text-muted uppercase tracking-widest mt-0.5">
                            RÉFÉRENCE: <span className="text-gold">{order.reference}</span>
                        </p>
                    </div>
                </div>

                <div className={statusBadgeClass}>
                    {statusBadgeText}
                </div>
            </div>

            <main className="flex-1 overflow-y-auto p-8 lg:p-12">
                <div className="max-w-5xl mx-auto space-y-12">

                    {/* Horizontal Timeline */}
                    <div className="bg-surface-base p-12 border border-surface-lowest relative overflow-hidden">
                        {/* Background line */}
                        <div className="absolute top-[4.5rem] left-24 right-24 h-0.5 bg-surface-lowest" />

                        <div className="relative flex justify-between">
                            {steps.map((step, idx) => (
                                <div key={step.id} className="flex flex-col items-center gap-4 z-10 w-40">
                                    <div className={cn(
                                        "w-12 h-12 flex items-center justify-center transition-all duration-500",
                                        step.done ? "bg-gold text-[#251A00] scale-110 shadow-[0_0_20px_rgba(251,191,36,0.3)]" : "bg-surface-highest text-text-muted",
                                        step.active && "ring-4 ring-gold/20 animate-pulse"
                                    )}>
                                        <step.icon size={20} />
                                    </div>
                                    <div className="text-center">
                                        <span className={cn(
                                            "text-[10px] font-black uppercase tracking-widest block",
                                            step.done ? "text-gold" : "text-text-muted"
                                        )}>
                                            {step.label}
                                        </span>
                                        {step.done && order.status === 'COMPLETED' && idx === 2 && (
                                            <span className="text-[9px] text-success font-bold uppercase mt-1 block">Validé</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Box Recap Montant */}
                        <div className="bg-surface-base border border-surface-lowest p-8 space-y-6">
                            <h4 className="text-[10px] font-bold uppercase text-text-muted tracking-widest border-b border-surface-lowest pb-4">Récapitulatif</h4>
                            <div className="space-y-4">
                                <div>
                                    <span className="text-[9px] uppercase text-text-muted block mb-1">Montant Devise</span>
                                    <span className="text-xl font-mono text-white font-bold">{parseFloat(order.transaction.amountNative).toLocaleString()} {order.transaction.currency}</span>
                                </div>
                                <div>
                                    <span className="text-[9px] uppercase text-text-muted block mb-1">Equivalent DZD</span>
                                    <span className="text-xl font-mono text-gold font-bold">{parseFloat(order.transaction.amountDzd).toLocaleString()} DZD</span>
                                </div>
                                {isPartial && order.transaction.amountRemaining && (
                                    <div>
                                        <span className="text-[9px] uppercase text-text-muted block mb-1">Reste dû</span>
                                        <span className="text-lg font-mono text-warning font-bold">{parseFloat(order.transaction.amountRemaining).toLocaleString()} DZD</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Box Info Client */}
                        <div className="bg-surface-base border border-surface-lowest p-8 space-y-6">
                            <h4 className="text-[10px] font-bold uppercase text-text-muted tracking-widest border-b border-surface-lowest pb-4">Client</h4>
                            <div className="space-y-4">
                                <div>
                                    <span className="text-[9px] uppercase text-text-muted block mb-1">Nom / Dossier</span>
                                    <span className="text-sm font-bold text-white uppercase">{order.client?.fullName || 'CLIENT PASSAGE'}</span>
                                </div>
                                {order.transaction.recipientAddress && (
                                    <div>
                                        <span className="text-[9px] uppercase text-text-muted block mb-1">Destination</span>
                                        <span className="text-[11px] font-mono text-gold break-all">{order.transaction.recipientAddress}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Box Sécurité / Statut */}
                        <div className={secBoxClass}>
                            <div className="space-y-4">
                                <div className={cn(
                                    "flex items-center gap-3",
                                    isRejected ? "text-danger"
                                    : isPartial ? "text-warning"
                                    : isARecuperer ? "text-info"
                                    : "text-gold"
                                )}>
                                    {isRejected && <XCircle size={20} />}
                                    {isPartial && <AlertTriangle size={20} />}
                                    {isARecuperer && <Info size={20} />}
                                    {!isRejected && !isPartial && !isARecuperer && <ShieldCheck size={20} />}
                                    <span className="text-[10px] font-black uppercase tracking-wider">
                                        {isRejected ? 'Transaction Rejetée'
                                        : isPartial ? 'Paiement partiel reçu'
                                        : isARecuperer ? 'Fonds disponibles'
                                        : 'Aurum Security'}
                                    </span>
                                </div>

                                {isRejected && order.rejectionReason ? (
                                    <div className="p-3 bg-danger/10 border border-danger/20">
                                        <p className="text-[10px] uppercase font-bold text-text-muted mb-1">Raison du rejet</p>
                                        <p className="text-sm text-danger font-mono">{order.rejectionReason}</p>
                                    </div>
                                ) : isPartial ? (
                                    <div className="space-y-2">
                                        <p className="text-[11px] text-text-muted leading-relaxed">
                                            Un paiement partiel a été enregistré pour cette transaction.
                                        </p>
                                        {order.transaction.amountRemaining && (
                                            <div className="p-3 bg-warning/10 border border-warning/20">
                                                <p className="text-[10px] uppercase font-bold text-text-muted mb-1">Reste dû</p>
                                                <p className="text-sm text-warning font-mono font-bold">
                                                    {parseFloat(order.transaction.amountRemaining).toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} DZD
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : isARecuperer ? (
                                    <div className="space-y-2">
                                        <p className="text-[11px] text-text-muted leading-relaxed">
                                            Le traitement est finalisé. Les fonds sont disponibles.
                                        </p>
                                        <div className="p-3 bg-info/10 border border-info/20">
                                            <p className="text-[10px] uppercase font-bold text-info">En attente de récupération par le client</p>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-text-muted leading-relaxed">
                                        Votre transaction est sécurisée et traitée par nos agents qualifiés. Un reçu sera généré automatiquement à la fin.
                                    </p>
                                )}
                            </div>

                            {isCompleted && (
                                <button
                                    onClick={handlePrint}
                                    className="w-full py-3 bg-surface-base border border-gold/30 text-gold text-[10px] font-bold uppercase tracking-widest hover:bg-gold hover:text-black transition-all flex items-center justify-center gap-2 mt-4 print:hidden"
                                >
                                    Imprimer Reçu <ExternalLink size={12} />
                                </button>
                            )}
                            {isInProgress && (
                                <div className="mt-4 p-3 bg-gold/5 border border-gold/10">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 bg-gold rounded-full animate-ping" />
                                        <span className="text-[9px] font-bold text-gold uppercase">En attente de l&apos;agent...</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </main>

            {/* Hidden Receipt for Printing */}
            <div className="hidden print:block receipt-container">
                <div className="text-center mb-8">
                    <h1 className="text-xl font-black uppercase">AURUM TERMINAL</h1>
                    <p className="text-[10px] uppercase font-bold tracking-widest mt-1">Reçu de Transaction</p>
                    <div className="border-b-2 border-black/10 my-4" />
                </div>

                <div className="space-y-4">
                    <div className="flex justify-between text-xs">
                        <span className="font-bold uppercase italic">Référence</span>
                        <span className="font-mono">#{order.reference}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                        <span className="font-bold uppercase italic">Date</span>
                        <span className="font-mono">{new Date(order.createdAt).toLocaleString()}</span>
                    </div>

                    <div className="border-t border-dashed border-black/20 my-4 pt-4" />

                    <div className="space-y-2">
                        <p className="text-[10px] uppercase text-black/60 font-black mb-2">Détails Opération ({isAchat ? 'ACHAT CLIENT' : 'VENTE CLIENT'})</p>
                        <div className="flex justify-between text-sm">
                            <span className="font-bold uppercase">Montant Devise</span>
                            <span className="font-mono font-black">{parseFloat(order.transaction.amountNative).toFixed(2)} {order.transaction.currency}</span>
                        </div>
                        <div className="flex justify-between text-[10px]">
                            <span className="font-bold uppercase">Taux Appliqué</span>
                            <span className="font-mono">{parseFloat(order.transaction.rateApplied ?? '0').toFixed(2)} DZD</span>
                        </div>
                        <div className="flex justify-between text-lg font-black pt-2">
                            <span className="uppercase italic">Total DZD</span>
                            <span className="font-mono">{parseFloat(order.transaction.amountDzd).toLocaleString()} DZD</span>
                        </div>
                    </div>

                    <div className="border-t border-dashed border-black/20 my-4 pt-4" />

                    <div className="space-y-1 text-[10px]">
                        <p className="font-bold uppercase">Client</p>
                        <p className="font-mono">{order.client?.fullName || 'PASSAGE'}</p>
                        {order.transaction.recipientAddress && (
                            <p className="font-mono truncate">{order.transaction.recipientAddress}</p>
                        )}
                    </div>
                </div>

                <div className="mt-12 text-center text-[8px] uppercase font-bold tracking-tighter leading-tight text-black/40">
                    Merci de votre confiance.<br />
                    AURUM SECURITY PROTOCOL ACTIF.<br />
                    Ce document fait foi de confirmation de transfert.
                </div>
            </div>
        </div>
    )
}
