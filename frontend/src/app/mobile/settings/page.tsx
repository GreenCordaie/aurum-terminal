'use client'

import { useState } from 'react'
import {
  Settings, Users, MessageSquare, Key,
  Activity, Wrench, Zap,
  Bell, BarChart2, LogOut
} from 'lucide-react'
import { useUsers, usePatchUser, useRates, usePutRates, useTestTelegram } from '@/lib/hooks'
import { useAuthStore } from '@/store/auth'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

type Tab = 'general' | 'users' | 'telegram' | 'apikeys'

const TABS: { key: Tab; label: string; Icon: React.ElementType }[] = [
  { key: 'general',  label: 'General',  Icon: Settings       },
  { key: 'users',    label: 'Users',    Icon: Users          },
  { key: 'telegram', label: 'Telegram', Icon: MessageSquare  },
  { key: 'apikeys',  label: 'API Keys', Icon: Key            },
]

// ─── Toggle switch ─────────────────────────────────────────────────────────────
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`w-11 h-6 rounded-full relative transition-colors flex items-center px-1 ${on ? 'bg-gold' : 'bg-surface-highest'}`}
    >
      <div className={`w-4 h-4 rounded-full shadow transition-transform ${on ? 'translate-x-5 bg-[#251A00]' : 'translate-x-0 bg-text-muted'}`} />
    </button>
  )
}

// ─── General Tab ───────────────────────────────────────────────────────────────
function GeneralTab() {
  const [liveMode,     setLiveMode]     = useState(true)
  const [maintenance,  setMaintenance]  = useState(false)
  const [newOrders,    setNewOrders]    = useState(true)
  const [largeTx,      setLargeTx]     = useState(false)

  return (
    <div className="space-y-6">
      {/* System status */}
      <section className="space-y-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-1 flex items-center gap-2">
          System Config
          <span className="text-[8px] font-bold px-1.5 py-0.5 bg-surface-base rounded text-text-muted opacity-60">LOCAL</span>
        </h3>

        <div className="bg-surface-base rounded-xl divide-y divide-surface-highest/30">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-highest flex items-center justify-center">
                <Activity size={18} className="text-success" />
              </div>
              <div>
                <p className="text-sm font-bold">Platform Mode</p>
                <p className="text-[10px] text-text-muted uppercase tracking-tight">Live Production</p>
              </div>
            </div>
            <Toggle on={liveMode} onToggle={() => setLiveMode(v => !v)} />
          </div>

          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface-highest flex items-center justify-center">
                <Wrench size={18} className="text-gold" />
              </div>
              <div>
                <p className="text-sm font-bold">Maintenance Mode</p>
                <p className="text-[10px] text-text-muted uppercase tracking-tight">{maintenance ? 'Active' : 'Disabled'}</p>
              </div>
            </div>
            <Toggle on={maintenance} onToggle={() => setMaintenance(v => !v)} />
          </div>
        </div>
      </section>

      {/* Rate limit */}
      <section className="bg-surface-base rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-highest flex items-center justify-center">
              <Zap size={18} className="text-gold" />
            </div>
            <div>
              <p className="text-sm font-bold">API Rate Limit</p>
              <p className="text-[10px] text-text-muted uppercase tracking-tight">Requests per minute</p>
            </div>
          </div>
          <span className="font-mono text-gold text-sm font-bold">1,200</span>
        </div>
        <div className="w-full bg-surface-highest h-1.5 rounded-full overflow-hidden">
          <div className="h-full bg-gold w-2/3 rounded-full" />
        </div>
      </section>

      {/* Notifications */}
      <section className="space-y-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-1 flex items-center gap-2">
          Notifications
          <span className="text-[8px] font-bold px-1.5 py-0.5 bg-surface-base rounded text-text-muted opacity-60">LOCAL</span>
        </h3>
        <div className="bg-surface-base rounded-xl divide-y divide-surface-highest/30">
          {[
            { label: 'Nouvelles commandes', icon: Bell,     state: newOrders,  set: setNewOrders  },
            { label: 'Volume important',    icon: BarChart2, state: largeTx,   set: setLargeTx    },
          ].map(({ label, icon: Icon, state, set }) => (
            <div key={label} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Icon size={18} className="text-text-muted" />
                <span className="text-sm font-medium">{label}</span>
              </div>
              <Toggle on={state} onToggle={() => set(v => !v)} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

// ─── Users Tab ─────────────────────────────────────────────────────────────────
function UsersTab() {
  const { data,    isLoading } = useUsers()
  const { mutate: patch }      = usePatchUser()

  const users = data?.users ?? []

  function roleBadge(role: string) {
    if (role === 'ADMIN')    return 'bg-gold/10 text-gold'
    if (role === 'AGENT')    return 'bg-success/10 text-success'
    if (role === 'TRAITEUR') return 'bg-gold-dim/10 text-gold-dim'
    return 'bg-surface-highest text-text-muted'
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="bg-surface-base rounded-xl h-24 animate-pulse" />)}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {users.map(u => (
        <div key={u.id} className="bg-surface-base rounded-xl p-4 border-l-2 border-gold/30">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-highest border border-surface-high flex items-center justify-center">
                <span className="font-mono text-xs font-bold text-gold">{u.username.slice(0, 2).toUpperCase()}</span>
              </div>
              <div>
                <p className="text-sm font-bold">{u.username}</p>
                <p className="font-mono text-[10px] text-text-muted">ID: {u.id.slice(0, 8)}</p>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${roleBadge(u.role)}`}>
              {u.role}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-surface-highest/30">
            <span className={`text-[10px] font-mono ${u.isActive ? 'text-success' : 'text-danger'}`}>
              {u.isActive ? '● Active' : '○ Inactive'}
            </span>
            <button
              onClick={() => patch({ id: u.id, isActive: !u.isActive })}
              className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded bg-surface-highest hover:bg-surface-high transition-colors text-text-muted"
            >
              {u.isActive ? 'Suspend' : 'Activate'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Telegram Tab ──────────────────────────────────────────────────────────────
function TelegramTab() {
  const [newOrders, setNewOrders] = useState(true)
  const [payments,  setPayments]  = useState(true)
  const [largeVol,  setLargeVol]  = useState(false)
  const { mutate: testBot, isPending: isTesting, isSuccess: testOk, isError: testErr } = useTestTelegram()

  return (
    <div className="space-y-6">
      {/* Bot status */}
      <section className="bg-surface-base rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-bold">@AurumTerminal_Bot</p>
            <p className="font-mono text-[10px] text-text-muted">ID: BOT-AUR-001</p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-success/10 text-success text-[10px] font-bold uppercase tracking-wider">Live</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface-low rounded-lg p-3">
            <p className="text-[10px] text-text-muted uppercase mb-1">Uptime</p>
            <p className="font-mono font-bold text-text-muted">N/A</p>
          </div>
          <div className="bg-surface-low rounded-lg p-3">
            <p className="text-[10px] text-text-muted uppercase mb-1">Latency</p>
            <p className="font-mono font-bold text-text-muted">N/A</p>
          </div>
        </div>
      </section>

      {/* Notification toggles */}
      <section className="space-y-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-1">Notification Engine</h3>
        <div className="bg-surface-base rounded-xl divide-y divide-surface-highest/30">
          {[
            { label: 'Nouvelles commandes', state: newOrders, set: setNewOrders },
            { label: 'Paiements',           state: payments,  set: setPayments  },
            { label: 'Volume important',    state: largeVol,  set: setLargeVol  },
          ].map(({ label, state, set }) => (
            <div key={label} className="flex items-center justify-between p-4">
              <span className="text-sm font-medium">{label}</span>
              <Toggle on={state} onToggle={() => set(v => !v)} />
            </div>
          ))}
        </div>
      </section>

      {/* Webhook */}
      <section className="bg-surface-base rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Webhook Gateway</h3>
          <span className="font-mono text-[10px] text-success font-bold">CONNECTED</span>
        </div>
        <div className="bg-surface-highest rounded-lg p-3 border-b-2 border-gold-dim">
          <p className="text-[10px] text-text-muted uppercase mb-2">Endpoint URL</p>
          <code className="font-mono text-xs text-gold block truncate">https://api.aurum.exchange/v1/webhooks/tg</code>
        </div>
        <button
          onClick={() => testBot()}
          disabled={isTesting}
          className={`w-full font-bold py-3 rounded-lg flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-widest disabled:opacity-50 ${testOk ? 'bg-success/10 text-success' : testErr ? 'bg-danger/10 text-danger' : 'bg-surface-highest hover:bg-surface-high text-text-primary'}`}
        >
          {isTesting ? 'Envoi...' : testOk ? '✓ Envoyé' : testErr ? '✗ Erreur' : 'Test Webhook'}
        </button>
      </section>
    </div>
  )
}

// ─── API Keys Tab ──────────────────────────────────────────────────────────────
function ApiKeysTab() {
  return (
    <div className="space-y-4">
      <div className="bg-surface-base rounded-xl p-8 flex flex-col items-center gap-3 text-center">
        <Key size={28} className="text-text-muted opacity-40" />
        <p className="text-sm font-bold text-text-muted">Aucune clé API configurée</p>
        <p className="text-xs text-text-muted opacity-60 leading-relaxed">
          Contactez l'administrateur système pour configurer des clés d'accès API.
        </p>
      </div>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function MobileSettingsPage() {
  const [tab,   setTab]   = useState<Tab>('general')
  const router              = useRouter()
  const { clearAuth }       = useAuthStore()

  async function handleLogout() {
    await api.post('/api/auth/logout', {}).catch(() => {})
    clearAuth()
    router.replace('/login')
  }

  return (
    <div className="px-4 pt-6 pb-8 max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">Configuration</p>
          <h1 className="text-2xl font-black uppercase tracking-tight text-gold">Admin Panel</h1>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-danger/70 hover:text-danger transition-colors text-[10px] font-bold uppercase tracking-widest"
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>

      {/* Tabs */}
      <nav className="flex gap-2 overflow-x-auto no-scrollbar py-1 sticky top-14 bg-surface-lowest z-10">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors flex-shrink-0 ${tab === key ? 'bg-gold text-[#251A00]' : 'bg-surface-base text-text-muted hover:text-text-primary'}`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </nav>

      {/* Tab content */}
      {tab === 'general'  && <GeneralTab  />}
      {tab === 'users'    && <UsersTab    />}
      {tab === 'telegram' && <TelegramTab />}
      {tab === 'apikeys'  && <ApiKeysTab  />}
    </div>
  )
}
