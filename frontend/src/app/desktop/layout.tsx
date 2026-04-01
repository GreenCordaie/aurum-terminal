import { Sidebar } from '@/components/desktop/Sidebar'
import { DesktopTopBar } from '@/components/desktop/DesktopTopBar'
import { SSEProvider } from '@/components/desktop/SSEProvider'
import { PushManager } from '@/components/mobile/PushManager'

export default function DesktopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-surface-lowest overflow-hidden">
      <SSEProvider />
      <PushManager />
      <Sidebar />

      {/* Main area — offset by sidebar width */}
      <div className="flex flex-col flex-1 ml-64 min-w-0">
        <DesktopTopBar />

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
