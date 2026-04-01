'use client'

import { HelpCircle, Mail, MessageSquare } from 'lucide-react'

export default function SupportPage() {
    return (
        <div className="min-h-full bg-surface-lowest flex flex-col">
            <div className="px-8 py-6 border-b border-surface-base">
                <h1 className="text-2xl font-black tracking-tight uppercase text-text-primary">Support</h1>
                <p className="font-mono text-[10px] text-text-muted uppercase tracking-widest mt-0.5">Assistance & Documentation</p>
            </div>

            <main className="flex-1 p-8">
                <div className="max-w-2xl mx-auto space-y-6">
                    <div className="bg-surface-base border-l-4 border-gold p-8 space-y-6">
                        <div className="flex items-center gap-3 text-gold">
                            <HelpCircle size={20} />
                            <h2 className="text-sm font-black uppercase tracking-widest">Aurum Terminal — Support</h2>
                        </div>
                        <p className="text-text-muted text-sm leading-relaxed">
                            Pour toute assistance technique ou question relative à l'utilisation du terminal, contactez votre administrateur système.
                        </p>

                        <div className="space-y-4 pt-2">
                            <div className="flex items-center gap-4 p-4 bg-surface-highest border border-surface-lowest">
                                <Mail size={16} className="text-gold shrink-0" />
                                <div>
                                    <p className="text-[10px] uppercase text-text-muted font-bold">Email</p>
                                    <p className="text-sm font-mono text-text-primary">admin@aurum.local</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 p-4 bg-surface-highest border border-surface-lowest">
                                <MessageSquare size={16} className="text-gold shrink-0" />
                                <div>
                                    <p className="text-[10px] uppercase text-text-muted font-bold">Version</p>
                                    <p className="text-sm font-mono text-text-primary">Aurum Terminal v1.0.0</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}
