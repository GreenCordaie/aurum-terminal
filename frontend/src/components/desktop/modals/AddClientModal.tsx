'use client'

import { useRef, useState } from 'react'
import { X, User, Phone, CreditCard, QrCode, FileText, Loader2, CheckCircle2, Upload, XCircle } from 'lucide-react'
import { useCreateClient, useUploadFile } from '@/lib/hooks'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

interface AddClientModalProps {
    isOpen: boolean
    onClose: () => void
}

interface UploadBoxProps {
    label: string
    hint: string
    icon: React.ReactNode
    value: string | null
    uploading: boolean
    onFileSelect: (file: File) => void
    onClear: () => void
    isImage?: boolean
}

function UploadBox({ label, hint, icon, value, uploading, onFileSelect, onClear, isImage }: UploadBoxProps) {
    const inputRef = useRef<HTMLInputElement>(null)

    const previewUrl = value
        ? (value.startsWith('/uploads/') ? `${API_URL}${value}` : value)
        : null

    return (
        <div className="space-y-2">
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                    const f = e.target.files?.[0]
                    if (f) onFileSelect(f)
                    e.target.value = ''
                }}
            />
            {previewUrl ? (
                <div className="relative border border-surface-highest group">
                    <img
                        src={previewUrl}
                        alt={label}
                        className="w-full h-28 object-contain bg-surface-highest p-2"
                    />
                    <button
                        type="button"
                        onClick={onClear}
                        className="absolute top-1 right-1 w-6 h-6 bg-danger/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <X size={12} className="text-white" />
                    </button>
                    <div className="px-3 py-1.5 bg-surface-highest flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase text-success">{label} — Chargé</span>
                        <button type="button" onClick={() => inputRef.current?.click()} className="text-[9px] text-gold uppercase font-bold hover:underline">
                            Changer
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={uploading}
                    className="w-full border-2 border-dashed border-surface-highest p-6 hover:border-gold/20 transition-colors cursor-pointer group disabled:opacity-50 text-center"
                >
                    {uploading ? (
                        <Loader2 size={24} className="mx-auto text-gold animate-spin mb-2" />
                    ) : (
                        <div className="flex flex-col items-center gap-1">
                            <div className="text-text-muted group-hover:text-gold transition-colors">
                                {icon}
                            </div>
                            <Upload size={12} className="text-text-muted/40 group-hover:text-gold/40 transition-colors" />
                        </div>
                    )}
                    <span className="block text-[10px] font-bold uppercase text-text-muted mt-1">{label}</span>
                    <span className="text-[9px] text-text-muted/60">{uploading ? 'Upload en cours...' : hint}</span>
                </button>
            )}
        </div>
    )
}

export function AddClientModal({ isOpen, onClose }: AddClientModalProps) {
    const [fullName, setFullName] = useState('')
    const [phone, setPhone] = useState('')
    const [iban, setIban] = useState('')
    const [binanceId, setBinanceId] = useState('')
    const [redotPayId, setRedotPayId] = useState('')
    const [notes, setNotes] = useState('')
    const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
    const [idCardUrl, setIdCardUrl] = useState<string | null>(null)
    const [uploadingQr, setUploadingQr] = useState(false)
    const [uploadingId, setUploadingId] = useState(false)
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

    const { mutate: createClient } = useCreateClient()
    const { mutateAsync: uploadFile } = useUploadFile()

    if (!isOpen) return null

    const handleUpload = async (file: File, type: 'qr' | 'id') => {
        if (type === 'qr') setUploadingQr(true)
        else setUploadingId(true)
        try {
            const { url } = await uploadFile(file)
            if (type === 'qr') setQrCodeUrl(url)
            else setIdCardUrl(url)
        } catch {
            // silently fail, user can retry
        } finally {
            if (type === 'qr') setUploadingQr(false)
            else setUploadingId(false)
        }
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setStatus('loading')

        createClient({
            fullName,
            phone,
            iban,
            binanceId,
            redotPayId,
            notes,
            qrCodeUrl: qrCodeUrl ?? undefined,
            idCardUrl: idCardUrl ?? undefined,
        }, {
            onSuccess: () => {
                setStatus('success')
                setTimeout(() => {
                    onClose()
                    resetForm()
                }, 1500)
            },
            onError: () => {
                setStatus('error')
            }
        })
    }

    const resetForm = () => {
        setFullName('')
        setPhone('')
        setIban('')
        setBinanceId('')
        setRedotPayId('')
        setNotes('')
        setQrCodeUrl(null)
        setIdCardUrl(null)
        setStatus('idle')
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

            <div className="relative w-full max-w-2xl bg-surface-base border border-gold/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] flex flex-col max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-surface-highest flex items-center justify-between bg-surface-low/50">
                    <div>
                        <h2 className="text-xl font-black text-gold tracking-tight uppercase">Nouveau Profil Client</h2>
                        <p className="text-xs text-text-muted mt-1 uppercase tracking-widest font-bold">Enregistrement CRM / Aurum Terminal</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-surface-highest text-text-muted transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {status === 'success' ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
                        <div className="w-20 h-20 bg-success/10 border border-success/30 rounded-full flex items-center justify-center text-success animate-bounce">
                            <CheckCircle2 size={40} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-text-primary uppercase tracking-tight">Client Ajouté !</h3>
                            <p className="text-text-muted mt-2">Le profil de {fullName} a été créé avec succès.</p>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
                        {/* Section 1: Identité */}
                        <section className="space-y-4">
                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gold-dim">
                                <span className="w-1 h-1 bg-gold rounded-full" />
                                Informations de Contact
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-text-muted uppercase">Nom Complet</label>
                                    <div className="relative">
                                        <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-dim" />
                                        <input
                                            required
                                            value={fullName}
                                            onChange={e => setFullName(e.target.value)}
                                            placeholder="Ex: Ahmed Benali"
                                            className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 pl-10 text-sm outline-none transition-all"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-text-muted uppercase">Téléphone</label>
                                    <div className="relative">
                                        <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-dim" />
                                        <input
                                            required
                                            value={phone}
                                            onChange={e => setPhone(e.target.value)}
                                            placeholder="Ex: 0550 12 34 56"
                                            className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 pl-10 font-mono text-sm outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Section 2: Coordonnées Bancaires / Crypto */}
                        <section className="space-y-4 pt-4 border-t border-surface-highest/50">
                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gold-dim">
                                <span className="w-1 h-1 bg-gold rounded-full" />
                                Coordonnées de Paiement
                            </div>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-text-muted uppercase">IBAN / Compte Bancaire</label>
                                    <div className="relative">
                                        <CreditCard size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-dim" />
                                        <input
                                            value={iban}
                                            onChange={e => setIban(e.target.value)}
                                            placeholder="IBAN ou RIB Algérie/International"
                                            className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 pl-10 font-mono text-xs outline-none transition-all uppercase"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-text-muted uppercase">ID Binance</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-gold-dim">BN</span>
                                            <input
                                                value={binanceId}
                                                onChange={e => setBinanceId(e.target.value)}
                                                placeholder="Pay ID ou Email"
                                                className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 pl-10 font-mono text-sm outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-text-muted uppercase">RedotPay ID</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-gold-dim">RP</span>
                                            <input
                                                value={redotPayId}
                                                onChange={e => setRedotPayId(e.target.value)}
                                                placeholder="ID de compte"
                                                className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 pl-10 font-mono text-sm outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Section 3: Documents (Optionnel) */}
                        <section className="space-y-4 pt-4 border-t border-surface-highest/50">
                            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gold-dim">
                                <span className="w-1 h-1 bg-gold rounded-full" />
                                Documents & Médias
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <UploadBox
                                    label="QR Code Client"
                                    hint="Cliquer pour uploader (Optionnel)"
                                    icon={<QrCode size={24} />}
                                    value={qrCodeUrl}
                                    uploading={uploadingQr}
                                    onFileSelect={f => handleUpload(f, 'qr')}
                                    onClear={() => setQrCodeUrl(null)}
                                />
                                <UploadBox
                                    label="Pièce d'Identité"
                                    hint="Cliquer pour uploader (Optionnel)"
                                    icon={<FileText size={24} />}
                                    value={idCardUrl}
                                    uploading={uploadingId}
                                    onFileSelect={f => handleUpload(f, 'id')}
                                    onClear={() => setIdCardUrl(null)}
                                />
                            </div>
                        </section>

                        {/* Section 4: Notes */}
                        <section className="space-y-2">
                            <label className="text-[10px] font-bold text-text-muted uppercase">Notes Internes</label>
                            <textarea
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                rows={2}
                                className="w-full bg-surface-highest border border-transparent focus:border-gold/30 p-3 text-sm outline-none transition-all resize-none"
                                placeholder="Instructions spéciales, limites, etc..."
                            />
                        </section>

                        {status === 'error' && (
                            <div className="p-3 bg-danger/10 border border-danger/20 text-danger text-[10px] uppercase font-bold text-center">
                                Une erreur est survenue lors de la création
                            </div>
                        )}

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={status === 'loading' || uploadingQr || uploadingId}
                                className="w-full bg-gold-gradient text-[#251A00] font-black uppercase tracking-widest py-4 shadow-lg hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {status === 'loading' ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Traitement...
                                    </>
                                ) : (
                                    'Enregistrer le Client'
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    )
}
