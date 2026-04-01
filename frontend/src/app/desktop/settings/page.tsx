'use client'

import { useState, useEffect } from 'react'
import { useRef } from 'react'
import {
  Save, Plus, Trash2, Check, Eye, EyeOff,
  AlertTriangle, Download, User, Key, MoreVertical, Loader2, QrCode, X as XIcon
} from 'lucide-react'
import {
  useUsers, usePatchUser, useRates, usePutRates,
  useWallets, useCreateWallet, useCreateAccount, usePatchAccount, useDeleteAccount,
  useCreateUser, useAuditLogs, useAuditSummary, useUploadFile
} from '@/lib/hooks'
import type { ApiUser } from '@/lib/hooks'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

// ─── Types ────────────────────────────────────────────────────────────────────
type SettingsTab = 'Utilisateurs' | 'Général' | 'Comptes & Wallets' | 'Sécurité' | 'API Keys'
type UserRole = 'ADMIN' | 'AGENT' | 'TRAITEUR'

const SYS_METRICS = [
  { label: 'Network Latency', value: '14ms', cls: 'text-success' },
  { label: 'Active Sessions', value: '312', cls: 'text-success' },
  { label: 'Vault Health', value: 'OPTIMAL', cls: 'text-gold' },
  { label: 'Core Temp', value: '32°C', cls: 'text-success' },
]

const STATUS_CFG: Record<string, string> = {
  // Audit Actions
  USER_CREATED: 'text-success bg-surface-highest border border-success/10',
  USER_UPDATED: 'text-gold bg-surface-highest border border-gold/10',
  ORDER_STATUS_CHANGED: 'text-indigo-400 bg-surface-highest border border-indigo-400/10',
  TRANSACTION_COMPLETED: 'text-success bg-surface-highest border border-success/10',
  LOGIN_SUCCESS: 'text-text-muted bg-surface-highest',
  // UI legacy statuses
  SUCCESS: 'text-success bg-success/10',
  DENIED: 'text-danger bg-danger/10',
  REJECTED: 'text-danger bg-danger/10',
  EVENT: 'text-text-muted bg-surface-highest',
}


const TABS: SettingsTab[] = ['Utilisateurs', 'Général', 'Comptes & Wallets', 'API Keys', 'Sécurité']


// ─── Tab: Utilisateurs ────────────────────────────────────────────────────────
const ROLE_SELECT_CFG: Record<UserRole, { cls: string; options: string[] }> = {
  ADMIN: { cls: 'text-gold-dim', options: ['Admin', 'Staff', 'Compliance'] },
  AGENT: { cls: 'text-text-primary', options: ['Staff', 'Admin', 'Compliance'] },
  TRAITEUR: { cls: 'text-text-primary', options: ['Staff', 'Admin', 'Compliance'] },
}

function UsersTab() {
  const { data, isLoading } = useUsers()
  const { data: auditData } = useAuditSummary()
  const { mutate: patchUser } = usePatchUser()
  const createUser = useCreateUser()

  const users = data?.users ?? []
  const recentAudit = auditData?.recent ?? []

  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'AGENT' as UserRole })
  const [error, setError] = useState<string | null>(null)

  function getInitials(username: string) {
    return username.slice(0, 2).toUpperCase()
  }

  function avatarCls(role: string) {
    if (role === 'ADMIN') return 'text-gold'
    if (role === 'AGENT') return 'text-success'
    return 'text-text-muted'
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await createUser.mutateAsync(form)
      setShowAdd(false)
      setForm({ username: '', email: '', password: '', role: 'AGENT' })
    } catch (err: any) {
      setError(err.response?.data?.message || "Erreur de création")
    }
  }

  return (
    <div className="space-y-6">

      {/* ── User Management Table ─────────────────────────────────────── */}
      <section className="bg-surface-base overflow-hidden">
        <div className="px-8 py-6 border-b border-surface-lowest flex justify-between items-center">
          <div className="flex items-center gap-2">
            <User size={16} className="text-gold-dim" />
            <h3 className="text-xs font-bold uppercase tracking-widest">User Management</h3>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="text-xs font-bold uppercase tracking-widest text-gold flex items-center gap-2 hover:translate-x-0.5 transition-transform"
          >
            Add Member
            <Plus size={13} strokeWidth={2.5} />
          </button>
        </div>

        {showAdd && (
          <div className="p-8 bg-surface-low border-b border-surface-lowest animate-in slide-in-from-top duration-300">
            <form onSubmit={handleCreateUser} className="max-w-4xl grid grid-cols-5 gap-6 items-end">
              <div className="col-span-1">
                <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block tracking-widest">Username</label>
                <input
                  required
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  placeholder="vince_k"
                  className="w-full bg-surface-base px-4 py-2.5 text-xs outline-none focus:ring-1 focus:ring-gold-dim/30 border-none font-mono"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block tracking-widest">Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="vince@aurum.com"
                  className="w-full bg-surface-base px-4 py-2.5 text-xs outline-none focus:ring-1 focus:ring-gold-dim/30 border-none font-mono"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block tracking-widest">Password</label>
                <input
                  required
                  type="password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full bg-surface-base px-4 py-2.5 text-xs outline-none focus:ring-1 focus:ring-gold-dim/30 border-none font-mono"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block tracking-widest">Protocol Role</label>
                <select
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value as any })}
                  className="w-full bg-surface-base px-4 py-2.5 text-xs outline-none border-none font-bold uppercase tracking-widest"
                >
                  {['ADMIN', 'AGENT', 'TRAITEUR'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="col-span-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 text-[10px] font-bold uppercase text-text-muted hover:text-white"
                >Cancel</button>
                <button
                  disabled={createUser.isPending}
                  className="flex-[1.5] py-2.5 bg-gold text-[#251A00] text-[10px] font-black uppercase tracking-widest hover:brightness-110 disabled:opacity-50"
                >
                  {createUser.isPending ? 'Deploying...' : 'Provision'}
                </button>
              </div>
              {error && <p className="col-span-5 text-[10px] text-danger font-bold uppercase mt-2">{error}</p>}
            </form>
          </div>
        )}

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={24} className="text-gold animate-spin" />
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-low border-b border-surface-highest">
                  {['Identity', 'Protocol Role', 'Last Pulse', ''].map(h => (
                    <th key={h} className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-lowest">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-surface-high transition-colors">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 bg-surface-highest flex items-center justify-center text-[10px] font-black uppercase ${avatarCls(u.role)}`}>
                          {getInitials(u.username)}
                        </div>
                        <div>
                          <p className="text-xs font-bold">{u.username}</p>
                          <p className="text-[10px] text-text-muted font-mono">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <select
                        value={u.role}
                        onChange={e => patchUser({ id: u.id, role: e.target.value })}
                        className={`bg-transparent border-none text-[10px] font-bold uppercase tracking-widest focus:ring-0 cursor-pointer ${avatarCls(u.role)}`}
                      >
                        {['ADMIN', 'AGENT', 'TRAITEUR'].map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-8 py-5">
                      <p className="font-mono text-[10px]">
                        {new Date(u.updatedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        onClick={() => patchUser({ id: u.id, isActive: !u.isActive })}
                        className={`text-[10px] font-bold uppercase px-2 py-1 transition-colors ${u.isActive ? 'text-success hover:text-danger' : 'text-danger hover:text-success'}`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* ── Recent Audit Pulse ────────────────────────────────────────── */}
      <section className="bg-surface-base p-8">
        <div className="flex items-center gap-2 mb-6">
          <Download size={16} className="text-gold-dim" />
          <h3 className="text-xs font-bold uppercase tracking-widest">Recent Audit Pulse</h3>
        </div>
        <div className="space-y-1">
          {recentAudit.length === 0 ? (
            <p className="text-[10px] text-text-muted italic py-4">No recent activity found.</p>
          ) : recentAudit.map((e, i) => (
            <div key={i} className="flex items-start gap-4 p-3 hover:bg-surface-highest transition-colors cursor-default">
              <span className="font-mono text-[9px] text-text-muted mt-0.5 shrink-0">
                {new Date(e.createdAt).toLocaleTimeString('fr-FR')}
              </span>
              <div className="text-[10px] font-medium leading-normal flex items-center gap-2">
                <span className="text-gold font-bold">{e.user?.username ?? 'SYSTEM'}</span>
                <span className={`px-1.5 py-0.5 font-black uppercase text-[8px] ${STATUS_CFG[e.action] ?? STATUS_CFG.DEFAULT}`}>
                  {e.action}
                </span>
                <span className="text-text-muted font-mono">{e.entityType} #{e.entityId?.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── System Metrics Float Grid ─────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-6">
        {SYS_METRICS.map(m => (
          <div key={m.label} className="bg-surface-base p-6 flex flex-col items-center text-center">
            <span className="text-[10px] uppercase tracking-widest text-text-muted mb-2">{m.label}</span>
            <span className={`font-mono text-lg font-bold ${m.cls}`}>{m.value}</span>
          </div>
        ))}
      </div>

    </div>
  )
}

// ─── Tab: Comptes & Wallets ──────────────────────────────────────────────────
function WalletsTab() {
  const { data, isLoading } = useWallets()
  const createWallet = useCreateWallet()
  const createAccount = useCreateAccount()
  const patchAccount = usePatchAccount()
  const deleteAccount = useDeleteAccount()
  const { mutateAsync: uploadFile } = useUploadFile()

  const [newWalletLabel, setNewWalletLabel] = useState('')
  const [newWalletType, setNewWalletType] = useState('BINANCE')
  const [newWalletCurrency, setNewWalletCurrency] = useState('USDT')

  const [addingAccountTo, setAddingAccountTo] = useState<string | null>(null)
  const [newAccLabel, setNewAccLabel] = useState('')
  const [newAccHolder, setNewAccHolder] = useState('')
  const [newAccId, setNewAccId] = useState('')
  const [newAccQrUrl, setNewAccQrUrl] = useState<string | null>(null)
  const [uploadingQr, setUploadingQr] = useState(false)
  const qrInputRef = useRef<HTMLInputElement>(null)

  const wallets = data?.wallets ?? []

  async function handleAddWallet() {
    if (!newWalletLabel) return
    await createWallet.mutateAsync({ label: newWalletLabel, type: newWalletType, currency: newWalletCurrency })
    setNewWalletLabel('')
  }

  async function handleQrUpload(file: File) {
    setUploadingQr(true)
    try {
      const { url } = await uploadFile(file)
      setNewAccQrUrl(url)
    } catch { /* silently fail */ }
    finally { setUploadingQr(false) }
  }

  async function handleAddAccount(walletId: string) {
    if (!newAccLabel) return
    await createAccount.mutateAsync({ walletId, label: newAccLabel, holderName: newAccHolder || undefined, identifier: newAccId || undefined, qrCodeUrl: newAccQrUrl || undefined })
    setNewAccLabel('')
    setNewAccHolder('')
    setNewAccId('')
    setNewAccQrUrl(null)
    setAddingAccountTo(null)
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-text-primary">Gestion des Fonds</h2>
          <p className="text-text-muted text-sm mt-1">Configurez vos portefeuilles et comptes de réception du terminal.</p>
        </div>
      </div>

      {/* Ajout Rapide Wallet */}
      <div className="bg-surface-base p-6 border-l-4 border-gold shadow-card max-w-2xl">
        <h3 className="text-xs font-bold uppercase tracking-widest mb-4">Nouveau Portefeuille</h3>
        <div className="grid grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="Label (ex: Binance Business)"
            value={newWalletLabel}
            onChange={e => setNewWalletLabel(e.target.value)}
            className="col-span-2 bg-surface-highest px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-gold-dim"
          />
          <select
            value={newWalletType}
            onChange={e => setNewWalletType(e.target.value)}
            className="bg-surface-highest px-3 py-2 text-xs uppercase font-bold outline-none"
          >
            {['BINANCE', 'REDOTPAY', 'EUR_VIREMENT', 'ESPECE_USD', 'ESPECE_EUR', 'ESPECE_CAD'].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button
            onClick={handleAddWallet}
            className="bg-gold-gradient text-[#251A00] font-black text-[10px] uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all"
          >
            Créer
          </button>
        </div>
      </div>

      {/* Liste des Wallets */}
      <div className="grid grid-cols-1 gap-6">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="text-gold animate-spin" />
          </div>
        ) : wallets.map(w => (
          <div key={w.id} className="bg-surface-base overflow-hidden border border-surface-lowest">
            <div className="px-6 py-4 bg-surface-low border-b border-surface-lowest flex justify-between items-center">
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-gold">account_balance_wallet</span>
                <div>
                  <h4 className="text-sm font-bold uppercase">{w.label}</h4>
                  <p className="text-[10px] text-text-muted font-mono">{w.type} • {w.currency}</p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <div className="text-right">
                  <p className="text-[9px] uppercase text-text-muted">Solde Global</p>
                  <p className="font-mono text-sm font-bold text-success">
                    {w.totalBalanceDzd.toLocaleString()} <span className="text-[10px]">DZD</span>
                  </p>
                </div>
                <button
                  onClick={() => setAddingAccountTo(w.id)}
                  className="flex items-center gap-2 text-[10px] font-bold uppercase text-gold hover:text-white transition-colors"
                >
                  <Plus size={14} /> Ajouter un compte
                </button>
              </div>
            </div>

            {/* Formulaire ajout compte (inline) */}
            {addingAccountTo === w.id && (
              <div className="px-10 py-5 bg-surface-highest/30 border-b border-surface-lowest animate-in slide-in-from-top-2 duration-200">
                <input
                  ref={qrInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0]
                    if (f) handleQrUpload(f)
                    e.target.value = ''
                  }}
                />
                <div className="flex items-end gap-4 flex-wrap">
                  <div className="flex-1 min-w-[140px]">
                    <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block">Label du compte</label>
                    <input
                      autoFocus
                      value={newAccLabel}
                      onChange={e => setNewAccLabel(e.target.value)}
                      placeholder="ex: Binance Principal"
                      className="w-full bg-surface-base px-3 py-2 text-xs border border-white/5 outline-none focus:border-gold/30"
                    />
                  </div>
                  <div className="flex-1 min-w-[160px]">
                    <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block">Nom & Prénom titulaire</label>
                    <input
                      value={newAccHolder}
                      onChange={e => setNewAccHolder(e.target.value)}
                      placeholder="ex: Mohamed Amine Bensalem"
                      className="w-full bg-surface-base px-3 py-2 text-xs border border-white/5 outline-none focus:border-gold/30"
                    />
                  </div>
                  <div className="flex-[2] min-w-[200px]">
                    <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block">Numéro de compte (IBAN, Email, Adresse...)</label>
                    <input
                      value={newAccId}
                      onChange={e => setNewAccId(e.target.value)}
                      placeholder="0x... ou email@example.com"
                      className="w-full bg-surface-base px-3 py-2 text-xs border border-white/5 outline-none focus:border-gold/30"
                    />
                  </div>
                  {/* QR Code Upload */}
                  <div className="min-w-[120px]">
                    <label className="text-[9px] uppercase font-bold text-text-muted mb-2 block">QR Code (optionnel)</label>
                    {newAccQrUrl ? (
                      <div className="relative w-[80px] h-[80px] border border-surface-lowest">
                        <img src={`${API_URL}${newAccQrUrl}`} alt="QR" className="w-full h-full object-contain bg-white p-1" />
                        <button type="button" onClick={() => setNewAccQrUrl(null)} className="absolute -top-2 -right-2 w-5 h-5 bg-danger rounded-full flex items-center justify-center">
                          <XIcon size={10} className="text-white" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => qrInputRef.current?.click()}
                        disabled={uploadingQr}
                        className="w-[80px] h-[80px] border border-dashed border-surface-lowest hover:border-gold/30 flex flex-col items-center justify-center gap-1 text-text-muted hover:text-gold transition-colors disabled:opacity-50"
                      >
                        {uploadingQr ? <Loader2 size={16} className="animate-spin" /> : <QrCode size={16} />}
                        <span className="text-[8px] uppercase font-bold">Upload</span>
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setAddingAccountTo(null); setNewAccQrUrl(null) }}
                      className="px-4 py-2 text-[10px] font-bold uppercase text-text-muted hover:text-white"
                    >Annuler</button>
                    <button
                      onClick={() => handleAddAccount(w.id)}
                      className="px-6 py-2 bg-gold text-[#251A00] text-[10px] font-black uppercase tracking-widest"
                    >Enregistrer</button>
                  </div>
                </div>
              </div>
            )}

            {/* Liste des comptes du wallet */}
            <div className="divide-y divide-surface-lowest">
              {w.accounts.length === 0 ? (
                <div className="px-10 py-6 text-[10px] text-text-muted italic opacity-40 uppercase tracking-widest">
                  Aucun compte lié à ce portefeuille
                </div>
              ) : w.accounts.map(acc => (
                <div key={acc.id} className="px-10 py-4 flex justify-between items-center group hover:bg-surface-high transition-colors">
                  <div className="flex items-center gap-6">
                    <div className="w-1 h-8 bg-surface-highest group-hover:bg-gold transition-colors" />
                    {acc.qrCodeUrl && (
                      <img
                        src={`${API_URL}${acc.qrCodeUrl}`}
                        alt="QR"
                        className="w-10 h-10 object-contain bg-white p-0.5 border border-surface-lowest"
                      />
                    )}
                    <div>
                      <p className="text-xs font-bold">{acc.label}</p>
                      {acc.holderName && <p className="text-[10px] text-gold font-bold">{acc.holderName}</p>}
                      <p className="text-[10px] text-text-muted font-mono">{acc.identifier || 'Sans identifiant'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-right">
                      <p className="font-mono text-xs text-text-primary">
                        {acc.balanceNative.toLocaleString()} <span className="text-[10px] text-text-muted">{w.currency}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          const val = window.prompt('Nouvel identifiant :', acc.identifier || '')
                          if (val !== null) patchAccount.mutate({ id: acc.id, identifier: val })
                        }}
                        className="p-1.5 text-text-muted hover:text-gold transition-colors"
                      >
                        <Key size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Désactiver ce compte ?')) deleteAccount.mutate(acc.id)
                        }}
                        className="p-1.5 text-text-muted hover:text-danger transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Tab: Général ─────────────────────────────────────────────────────────────
function GeneralTab() {
  const { data: ratesData, isLoading: ratesLoading } = useRates()
  const { mutateAsync: putRates, isPending: isSaving } = usePutRates()

  // Local editable copy: { currency, buy, sell } strings
  const [localRates, setLocalRates] = useState<{ currency: string; buy: string; sell: string }[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (ratesData?.rates) {
      setLocalRates(
        Object.entries(ratesData.rates).map(([currency, v]) => ({
          currency,
          buy: String(v.buy),
          sell: String(v.sell),
        }))
      )
    }
  }, [ratesData])

  function updateRate(i: number, field: 'buy' | 'sell', val: string) {
    setLocalRates(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: val } : r))
    setSaved(false)
  }

  async function handleSave() {
    const payload = localRates
      .filter(r => !isNaN(parseFloat(r.buy)) && !isNaN(parseFloat(r.sell)))
      .map(r => ({ currency: r.currency, buy: parseFloat(r.buy), sell: parseFloat(r.sell) }))
    await putRates(payload)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-8">

      {/* ── Paramètres généraux ───────────────────────────────────────── */}
      <div className="space-y-4 max-w-2xl">
        <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted">Paramètres généraux</h3>
        {[
          { label: 'Nom de la boutique', value: 'Aurum Exchange', hint: 'Affiché sur les reçus et confirmations', secret: false },
          { label: 'Devise de référence', value: 'DZD', hint: 'Toutes les opérations sont calculées en DZD', secret: false },
          { label: 'Token Telegram Bot', value: '•••••••••••••••••••', hint: 'Token Grammy pour les notifications traiteurs', secret: true },
          { label: 'QR TTL (minutes)', value: '10', hint: 'Durée de validité des tokens QR one-time', secret: false },
        ].map(item => (
          <div key={item.label} className="bg-surface-base p-5">
            <label className="block text-[9px] text-text-muted uppercase tracking-widest mb-2">{item.label}</label>
            <input
              type={item.secret ? 'password' : 'text'}
              defaultValue={item.value}
              className="w-full bg-surface-highest px-4 py-2.5 font-mono text-sm outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all border-none"
            />
            <p className="text-[10px] text-text-muted mt-2">{item.hint}</p>
          </div>
        ))}
      </div>

      {/* ── Taux de change ────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-text-muted">Taux de change</h3>
            <p className="text-[10px] text-text-muted mt-1">Les modifications s'appliquent immédiatement à toutes les transactions</p>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-60 ${saved ? 'bg-success/20 text-success border border-success/20' : 'bg-gold-gradient text-[#251A00] hover:brightness-110 active:scale-[0.98]'
              }`}
          >
            {isSaving ? <><Loader2 size={13} className="animate-spin" /> Saving...</> : saved ? <><Check size={13} /> Sauvegardé</> : <><Save size={13} /> Sauvegarder</>}
          </button>
        </div>
        <div className="bg-surface-base overflow-hidden">
          <div className="grid grid-cols-[120px_1fr_1fr_120px] px-5 py-3 bg-surface-high gap-4">
            {['Devise', 'Taux achat (DZD)', 'Taux vente (DZD)', 'Date MAJ'].map(h => (
              <span key={h} className="text-[9px] text-text-muted uppercase tracking-wider font-medium">{h}</span>
            ))}
          </div>
          {ratesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="text-gold animate-spin" />
            </div>
          ) : localRates.map((r, i) => (
            <div key={r.currency} className="grid grid-cols-[120px_1fr_1fr_120px] px-5 py-4 border-t border-surface-highest gap-4 items-center hover:bg-surface-high transition-colors">
              <span className="font-mono font-bold text-sm">{r.currency}</span>
              <input
                type="text" value={r.buy}
                onChange={e => updateRate(i, 'buy', e.target.value)}
                className="w-full bg-surface-highest px-3 py-2 font-mono text-sm text-success outline-none focus:ring-1 focus:ring-success/30 transition-all border-none"
              />
              <input
                type="text" value={r.sell}
                onChange={e => updateRate(i, 'sell', e.target.value)}
                className="w-full bg-surface-highest px-3 py-2 font-mono text-sm text-warning outline-none focus:ring-1 focus:ring-warning/30 transition-all border-none"
              />
              <span className="text-xs text-text-muted font-mono">{ratesData?.date ?? '—'}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-text-muted">* Achat = prix auquel vous achetez des clients. Vente = prix auquel vous leur vendez.</p>
      </div>

      <button
        onClick={handleSave}
        className={`flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${saved ? 'bg-success/20 text-success border border-success/20' : 'bg-gold-gradient text-[#251A00] hover:brightness-110 active:scale-[0.98]'
          }`}
      >
        {saved ? <><Check size={13} /> Sauvegardé</> : <><Save size={13} /> Sauvegarder les paramètres</>}
      </button>

    </div>
  )
}

// ─── Tab: API Keys ────────────────────────────────────────────────────────────
const API_KEYS = [
  {
    label: 'Production Trading Bot', icon: 'bolt', border: 'border-success',
    badge: 'Read/Write', badgeCls: 'bg-success/10 text-success',
    created: '2023-11-12', lastUsed: '2m ago', lastUsedCls: '',
    value: 'kin_live_********************8a2f',
  },
  {
    label: 'Market Analysis Tool', icon: 'monitoring', border: 'border-gold',
    badge: 'Read Only', badgeCls: 'bg-gold/10 text-gold',
    created: '2023-12-01', lastUsed: '14h ago', lastUsedCls: '',
    value: 'kin_read_********************c41e',
  },
  {
    label: 'Staging Environment', icon: 'terminal', border: 'border-text-muted',
    badge: 'Full Access', badgeCls: 'bg-surface-highest text-text-muted',
    created: '2024-01-05', lastUsed: 'Expired', lastUsedCls: 'text-danger',
    value: 'kin_test_********************990b',
  },
]

const SCOPES = [
  { label: 'Spot Trading', desc: 'Execute buy and sell orders on spot markets.', checked: true, dangerDesc: false },
  { label: 'Futures & Derivatives', desc: 'Manage leveraged positions and perpetual swaps.', checked: false, dangerDesc: false },
  { label: 'Account Balance', desc: 'Read-only access to wallet balances and history.', checked: true, dangerDesc: false },
  { label: 'Withdrawals', desc: 'Transfer funds to external addresses (High Risk).', checked: false, dangerDesc: true },
]

const API_LOGS = [
  { ts: '14:22:01.882', key: 'Prod_Bot_01', endpoint: 'POST /v2/order/limit', status: '200 OK', statusCls: 'text-success', latency: '12ms' },
  { ts: '14:21:59.104', key: 'Market_Ana_X', endpoint: 'GET /v2/ticker/price', status: '200 OK', statusCls: 'text-success', latency: '8ms' },
  { ts: '14:21:55.230', key: 'Prod_Bot_01', endpoint: 'DELETE /v2/order/all', status: '403 Forbidden', statusCls: 'text-danger', latency: '4ms' },
]

function ApiKeysTab() {
  const [visibleKeys, setVisibleKeys] = useState<Record<number, boolean>>({})
  const [scopes, setScopes] = useState(SCOPES.map(s => s.checked))

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-gold mb-2">API Keys</h2>
          <p className="text-text-muted max-w-md text-sm">
            Manage programmatic access to the Kinetic liquidity engine. Secret keys are shown only once upon creation.
          </p>
        </div>
        <button className="bg-gold-gradient text-[#251A00] px-6 py-3 font-bold text-sm flex items-center gap-2 shadow-xl active:scale-95 transition-transform hover:brightness-110">
          <Plus size={16} strokeWidth={2.5} />
          Generate New Key
        </button>
      </div>

      {/* Bento grid */}
      <div className="grid grid-cols-12 gap-6">

        {/* Security health card */}
        <div className="col-span-12 lg:col-span-4 bg-surface-base p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Key size={80} className="text-text-primary" />
          </div>
          <h3 className="text-xs font-bold text-text-muted tracking-widest uppercase mb-6">Security Status</h3>
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-success/10 flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3fe397" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <p className="text-base font-bold">Protocol Guard Active</p>
              <p className="text-xs text-success italic">IP Whitelisting Required</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-text-muted">Active Keys</span>
              <span className="font-mono font-bold text-gold">04</span>
            </div>
            <div className="w-full bg-surface-highest h-1 overflow-hidden">
              <div className="bg-gold h-full w-1/3" />
            </div>
            <p className="text-[10px] text-text-muted leading-relaxed">
              All requests must be signed using SHA-256 HMAC protocols. Key leakage detection is enabled.
            </p>
          </div>
        </div>

        {/* API key rows */}
        <div className="col-span-12 lg:col-span-8 space-y-4">
          {API_KEYS.map((k, i) => (
            <div key={i} className={`bg-surface-base p-5 border-l-4 ${k.border} flex flex-col sm:flex-row justify-between items-center gap-4 hover:bg-surface-high transition-colors`}>
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="w-10 h-10 bg-surface-highest flex items-center justify-center flex-shrink-0">
                  <Key size={16} className="text-gold-dim" />
                </div>
                <div>
                  <h4 className="text-sm font-bold">{k.label}</h4>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={`text-[10px] px-2 py-0.5 uppercase font-bold tracking-tighter ${k.badgeCls}`}>{k.badge}</span>
                    <span className="text-[10px] text-text-muted font-mono">Created: {k.created}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-6 w-full sm:w-auto justify-end">
                <div className="hidden xl:block text-right">
                  <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest mb-1">Last Used</p>
                  <p className={`font-mono text-xs ${k.lastUsedCls || ''}`}>{k.lastUsed}</p>
                </div>
                <div className="flex items-center gap-2 bg-surface-highest px-3 py-2">
                  <span className="font-mono text-xs opacity-50 tracking-tighter">
                    {visibleKeys[i] ? k.value : k.value.replace(/\*+/, '********************')}
                  </span>
                  <button onClick={() => setVisibleKeys(v => ({ ...v, [i]: !v[i] }))} className="hover:text-gold transition-colors text-text-muted">
                    {visibleKeys[i] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <button className="text-text-muted hover:text-danger transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Permission scopes */}
        <div className="col-span-12 bg-surface-low p-8 border border-surface-highest/10">
          <div className="flex flex-col lg:flex-row gap-12">
            <div className="lg:w-1/3">
              <h3 className="text-xl font-bold mb-4">Permission Scopes</h3>
              <p className="text-sm text-text-muted mb-6 leading-relaxed">
                Define the functional boundaries for the generated API key.
                We recommend applying the principle of least privilege.
              </p>
              <div className="flex items-center gap-4 p-4 bg-gold/5 border border-gold/20">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <p className="text-xs text-gold font-medium">Scopes cannot be modified after key generation.</p>
              </div>
            </div>
            <div className="lg:w-2/3 grid grid-cols-1 md:grid-cols-2 gap-4">
              {SCOPES.map((s, i) => (
                <label key={i} className="flex items-start gap-4 p-4 bg-surface-base cursor-pointer hover:bg-surface-high transition-colors">
                  <input
                    type="checkbox"
                    checked={scopes[i]}
                    onChange={() => setScopes(v => v.map((c, idx) => idx === i ? !c : c))}
                    className="mt-1 border-surface-highest bg-surface-high text-gold focus:ring-gold/20 accent-[#F0B90B]"
                  />
                  <div>
                    <p className="text-sm font-bold">{s.label}</p>
                    <p className={`text-[10px] mt-0.5 ${s.dangerDesc ? 'text-danger' : 'text-text-muted'}`}>{s.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Global API event log */}
        <div className="col-span-12 bg-surface-base overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-highest flex justify-between items-center">
            <h3 className="text-xs font-bold text-text-muted tracking-widest uppercase">Global API Event Log</h3>
            <span className="text-[10px] text-success flex items-center gap-1 font-bold">
              <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
              LIVE
            </span>
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-surface-high text-text-muted">
              <tr>
                <th className="px-6 py-3 font-bold uppercase tracking-tighter">Timestamp</th>
                <th className="px-6 py-3 font-bold uppercase tracking-tighter">Key Label</th>
                <th className="px-6 py-3 font-bold uppercase tracking-tighter">Endpoint</th>
                <th className="px-6 py-3 font-bold uppercase tracking-tighter">Status</th>
                <th className="px-6 py-3 font-bold uppercase tracking-tighter text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-highest/20">
              {API_LOGS.map((log, i) => (
                <tr key={i} className="hover:bg-surface-high transition-colors">
                  <td className="px-6 py-4 font-mono">{log.ts}</td>
                  <td className="px-6 py-4 font-bold">{log.key}</td>
                  <td className="px-6 py-4 text-text-muted">{log.endpoint}</td>
                  <td className="px-6 py-4"><span className={`font-bold ${log.statusCls}`}>{log.status}</span></td>
                  <td className="px-6 py-4 font-mono text-right text-text-muted">{log.latency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  )
}

// ─── Tab: Sécurité ────────────────────────────────────────────────────────────
function SecurityTab() {
  const [showKey, setShowKey] = useState(false)
  const [twoFa, setTwoFa] = useState(true)
  const { data, isLoading } = useAuditLogs(1, 100) // Fetch last 100 logs
  const logs = data?.logs ?? []

  return (
    <div className="space-y-10">

      {/* Health score header */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <h2 className="text-2xl font-extrabold tracking-tight mb-2 uppercase">System Hardening</h2>
          <p className="text-text-muted text-sm max-w-2xl leading-relaxed">
            Configure global security protocols and access control lists. All changes require Level 4 Authorization
            and are immutable once committed to the audit ledger.
          </p>
        </div>
        <div className="col-span-12 lg:col-span-4 flex items-end">
          <div className="bg-surface-base p-4 flex items-center gap-5 w-full border-b-2 border-gold-dim">
            <div>
              <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest mb-1">Health Score</p>
              <p className="font-mono text-2xl font-bold text-success">98.4%</p>
            </div>
            <div className="flex-1 h-1.5 bg-surface-highest overflow-hidden">
              <div className="h-full bg-success" style={{ width: '98%', boxShadow: '0 0 8px rgba(63,227,151,0.5)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bento 3 cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* 2FA */}
        <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-surface-highest">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-success uppercase">Mandatory</span>
              <button
                onClick={() => setTwoFa(v => !v)}
                className={`w-10 h-5 rounded-full relative p-0.5 transition-colors ${twoFa ? 'bg-gold' : 'bg-surface-highest'}`}
              >
                <div className={`w-4 h-4 bg-[#251A00] rounded-full transition-transform ${twoFa ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold mb-1">Staff 2FA</h3>
            <p className="text-xs text-text-muted leading-tight">Force Hardware Security Keys or Authenticator apps for all administrative accounts.</p>
          </div>
        </div>

        {/* IP Whitelisting */}
        <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-surface-highest">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                <rect x="2" y="2" width="20" height="8" rx="1" /><rect x="2" y="14" width="20" height="8" rx="1" />
                <line x1="6" y1="6" x2="6.01" y2="6" /><line x1="6" y1="18" x2="6.01" y2="18" />
              </svg>
            </div>
            <button className="text-xs font-bold text-gold hover:underline uppercase tracking-widest">Manage List</button>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-bold">IP Whitelisting</h3>
              <span className="px-1.5 py-0.5 bg-success/10 text-success text-[9px] font-black uppercase">Active</span>
            </div>
            <p className="text-xs text-text-muted leading-tight">Restrict admin panel access to pre-approved data center and office IP ranges.</p>
          </div>
        </div>

        {/* Auto-Lock */}
        <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors">
          <div className="flex justify-between items-start">
            <div className="p-2 bg-surface-highest">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <span className="font-mono text-gold text-xl font-bold">15m</span>
          </div>
          <div>
            <h3 className="text-lg font-bold mb-1">Auto-Lock</h3>
            <p className="text-xs text-text-muted leading-tight">Automatic session termination after inactivity. Prevents unauthorized physical access.</p>
          </div>
        </div>

      </div>

      {/* Advanced config + audit ledger */}
      <div className="grid grid-cols-12 gap-8">

        {/* Left: form */}
        <div className="col-span-12 lg:col-span-5 space-y-8">
          <div>
            <label className="block text-[10px] font-bold text-text-muted uppercase tracking-[0.2em] mb-4">Master Security Key</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                defaultValue="••••••••••••••••"
                className="w-full bg-surface-highest border-none p-4 font-mono text-sm focus:ring-0 border-b-2 border-gold-dim outline-none"
              />
              <button onClick={() => setShowKey(v => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-gold transition-colors">
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <p className="mt-2 text-[10px] text-text-muted italic">Rotated last: 2023-11-24 14:02:00 UTC</p>
          </div>

          <div className="p-6 bg-danger/5 border-l-4 border-danger">
            <div className="flex items-start gap-4">
              <AlertTriangle size={20} className="text-danger flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold uppercase text-danger">Panic Mode</h4>
                <p className="text-xs text-danger/70 mt-1 leading-normal">
                  Immediately terminates all active admin sessions and revokes all API keys. Use only in event of a verified breach.
                </p>
                <button className="mt-4 px-4 py-2 bg-danger text-[#690005] font-bold text-[10px] uppercase">
                  Initialize Lockdown
                </button>
              </div>
            </div>
          </div>

          <button className="w-full bg-gold-gradient py-4 text-[#251A00] font-black text-xs uppercase tracking-widest hover:brightness-110 active:scale-[0.98] transition-all">
            Commit Security Update
          </button>
        </div>

        {/* Right: audit ledger */}
        <div className="col-span-12 lg:col-span-7">
          <div className="bg-surface-base overflow-hidden flex flex-col">
            <div className="p-6 border-b border-surface-highest flex justify-between items-center">
              <h3 className="text-sm font-black uppercase tracking-widest">Audit Ledger</h3>
              <button className="text-[10px] font-bold text-text-muted hover:text-gold transition-colors flex items-center gap-1 uppercase">
                <Download size={14} /> Full Export
              </button>
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-base text-[9px] font-bold text-text-muted uppercase border-b border-surface-highest sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3">Timestamp</th>
                    <th className="px-6 py-3">Action</th>
                    <th className="px-6 py-3">Principal</th>
                    <th className="px-6 py-3 text-right">Entity</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-surface-highest/30">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center"><Loader2 className="animate-spin inline text-gold" size={16} /></td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-text-muted italic">No logs recorded yet.</td>
                    </tr>
                  ) : logs.map((log: any, i: number) => (
                    <tr key={i} className="hover:bg-surface-high transition-colors">
                      <td className="px-6 py-4 font-mono text-text-muted whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleDateString('fr-FR')} {new Date(log.createdAt).toLocaleTimeString('fr-FR')}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-bold px-2 py-0.5 text-[10px] border border-current ${STATUS_CFG[log.action] ?? STATUS_CFG.DEFAULT}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-gold">{log.user?.username ?? 'SYSTEM'}</td>
                      <td className="px-6 py-4 text-right font-mono text-[10px] text-text-muted">
                        {log.entityType} #{log.entityId?.slice(0, 8)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Compliance footer */}
      <div className="flex justify-between items-center text-[10px] text-text-muted font-medium uppercase tracking-[0.2em] opacity-40 pt-4 border-t border-surface-highest">
        <div className="flex gap-8">
          <span>PCI-DSS Compliant</span>
          <span>SOC2 Type II Certified</span>
          <span>GDPR Data Controller</span>
        </div>
        <div>Node Version: 14.2.1-stable</div>
      </div>

    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('Utilisateurs')

  return (
    <div className="p-8 min-h-screen bg-surface-lowest">

      {/* Tabs */}
      <div className="flex gap-8 mb-10 border-b border-surface-base">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-4 text-sm font-bold uppercase tracking-widest whitespace-nowrap transition-colors ${tab === t
              ? 'text-gold border-b-2 border-gold'
              : 'text-text-muted hover:text-text-primary'
              }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Utilisateurs' && <UsersTab />}
      {tab === 'Général' && <GeneralTab />}
      {tab === 'Comptes & Wallets' && <WalletsTab />}
      {tab === 'API Keys' && <ApiKeysTab />}
      {tab === 'Sécurité' && <SecurityTab />}

    </div>
  )
}
