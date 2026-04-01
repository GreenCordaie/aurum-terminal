'use client'

import { useState } from 'react'
import { Search, UserPlus, Download, ChevronLeft, ChevronRight, X, Filter, Calendar, Loader2, QrCode } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
function resolveUrl(url: string) {
  return url.startsWith('http') ? url : `${API_URL}${url}`
}
import { useClients, usePatchClient } from '@/lib/hooks'
import type { ApiClient } from '@/lib/hooks'
import { AddClientModal } from '@/components/desktop/modals/AddClientModal'

function getInitials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2)
}

function tierLabel(orderCount: number) {
  if (orderCount >= 100) return { label: 'Premium Tier', color: 'text-gold' }
  if (orderCount >= 20) return { label: 'Standard Tier', color: 'text-text-muted' }
  return { label: 'New User', color: 'text-text-muted' }
}

export default function ClientsPage() {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [drawer, setDrawer] = useState<ApiClient | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', idNumber: '', iban: '', binanceId: '', redotPayId: '' })

  const { data, isLoading } = useClients(query || undefined, page)
  const { mutate: patchClient, isPending: isPatching } = usePatchClient()

  function openEdit() {
    if (!drawer) return
    setEditForm({
      fullName: drawer.fullName,
      phone: drawer.phone ?? '',
      idNumber: drawer.idNumber ?? '',
      iban: drawer.iban ?? '',
      binanceId: drawer.binanceId ?? '',
      redotPayId: drawer.redotPayId ?? '',
    })
    setEditOpen(true)
  }

  function handleFreeze() {
    if (!drawer) return
    patchClient({ id: drawer.id, isActive: !drawer.isActive }, {
      onSuccess: () => setDrawer(d => d ? { ...d, isActive: !d.isActive } : null),
    })
  }

  function handleSaveEdit() {
    if (!drawer) return
    patchClient({
      id: drawer.id,
      fullName: editForm.fullName || undefined,
      phone: editForm.phone || undefined,
      idNumber: editForm.idNumber || undefined,
      iban: editForm.iban || undefined,
      binanceId: editForm.binanceId || undefined,
      redotPayId: editForm.redotPayId || undefined,
    }, {
      onSuccess: () => setEditOpen(false),
    })
  }
  const clients = data?.clients ?? []
  const total = data?.total ?? 0
  const pages = data?.pages ?? 1

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden bg-surface-lowest">

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="p-8 max-w-[1600px]">

          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl font-black text-text-primary tracking-tight mb-2 uppercase">
                CRM / Client Management
              </h1>
              <p className="text-text-muted text-sm max-w-xl">
                Monitor transaction volumes, manage beneficiary payment details, and track client onboarding status.
              </p>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 bg-surface-highest px-6 py-3 text-gold hover:bg-surface-variant border-b-2 border-gold-dim transition-all active:scale-[0.98]"
            >
              <UserPlus size={16} />
              <span className="font-bold text-sm">Add New Client</span>
            </button>
          </div>

          {/* Filter bar */}
          <div className="bg-surface-low p-4 mb-0 flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[300px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={query}
                onChange={e => { setQuery(e.target.value); setPage(1) }}
                placeholder="Search clients by name, phone, or IBAN..."
                className="w-full bg-surface-highest border-none text-text-primary pl-9 h-11 text-sm outline-none focus:ring-0 focus:border-b-2 focus:border-gold-dim transition-all"
              />
            </div>
            <div className="flex items-center gap-2 bg-surface-highest px-4 h-11 cursor-pointer hover:bg-surface-base transition-colors">
              <Filter size={14} className="text-text-muted" />
              <span className="text-sm font-medium text-text-muted">Filter Status</span>
            </div>
            <div className="flex items-center gap-2 bg-surface-highest px-4 h-11 cursor-pointer hover:bg-surface-base transition-colors">
              <Calendar size={14} className="text-text-muted" />
              <span className="text-sm font-medium text-text-muted">Date Range</span>
            </div>
            <button className="p-2.5 text-text-muted hover:text-text-primary transition-colors">
              <Download size={16} />
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto bg-surface-low">
            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 size={28} className="text-gold animate-spin" />
              </div>
            ) : (
              <table className="w-full text-left border-separate border-spacing-0">
                <thead>
                  <tr className="bg-surface-base border-b border-surface-highest">
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted">Client Name</th>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted">Phone / Identity</th>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted">Orders</th>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted text-right">Total Volume (DZD)</th>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted">Created At</th>
                    <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-text-muted text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-highest/30">
                  {clients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-text-muted text-sm">
                        Aucun client trouvé
                      </td>
                    </tr>
                  ) : clients.map(c => {
                    const initials = getInitials(c.fullName)
                    const tier = tierLabel(c._count?.orders ?? 0)
                    const created = new Date(c.createdAt)
                    return (
                      <tr key={c.id} className="hover:bg-surface-base/50 transition-colors group">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-surface-highest flex items-center justify-center border border-gold/20 text-gold font-bold text-sm">
                              {initials}
                            </div>
                            <div>
                              <div className="font-bold text-text-primary group-hover:text-gold transition-colors">{c.fullName}</div>
                              <div className={`text-xs ${tier.color}`}>{tier.label}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="font-mono text-sm">{c.phone ?? '—'}</div>
                          <div className={`text-[10px] font-bold uppercase ${c.isActive ? 'text-success' : 'text-danger'}`}>
                            {c.isActive ? 'Active' : 'Inactive'}
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className="font-mono text-sm bg-surface-highest px-2 py-1">{c._count?.orders ?? 0}</span>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="font-mono text-sm font-bold">—</div>
                          <div className="text-[10px] text-text-muted">Avg: — / txn</div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="text-sm text-text-muted">{created.toLocaleDateString('fr-FR')}</div>
                          <div className="text-xs text-text-muted opacity-60">
                            {created.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <button
                            onClick={() => setDrawer(c)}
                            className="p-2 text-text-muted hover:text-gold transition-colors border border-transparent hover:border-gold/20"
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          <div className="mt-6 flex items-center justify-between">
            <div className="text-xs text-text-muted">
              Showing <span className="text-text-primary font-bold">{clients.length}</span> of{' '}
              <span className="text-text-primary font-bold">{total}</span> clients
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                className="p-2 bg-surface-highest text-text-muted disabled:opacity-30">
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(3, pages) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-8 h-8 flex items-center justify-center text-xs font-bold transition-colors ${page === p ? 'bg-gold text-[#251A00]' : 'hover:bg-surface-base'
                    }`}>{p}</button>
              ))}
              <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages}
                className="p-2 bg-surface-highest text-text-muted disabled:opacity-30 hover:text-text-primary">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Client detail drawer ──────────────────────────────────────────── */}
      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
          <div className="absolute inset-0 bg-black/60 pointer-events-auto" onClick={() => setDrawer(null)} />
          <div className="w-full max-w-md h-full bg-surface-base/95 backdrop-blur-xl pointer-events-auto flex flex-col shadow-[0px_0px_100px_rgba(0,0,0,0.8)]">
            <div className="p-6 border-b border-surface-highest flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black tracking-tight text-gold">CLIENT PROFILE</h3>
                <p className="text-xs text-text-muted">ID: {drawer.id.slice(0, 12).toUpperCase()}</p>
              </div>
              <button onClick={() => setDrawer(null)} className="p-2 text-text-muted hover:text-text-primary bg-surface-base">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-gold/10 border border-gold/30 flex items-center justify-center text-gold text-3xl font-black mb-4">
                  {getInitials(drawer.fullName)}
                </div>
                <h4 className="text-lg font-bold">{drawer.fullName}</h4>
                <p className="text-sm text-text-muted font-mono">{drawer.phone ?? '—'}</p>
              </div>
              <div>
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-4 flex items-center gap-2">
                  <span className="w-1 h-1 bg-gold rounded-full" /> Beneficiary Details
                </h5>
                <div className="bg-surface-high p-4 space-y-4">
                  <div>
                    <label className="text-[10px] text-text-muted uppercase block mb-1">Owner Name</label>
                    <p className="text-sm font-medium">{drawer.fullName}</p>
                  </div>
                  <div>
                    <label className="text-[10px] text-text-muted uppercase block mb-1">Identity Number</label>
                    <p className="text-sm font-mono">{drawer.idNumber ?? '—'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] text-text-muted uppercase block mb-1">Orders</label>
                      <p className="text-sm font-mono">{drawer._count?.orders ?? 0}</p>
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted uppercase block mb-1">Status</label>
                      <p className={`text-sm font-bold ${drawer.isActive ? 'text-success' : 'text-danger'}`}>
                        {drawer.isActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Info */}
              <div>
                <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-4 flex items-center gap-2">
                  <span className="w-1 h-1 bg-gold rounded-full" /> Coordonnées de Paiement
                </h5>
                <div className="bg-surface-high p-4 space-y-4">
                  {drawer.iban && (
                    <div>
                      <label className="text-[10px] text-text-muted uppercase block mb-1">IBAN</label>
                      <p className="text-xs font-mono break-all">{drawer.iban}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    {drawer.binanceId && (
                      <div>
                        <label className="text-[10px] text-text-muted uppercase block mb-1">Binance ID</label>
                        <p className="text-sm font-mono">{drawer.binanceId}</p>
                      </div>
                    )}
                    {drawer.redotPayId && (
                      <div>
                        <label className="text-[10px] text-text-muted uppercase block mb-1">RedotPay ID</label>
                        <p className="text-sm font-mono">{drawer.redotPayId}</p>
                      </div>
                    )}
                  </div>
                  {!drawer.iban && !drawer.binanceId && !drawer.redotPayId && (
                    <p className="text-xs text-text-muted italic">Aucune donnée de paiement enregistrée</p>
                  )}
                </div>
              </div>

              {/* QR Code */}
              {drawer.qrCodeUrl && (
                <div>
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-4 flex items-center gap-2">
                    <span className="w-1 h-1 bg-gold rounded-full" /> QR Code de réception
                  </h5>
                  <div className="bg-surface-high p-4 flex flex-col items-center gap-3">
                    <div className="bg-white p-3 rounded">
                      <img
                        src={resolveUrl(drawer.qrCodeUrl)}
                        alt="QR Code client"
                        className="w-48 h-48 object-contain"
                      />
                    </div>
                    <p className="text-[10px] text-text-muted text-center uppercase tracking-wider">
                      Scannez pour envoyer des fonds
                    </p>
                  </div>
                </div>
              )}
            </div>
            {editOpen && (
              <div className="px-6 pb-4 space-y-3 border-t border-surface-highest pt-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Modifier le client</p>
                {[
                  { key: 'fullName', label: 'Nom complet' },
                  { key: 'phone', label: 'Téléphone' },
                  { key: 'idNumber', label: 'N° pièce d\'identité' },
                  { key: 'iban', label: 'IBAN' },
                  { key: 'binanceId', label: 'Binance ID' },
                  { key: 'redotPayId', label: 'RedotPay ID' },
                ].map(({ key, label }) => (
                  <input
                    key={key}
                    type="text"
                    placeholder={label}
                    value={editForm[key as keyof typeof editForm]}
                    onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full bg-surface-highest px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-gold/30 text-text-primary font-mono"
                  />
                ))}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setEditOpen(false)}
                    className="flex-1 py-2.5 text-xs font-bold uppercase text-text-muted hover:text-text-primary"
                  >Annuler</button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={isPatching}
                    className="flex-1 py-2.5 bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-widest disabled:opacity-50"
                  >{isPatching ? '...' : 'Enregistrer'}</button>
                </div>
              </div>
            )}
            <div className="p-6 border-t border-surface-highest grid grid-cols-2 gap-4">
              <button
                onClick={handleFreeze}
                disabled={isPatching}
                className="px-4 py-3 bg-surface-highest font-bold text-xs uppercase tracking-widest text-text-primary hover:bg-surface-variant transition-colors disabled:opacity-50"
              >
                {drawer.isActive ? 'Freeze Account' : 'Unfreeze Account'}
              </button>
              <button
                onClick={editOpen ? () => setEditOpen(false) : openEdit}
                className="px-4 py-3 bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-widest shadow-lg"
              >
                {editOpen ? 'Fermer' : 'Update Details'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AddClientModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  )
}
