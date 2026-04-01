'use client'

import { useState } from 'react'
import { Download, Eye, EyeOff, AlertTriangle, Loader2 } from 'lucide-react'
import { useAuditLogs } from '@/lib/hooks'

const STATUS_CFG: Record<string, { cls: string }> = {
  USER_CREATED:          { cls: 'text-success bg-success/10'     },
  USER_UPDATED:          { cls: 'text-gold bg-gold/10'           },
  ORDER_STATUS_CHANGED:  { cls: 'text-gold bg-gold/10'           },
  TRANSACTION_COMPLETED: { cls: 'text-success bg-success/10'     },
  LOGIN_SUCCESS:         { cls: 'text-text-muted bg-surface-highest' },
  SUCCESS:               { cls: 'text-success bg-success/10'     },
  DENIED:                { cls: 'text-danger bg-danger/10'       },
  REJECTED:              { cls: 'text-danger bg-danger/10'       },
  EVENT:                 { cls: 'text-text-muted bg-surface-highest' },
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SecurityPage() {
  const [showKey,  setShowKey]  = useState(false)
  const [twoFa,   setTwoFa]    = useState(true)
  const { data: auditData, isLoading: auditLoading } = useAuditLogs(1, 20)

  return (
    <div className="p-8 min-h-screen bg-surface-lowest">
      <div className="max-w-7xl mx-auto">

        {/* ── Security Status Header ───────────────────────────────────── */}
        <div className="grid grid-cols-12 gap-6 mb-12">
          <div className="col-span-12 lg:col-span-8">
            <h2 className="text-3xl font-extrabold tracking-tight mb-2 uppercase">System Hardening</h2>
            <p className="text-text-muted text-sm max-w-2xl leading-relaxed">
              Configure global security protocols and access control lists. All changes in this section
              require Level 4 Authorization and are immutable once committed to the audit ledger.
            </p>
          </div>
          <div className="col-span-12 lg:col-span-4 flex items-end justify-end">
            <div className="bg-surface-base p-4 flex items-center gap-6 w-full border-b-2 border-gold-dim">
              <div>
                <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest mb-1">Health Score</p>
                <p className="font-mono text-2xl font-bold text-success">98.4%</p>
              </div>
              <div className="flex-1 h-1.5 bg-surface-highest overflow-hidden">
                <div
                  className="h-full bg-success"
                  style={{ width: '98%', boxShadow: '0 0 8px rgba(63,227,151,0.5)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Settings Bento Grid ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">

          {/* 2FA Toggle */}
          <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors group">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-surface-highest">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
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
              <p className="text-xs text-text-muted leading-tight">
                Force Hardware Security Keys or Authenticator apps for all administrative accounts.
              </p>
            </div>
          </div>

          {/* IP Whitelisting */}
          <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-surface-highest">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                  <rect x="2" y="2" width="20" height="8" rx="1"/><rect x="2" y="14" width="20" height="8" rx="1"/>
                  <line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>
                </svg>
              </div>
              <button className="text-xs font-bold text-gold hover:underline uppercase tracking-widest">
                Manage List
              </button>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold">IP Whitelisting</h3>
                <span className="px-1.5 py-0.5 bg-success/10 text-success text-[9px] font-black uppercase">Active</span>
              </div>
              <p className="text-xs text-text-muted leading-tight">
                Restrict admin panel access to pre-approved data center and office IP ranges.
              </p>
            </div>
          </div>

          {/* Auto-Lock */}
          <div className="bg-surface-base p-6 flex flex-col justify-between h-52 hover:bg-surface-high transition-colors">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-surface-highest">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd87f" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
              </div>
              <span className="font-mono text-gold text-xl font-bold">15m</span>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-1">Auto-Lock</h3>
              <p className="text-xs text-text-muted leading-tight">
                Automatic session termination after inactivity. Prevents unauthorized physical access.
              </p>
            </div>
          </div>

        </div>

        {/* ── Advanced Config + Audit Log ─────────────────────────────── */}
        <div className="grid grid-cols-12 gap-8 mb-12">

          {/* Left: form area */}
          <div className="col-span-12 lg:col-span-5 space-y-8">

            {/* Master key */}
            <div>
              <label className="block text-[10px] font-bold text-text-muted uppercase tracking-[0.2em] mb-4">
                Master Security Key
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  defaultValue="••••••••••••••••"
                  className="w-full bg-surface-highest border-none p-4 font-mono text-sm focus:ring-0 border-b-2 border-gold-dim outline-none"
                />
                <button
                  onClick={() => setShowKey(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-gold transition-colors"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="mt-2 text-[10px] text-text-muted italic">
                Rotated last: 2023-11-24 14:02:00 UTC
              </p>
            </div>

            {/* Panic mode */}
            <div className="p-6 bg-danger/5 border-l-4 border-danger">
              <div className="flex items-start gap-4">
                <AlertTriangle size={20} className="text-danger flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold uppercase text-danger">Panic Mode</h4>
                  <p className="text-xs text-danger/70 mt-1 leading-normal">
                    Immediately terminates all active admin sessions and revokes all API keys.
                    Use only in event of a verified breach.
                  </p>
                  <button className="mt-4 px-4 py-2 bg-danger text-[#690005] font-bold text-[10px] uppercase">
                    Initialize Lockdown
                  </button>
                </div>
              </div>
            </div>

            {/* Commit button */}
            <button className="w-full bg-gold-gradient py-4 text-[#251A00] font-black text-xs uppercase tracking-widest shadow-lg active:scale-[0.98] transition-all hover:brightness-110">
              Commit Security Update
            </button>

          </div>

          {/* Right: audit ledger */}
          <div className="col-span-12 lg:col-span-7">
            <div className="bg-surface-base h-full overflow-hidden flex flex-col">
              <div className="p-6 border-b border-surface-highest flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest">Audit Ledger</h3>
                <button className="text-[10px] font-bold text-text-muted hover:text-gold transition-colors flex items-center gap-1 uppercase">
                  <Download size={14} />
                  Full Export
                </button>
              </div>
              <div className="flex-1 overflow-y-auto" style={{ maxHeight: 450 }}>
                {auditLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader2 size={24} className="text-gold animate-spin" />
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="sticky top-0 bg-surface-base text-[9px] font-bold text-text-muted uppercase border-b border-surface-highest">
                      <tr>
                        <th className="px-6 py-3">Timestamp</th>
                        <th className="px-6 py-3">Action</th>
                        <th className="px-6 py-3">Principal</th>
                        <th className="px-6 py-3 text-right">Entity</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-surface-highest/30">
                      {(auditData?.logs ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-text-muted text-sm italic">
                            Aucun log d'audit disponible
                          </td>
                        </tr>
                      ) : (auditData?.logs ?? []).map((log, i) => {
                        const cfg = STATUS_CFG[log.action] ?? STATUS_CFG['EVENT']
                        return (
                          <tr key={log.id ?? i} className="hover:bg-surface-low transition-colors">
                            <td className="px-6 py-4 font-mono text-text-muted">
                              {new Date(log.createdAt).toLocaleTimeString('fr-FR')}
                            </td>
                            <td className="px-6 py-4 font-bold">{log.action}</td>
                            <td className="px-6 py-4 font-mono">{log.user?.username ?? log.userId?.slice(0, 8) ?? '—'}</td>
                            <td className="px-6 py-4 text-right">
                              <span className={`font-bold px-2 py-0.5 text-[10px] ${cfg.cls}`}>
                                {log.entityType ?? 'LOG'}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* ── Footer compliance ────────────────────────────────────────── */}
        <footer className="mt-12 flex justify-between items-center text-[10px] text-text-muted font-medium uppercase tracking-[0.2em] opacity-40">
          <div className="flex gap-8">
            <span>PCI-DSS Compliant</span>
            <span>SOC2 Type II Certified</span>
            <span>GDPR Data Controller</span>
          </div>
          <div>Node Version: 14.2.1-stable</div>
        </footer>

      </div>
    </div>
  )
}
