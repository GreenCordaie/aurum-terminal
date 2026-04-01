'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Receipt, Users, BarChart2,
  Settings, LogOut, Plus, HelpCircle,
  Terminal, Clock
} from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { api } from '@/lib/api'

const NAV_ITEMS = [
  { href: '/desktop/dashboard',  label: 'Dashboard',   Icon: LayoutDashboard },
  { href: '/desktop/orders',     label: 'Commandes',   Icon: Receipt         },
  { href: '/desktop/historique', label: 'Historique',  Icon: Clock           },
  { href: '/desktop/clients',    label: 'Clients',     Icon: Users           },
  { href: '/desktop/analytics',  label: 'Analytics',   Icon: BarChart2       },
  { href: '/desktop/settings',   label: 'Paramètres',  Icon: Settings        },
]

export function Sidebar() {
  const pathname  = usePathname()
  const router    = useRouter()
  const { user, clearAuth } = useAuthStore()

  async function handleLogout() {
    await api.post('/api/auth/logout', {}).catch(() => {})
    clearAuth()
    router.replace('/login')
  }

  return (
    <aside className="hidden md:flex flex-col h-screen w-64 bg-surface-dim fixed left-0 top-0 z-40 shadow-[24px_0_48px_rgba(0,0,0,0.5)]">

      {/* Logo + User info */}
      <div className="px-6 pt-6 pb-4 border-b border-surface-base">
        <div className="text-xl font-black text-gold tracking-tighter uppercase mb-4">
          AURUM TERMINAL
        </div>
        <div className="flex items-center gap-3 bg-surface-low p-3 rounded-xl">
          <div className="w-9 h-9 rounded-full bg-surface-highest flex items-center justify-center border border-gold/20">
            <Terminal size={16} className="text-gold-dim" />
          </div>
          <div>
            <div className="text-xs font-bold text-text-primary uppercase tracking-widest">
              {user?.username ?? 'Admin'}
            </div>
            <div className="text-[10px] text-text-muted font-mono">
              {user?.role ?? 'ADMIN'} · Session active
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-3 text-xs font-medium uppercase tracking-widest transition-all duration-150 ${
                isActive
                  ? 'text-gold bg-gradient-to-r from-gold/10 to-transparent border-l-2 border-gold pl-[14px]'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-base'
              }`}
            >
              <Icon size={16} strokeWidth={isActive ? 2.5 : 1.8} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 pb-6 space-y-1 border-t border-surface-base pt-4">
        {/* Bouton Nouvelle transaction */}
        <Link
          href="/desktop/orders/nouveau"
          className="w-full flex items-center justify-center gap-2 bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-wider py-3 rounded mb-3 hover:brightness-110 active:scale-[0.98] transition-all"
        >
          <Plus size={14} strokeWidth={2.5} />
          Nouvelle Transaction
        </Link>

        <Link
          href="/desktop/support"
          className="flex items-center gap-3 px-4 py-2.5 text-xs text-text-secondary hover:text-text-primary hover:bg-surface-base transition-all uppercase tracking-widest font-medium"
        >
          <HelpCircle size={14} />
          Support
        </Link>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-danger/70 hover:text-danger hover:bg-danger/5 transition-all uppercase tracking-widest font-medium"
        >
          <LogOut size={14} />
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
