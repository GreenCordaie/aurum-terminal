'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Users, ArrowLeftRight, Clock, BarChart2 } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/mobile/dashboard',  label: 'Accueil',    Icon: Home           },
  { href: '/mobile/clients',    label: 'Clients',    Icon: Users          },
  { href: '/mobile/operation',  label: 'Opération',  Icon: ArrowLeftRight },
  { href: '/mobile/analytics',  label: 'Analytics',  Icon: BarChart2      },
  { href: '/mobile/historique', label: 'Historique', Icon: Clock          },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 w-full z-50 bg-surface-lowest border-t border-surface-base shadow-[0_-4px_12px_rgba(0,0,0,0.5)]">
      <div className="flex justify-around items-center h-16 w-full pb-safe">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-1 px-3 transition-all duration-75 active:translate-y-0.5 ${
                isActive ? 'text-gold scale-105' : 'text-text-muted hover:text-text-primary'
              }`}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 1.8}
                className={isActive ? 'fill-gold/10' : ''}
              />
              <span className="font-label text-[10px] font-medium uppercase tracking-widest">
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
