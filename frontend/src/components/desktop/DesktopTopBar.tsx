'use client'

import { Bell, RefreshCw, Wifi } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

const ROUTE_LABELS: Record<string, string> = {
  '/desktop/dashboard':  'Dashboard',
  '/desktop/orders/nouveau': 'Nouvelle Transaction',
  '/desktop/orders':         'Centre de Traitement',
  '/desktop/clients':    'Répertoire Clients',
  '/desktop/analytics':  'Analytics Hub',
  '/desktop/settings':   'Paramètres',
}

function useCurrentTime() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setTime(fmt())
    const id = setInterval(() => setTime(fmt()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

export function DesktopTopBar() {
  const pathname = usePathname()
  const time     = useCurrentTime()

  const label = Object.entries(ROUTE_LABELS).find(([k]) =>
    pathname === k || pathname.startsWith(k + '/')
  )?.[1] ?? 'Aurum Terminal'

  return (
    <header className="h-14 bg-surface-dim border-b border-surface-base flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Page title */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-bold text-text-primary uppercase tracking-widest">
          {label}
        </h1>
        <div className="flex items-center gap-1.5 text-success">
          <Wifi size={12} strokeWidth={2} />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Live</span>
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
        </div>
      </div>

      {/* Right cluster */}
      <div className="flex items-center gap-4">
        {/* Clock */}
        <span className="font-mono text-xs text-text-muted tabular-nums">{time}</span>

        {/* Refresh */}
        <button className="w-8 h-8 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-base transition-colors">
          <RefreshCw size={14} />
        </button>

        {/* Notifications */}
        <button className="relative w-8 h-8 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-base transition-colors">
          <Bell size={14} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-gold rounded-full" />
        </button>
      </div>
    </header>
  )
}
