'use client'

import { Bell, Settings } from 'lucide-react'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'

interface TopBarProps {
  title?: string
  showNotifications?: boolean
}

export function TopBar({ title = 'AURUM', showNotifications = true }: TopBarProps) {
  const user = useAuthStore(s => s.user)

  const initials = user?.username?.slice(0, 2).toUpperCase() ?? 'AU'

  return (
    <header className="fixed top-0 w-full z-50 bg-surface-lowest flex justify-between items-center px-4 h-14">
      {/* Avatar + Logo */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-surface-highest flex items-center justify-center">
          <span className="font-mono text-xs font-bold text-gold">{initials}</span>
        </div>
        <span className="text-xl font-black text-gold tracking-tighter font-headline">
          {title}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        {showNotifications && (
          <button className="text-text-primary hover:opacity-80 transition-opacity active:scale-95 duration-100 p-1">
            <Bell size={22} />
          </button>
        )}
        <Link href="/mobile/settings" className="text-text-muted hover:text-text-primary transition-colors active:scale-95 duration-100 p-1">
          <Settings size={20} />
        </Link>
      </div>
    </header>
  )
}
