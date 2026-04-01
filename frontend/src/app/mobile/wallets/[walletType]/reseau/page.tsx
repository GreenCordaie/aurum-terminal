'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Zap, Network, User, Wallet,
  CheckCircle, AlertTriangle, Plus, ArrowRight, Loader2
} from 'lucide-react'
import { useClients } from '@/lib/hooks'

interface NetworkType {
  id: string
  label: string
  sublabel: string
  desc: string
  badge: string
  badgeCls: string
  meta: string
  metaCls: string
  icon: React.ElementType
}

const NETWORKS: NetworkType[] = [
  {
    id: 'internal',
    label: 'Binance to Binance',
    sublabel: 'Interne Gratuit',
    desc: 'Transfert instantané via Binance ID ou Email. Aucuns frais de réseau appliqués.',
    badge: '✓ INSTANTANÉ • 0% FEES',
    badgeCls: 'text-success',
    meta: '0.00 USDT',
    metaCls: 'text-success',
    icon: Zap,
  },
  {
    id: 'bep20',
    label: 'Network (BEP-20)',
    sublabel: 'Smart Chain',
    desc: 'Transfert via la BNB Smart Chain vers des portefeuilles externes comme Redotpay.',
    badge: '~2 MIN • 0.29 USDT FEES',
    badgeCls: 'text-text-muted',
    meta: '0.29 USDT',
    metaCls: 'text-warning',
    icon: Network,
  },
]

export default function ReseauPage({ params }: { params: Promise<{ walletType: string }> }) {
  const { walletType } = use(params)
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(null)

  const { data: clientsData, isLoading: clientsLoading } = useClients('', 1)
  const clients = (clientsData?.clients ?? []).slice(0, 5)

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="text-[10px] text-gold-dim font-mono font-bold uppercase tracking-widest">Protocole Sécurisé</p>
          <h1 className="font-bold text-base uppercase tracking-widest">Sélection Réseau</h1>
        </div>
      </div>

      <div className="flex-1 px-5 py-5 space-y-6 overflow-y-auto">
        <p className="text-sm text-text-muted">
          Choisissez la méthode de transfert de fonds vers votre compte de destination.
        </p>

        {/* Network options */}
        <div className="space-y-3">
          {NETWORKS.map(net => {
            const Icon = net.icon
            const isSelected = selected === net.id
            return (
              <button
                key={net.id}
                onClick={() => setSelected(net.id)}
                className={`w-full flex flex-col items-start p-5 rounded-xl text-left transition-all relative overflow-hidden border-2 ${isSelected
                    ? 'bg-surface-base border-gold'
                    : 'bg-surface-base border-transparent hover:border-surface-high'
                  }`}
              >
                {/* Background icon decor */}
                <div className="absolute top-0 right-0 p-4 opacity-[0.06]">
                  <Icon size={64} />
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-gold/10 rounded-lg flex items-center justify-center">
                    <Icon size={16} className="text-gold" />
                  </div>
                  <span className="text-xs font-bold text-gold uppercase tracking-widest">{net.sublabel}</span>
                </div>

                <h3 className="text-base font-bold mb-1">{net.label}</h3>
                <p className="text-xs text-text-muted leading-relaxed">{net.desc}</p>

                <div className={`mt-4 flex items-center gap-2 text-[10px] font-mono font-bold ${net.badgeCls}`}>
                  {net.badge}
                </div>

                {isSelected && (
                  <div className="absolute top-3 right-3">
                    <CheckCircle size={16} className="text-gold" />
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Verified recipients */}
        <section>
          <div className="flex items-center justify-between mb-3 px-1">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-text-muted">Clients Récents</h4>
            <button
              onClick={() => router.push('/mobile/clients/nouveau')}
              className="text-[10px] font-bold text-gold flex items-center gap-1 uppercase"
            >
              <Plus size={12} /> Nouveau
            </button>
          </div>

          <div className="space-y-2">
            {clientsLoading ? (
              <div className="flex justify-center py-4"><Loader2 className="animate-spin text-gold" size={20} /></div>
            ) : clients.length === 0 ? (
              <p className="text-center text-xs text-text-muted py-4 italic text-balance">Aucun client trouvé. Créez-en un pour faciliter les envois.</p>
            ) : (
              clients.map(r => {
                const identifier = r.binanceId || r.redotPayId || r.iban || 'ID: ' + r.idNumber || 'No ID'
                return (
                  <div
                    key={r.id}
                    onClick={() => router.push(`/mobile/transaction/nouveau?wallet=${walletType}&method=${selected || 'bep20'}&mode=vente&clientId=${r.id}`)}
                    className="p-4 bg-surface-base rounded-xl flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all hover:bg-surface-high/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-surface-highest rounded-lg flex items-center justify-center relative">
                        <User size={18} className="text-gold-dim" />
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-success rounded-full border-2 border-surface-base flex items-center justify-center">
                          <CheckCircle size={8} className="text-surface-lowest" strokeWidth={3} />
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold truncate max-w-[140px] uppercase text-text-primary">{r.fullName}</p>
                        <p className="font-mono text-[10px] text-text-muted truncate max-w-[140px]">{identifier}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-text-muted uppercase">Statut</p>
                      <p className="font-mono text-[10px] text-success">VÉRIFIÉ</p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Warning */}
        <div className="p-4 bg-danger/5 border-l-2 border-danger rounded-r-lg">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={14} className="text-danger" />
            <span className="text-[10px] font-bold text-danger uppercase tracking-wider">Avertissement Réseau</span>
          </div>
          <p className="text-[10px] text-danger/80 font-mono leading-relaxed">
            Assurez-vous que l'adresse de destination supporte le réseau sélectionné.
            Les fonds envoyés sur un mauvais réseau sont définitivement perdus.
          </p>
        </div>
      </div>

      {/* Confirm */}
      <div className="px-5 pb-6 pt-3 bg-surface-lowest border-t border-surface-base">
        <button
          disabled={!selected}
          onClick={() => router.push(`/mobile/transaction/nouveau?wallet=${walletType}&method=${selected}&mode=vente`)}
          className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-4 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          Confirmer le Réseau
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}
