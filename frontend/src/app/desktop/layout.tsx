import { Sidebar }         from '@/components/desktop/Sidebar'
import { DesktopTopBar }   from '@/components/desktop/DesktopTopBar'

export default function DesktopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-surface-lowest overflow-hidden">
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
