'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Fingerprint, Lock, Eye, EyeOff, ArrowRight, Terminal, QrCode, Scan, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

export default function LoginPage() {
  const router   = useRouter()
  const setAuth  = useAuthStore(s => s.setAuth)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post<{
        accessToken: string
        user: { id: string; username: string; role: 'ADMIN' | 'AGENT' | 'TRAITEUR' }
      }>('/api/auth/login', { username, password })
      setAuth(res.user, res.accessToken)
      const isMobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent)
      router.replace(isMobile ? '/mobile/dashboard' : '/desktop/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-lowest text-text-primary font-body">

      {/* ── Background décor ─────────────────────────────────────────────── */}
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        {/* Grid subtil */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(#323538 1px, transparent 1px), linear-gradient(90deg, #323538 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-gold opacity-[0.025] blur-[150px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-success opacity-[0.015] blur-[180px] rounded-full" />
        <div className="fixed -top-24 -right-24 w-64 h-64 bg-gold/5 blur-[120px]" />
        <div className="fixed -bottom-24 -left-24 w-64 h-64 bg-success/5 blur-[120px]" />
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          DESKTOP  (≥ md)
      ══════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:flex min-h-screen flex-col items-center justify-center px-6 py-12">

        {/* Brand */}
        <div className="mb-12 text-center">
          <h1 className="text-2xl font-black tracking-tighter text-gold uppercase font-headline">AURUM</h1>
          <div className="h-px w-12 bg-gold mx-auto mt-2" />
        </div>

        {/* Glass card */}
        <div className="w-full max-w-md">
          <div
            className="p-10 rounded-lg shadow-[0px_24px_48px_rgba(0,0,0,0.5)]"
            style={{ background: 'rgba(29,32,35,0.85)', backdropFilter: 'blur(20px)' }}
          >
            {/* Header */}
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold tracking-tight mb-2">Welcome Back, Trader</h2>
              <p className="text-text-muted text-sm font-medium uppercase tracking-widest opacity-70">
                Authenticate to access the terminal
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Username */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-text-muted block ml-1">
                  Terminal ID
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gold-dim">
                    <Fingerprint size={18} />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="ENTER USERNAME"
                    spellCheck={false}
                    autoComplete="username"
                    required
                    className="w-full bg-surface-highest border-none focus:ring-0 text-text-primary pl-11 py-4 rounded-sm font-mono text-sm placeholder:text-text-muted/40 border-b-2 border-transparent focus:border-gold-dim transition-all outline-none"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-text-muted block ml-1">
                  Access Key
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gold-dim">
                    <Lock size={18} />
                  </div>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full bg-surface-highest border-none focus:ring-0 text-text-primary pl-11 pr-12 py-4 rounded-sm font-mono text-sm placeholder:text-text-muted/40 border-b-2 border-transparent focus:border-gold-dim transition-all outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(v => !v)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-text-muted hover:text-text-primary transition-colors"
                  >
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Options */}
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider pt-2">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded-sm bg-surface-highest border-none accent-gold focus:ring-0 cursor-pointer"
                  />
                  <span className="text-text-muted group-hover:text-text-primary transition-colors">Remember this device</span>
                </label>
                <a href="#" className="text-gold-dim hover:text-gold transition-colors">Forgot password?</a>
              </div>

              {/* Error */}
              {error && (
                <p className="text-danger text-xs text-center py-2 bg-danger/10 rounded-sm border border-danger/20">
                  {error}
                </p>
              )}

              {/* CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gold-gradient text-[#251A00] font-black text-sm py-4 rounded-sm tracking-[0.2em] shadow-lg hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4 uppercase disabled:opacity-60"
              >
                {loading ? 'CONNEXION...' : 'SIGN IN'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>

            {/* System status */}
            <div className="mt-10 pt-8 border-t border-surface-highest/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-success" />
                <span className="font-mono text-[10px] uppercase text-text-muted tracking-widest">System Status: Nominal</span>
              </div>
              <span className="font-mono text-[10px] uppercase text-text-muted tracking-widest">Latency: 14ms</span>
            </div>
          </div>
        </div>

        {/* Security badges */}
        <div className="mt-12 flex flex-wrap justify-center gap-8 opacity-30 hover:opacity-80 transition-opacity">
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-success" />
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-text-muted">256-bit Encryption</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-success" />
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-text-muted">Secure Session</span>
          </div>
        </div>

        {/* Footer */}
        <footer className="fixed bottom-0 w-full flex justify-between items-center px-8 py-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-surface-highest">
            © 2024 AURUM TERMINAL. PRECISION TERMINAL V1.0
          </span>
          <div className="hidden md:flex gap-8">
            {['Privacy', 'Terms', 'Security'].map(l => (
              <a key={l} href="#" className="font-mono text-[10px] uppercase tracking-widest text-surface-highest hover:text-text-muted transition-all">
                {l}
              </a>
            ))}
          </div>
        </footer>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          MOBILE  (< md)
      ══════════════════════════════════════════════════════════════════ */}
      <div className="flex md:hidden flex-col min-h-screen">
        <main className="flex-grow flex flex-col px-8 pt-16 pb-12 max-w-md mx-auto w-full">

          {/* Logo */}
          <div className="mb-16">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gold flex items-center justify-center rounded-lg shadow-[0_0_20px_rgba(240,185,11,0.2)]">
                <Terminal size={24} className="text-[#251A00]" strokeWidth={2.5} />
              </div>
              <h1 className="font-headline font-black text-3xl tracking-tighter text-gold">AURUM</h1>
            </div>
            <h2 className="text-text-primary font-headline font-bold text-2xl mb-2">Welcome Back</h2>
            <p className="text-text-muted text-sm tracking-wide">
              Enter your terminal credentials to access the trading floor.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8">

            {/* Terminal ID */}
            <div className="space-y-2 group">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted ml-1 block">
                Terminal ID
              </label>
              <div className="relative flex items-center bg-surface-highest rounded-sm border-b-2 border-transparent focus-within:border-gold-dim transition-all">
                <Fingerprint size={20} className="absolute left-4 text-text-muted group-focus-within:text-gold-dim transition-colors" />
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="T-0000-X"
                  autoComplete="username"
                  required
                  className="w-full bg-transparent border-none py-4 pl-12 pr-4 font-mono text-text-primary placeholder:text-text-muted/50 focus:ring-0 outline-none"
                />
              </div>
            </div>

            {/* Access Key */}
            <div className="space-y-2 group">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted ml-1 block">
                Access Key
              </label>
              <div className="relative flex items-center bg-surface-highest rounded-sm border-b-2 border-transparent focus-within:border-gold-dim transition-all">
                <Lock size={20} className="absolute left-4 text-text-muted group-focus-within:text-gold-dim transition-colors" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent border-none py-4 pl-12 pr-12 font-mono text-text-primary placeholder:text-text-muted/50 focus:ring-0 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(v => !v)}
                  className="absolute right-4 text-text-muted hover:text-text-primary transition-colors"
                >
                  {showPwd ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Remember + Forgot */}
            <div className="flex items-center justify-between py-2">
              <label className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  className="h-5 w-5 rounded-sm bg-surface-high border-none checked:bg-gold focus:ring-0 focus:ring-offset-0 transition-all accent-gold cursor-pointer"
                />
                <span className="ml-3 text-xs font-medium text-text-muted group-hover:text-text-primary transition-colors">
                  Remember this device
                </span>
              </label>
              <a href="#" className="text-xs font-bold text-gold-dim hover:text-gold transition-colors tracking-tight">
                Forgot Key?
              </a>
            </div>

            {/* Error */}
            {error && (
              <p className="text-danger text-xs text-center py-2 bg-danger/10 rounded-sm border border-danger/20">
                {error}
              </p>
            )}

            {/* Action */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gold-gradient py-4 rounded-sm flex items-center justify-center gap-2 group active:scale-[0.98] transition-all disabled:opacity-60"
              >
                <span className="text-[#251A00] font-headline font-extrabold uppercase tracking-widest text-sm">
                  {loading ? 'Connexion...' : 'Sign In'}
                </span>
                {!loading && (
                  <ArrowRight size={18} className="text-[#251A00] group-hover:translate-x-1 transition-transform" />
                )}
              </button>

              {/* Divider */}
              <div className="mt-8 flex items-center gap-4">
                <div className="h-px flex-grow bg-surface-highest" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Secure Environment</span>
                <div className="h-px flex-grow bg-surface-highest" />
              </div>

              {/* Secondary actions */}
              <div className="mt-8 grid grid-cols-2 gap-4">
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 py-3 bg-surface-base border border-surface-highest/20 rounded-sm hover:bg-surface-high transition-colors"
                >
                  <Scan size={18} className="text-text-muted" />
                  <span className="text-xs font-bold text-text-primary">Biometric</span>
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 py-3 bg-surface-base border border-surface-highest/20 rounded-sm hover:bg-surface-high transition-colors"
                >
                  <QrCode size={18} className="text-text-muted" />
                  <span className="text-xs font-bold text-text-primary">QR Code</span>
                </button>
              </div>
            </div>
          </form>
        </main>

        {/* Footer stats */}
        <footer className="p-8 bg-surface-low border-t border-surface-base">
          <div className="flex justify-between items-center opacity-60">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold uppercase tracking-widest text-text-muted">Network Latency</span>
              <span className="text-xs font-mono text-success">12ms — Stable</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[9px] font-bold uppercase tracking-widest text-text-muted">Terminal Version</span>
              <span className="text-xs font-mono text-text-primary">v2.4.9-Noir</span>
            </div>
          </div>
        </footer>
      </div>

    </div>
  )
}
