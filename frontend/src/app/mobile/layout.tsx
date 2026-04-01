import { TopBar } from '@/components/mobile/TopBar'
import { BottomNav } from '@/components/mobile/BottomNav'
import { PushManager } from '@/components/mobile/PushManager'

export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-surface-lowest text-text-primary font-body">
      <PushManager />
      <TopBar />
      <main className="pt-14 pb-16">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
