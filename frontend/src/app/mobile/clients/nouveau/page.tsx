'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Check, User, Phone, CreditCard, Star, Loader2 } from 'lucide-react'
import { useCreateClient } from '@/lib/hooks'

interface FormData {
  fullName:      string
  phone:         string
  idNumber:      string
  iban:          string
  hasCustomRate: boolean
  customRate:    string
  notes:         string
}

const INITIAL: FormData = {
  fullName: '', phone: '', idNumber: '', iban: '',
  hasCustomRate: false, customRate: '', notes: '',
}

export default function NouveauClientPage() {
  const router    = useRouter()
  const [form, setForm] = useState<FormData>(INITIAL)
  const [step, setStep] = useState<1 | 2>(1)
  const [error, setError] = useState('')

  const { mutateAsync: createClient, isPending } = useCreateClient()

  function set(key: keyof FormData, value: string | boolean) {
    setForm(f => ({ ...f, [key]: value }))
  }

  const canNext1 = form.fullName.trim() && form.phone.trim()
  const canSave  = !!canNext1

  async function handleSave() {
    setError('')
    try {
      await createClient({
        fullName: form.fullName.trim(),
        phone:    form.phone.trim() || undefined,
        idNumber: form.idNumber.trim() || undefined,
        notes:    form.notes.trim() || undefined,
      })
      router.push('/mobile/clients')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l\'enregistrement')
    }
  }

  function Field({ label, field, placeholder, mono = false, type = 'text', icon: Icon }: {
    label: string; field: keyof FormData; placeholder: string
    mono?: boolean; type?: string; icon?: React.ElementType
  }) {
    return (
      <div>
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1.5 font-medium">{label}</p>
        <div className="relative">
          {Icon && <div className="absolute left-3 top-1/2 -translate-y-1/2"><Icon size={14} className="text-text-muted" /></div>}
          <input
            type={type}
            value={form[field] as string}
            onChange={e => set(field, e.target.value)}
            placeholder={placeholder}
            className={`w-full bg-surface-highest ${Icon ? 'pl-9' : 'pl-4'} pr-4 py-3 rounded-xl text-sm text-text-primary placeholder:text-text-muted outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all ${mono ? 'font-mono' : ''}`}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-3.5rem)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 sticky top-14 bg-surface-lowest z-10 border-b border-surface-base">
        <button onClick={() => step === 2 ? setStep(1) : router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-highest transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-bold text-base uppercase tracking-widest">Nouveau Client</h1>
          <p className="text-[10px] text-text-muted">Étape {step} / 2</p>
        </div>
        <div className="ml-auto flex gap-1.5">
          <div className={`w-8 h-1.5 rounded-full ${step >= 1 ? 'bg-gold' : 'bg-surface-highest'}`} />
          <div className={`w-8 h-1.5 rounded-full ${step >= 2 ? 'bg-gold' : 'bg-surface-highest'}`} />
        </div>
      </div>

      <div className="flex-1 px-5 py-5 overflow-y-auto space-y-4">

        {step === 1 && (
          <>
            <p className="text-xs text-text-muted mb-2">Informations d'identité du client</p>
            <Field label="Nom complet *"   field="fullName" placeholder="Prénom Nom"             icon={User}       />
            <Field label="Téléphone *"     field="phone"    placeholder="+213 555 00 00 00"       icon={Phone} mono type="tel" />
            <Field label="Pièce d'identité" field="idNumber" placeholder="CNI-XXXXXX ou PASSP-XXXXX" icon={CreditCard} />
            <Field label="IBAN / CCP"      field="iban"     placeholder="DZ89 0001 0123 4567 8901 2345" mono />
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-xs text-text-muted mb-2">Tarification et options</p>

            <div className="bg-surface-low rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-highest flex items-center justify-center">
                    <Star size={14} className="text-gold-dim" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-text-primary">Taux personnalisé</p>
                    <p className="text-xs text-text-muted">Remise client spécifique</p>
                  </div>
                </div>
                <button
                  onClick={() => set('hasCustomRate', !form.hasCustomRate)}
                  className={`w-11 h-6 rounded-full transition-all relative ${form.hasCustomRate ? 'bg-gold' : 'bg-surface-highest'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${form.hasCustomRate ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
              {form.hasCustomRate && (
                <div className="mt-4 pt-4 border-t border-surface-base">
                  <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1.5">Taux de vente (DZD)</p>
                  <div className="flex items-center gap-2 bg-surface-highest rounded-xl px-4 py-3">
                    <input
                      type="number"
                      value={form.customRate}
                      onChange={e => set('customRate', e.target.value)}
                      placeholder="243.00"
                      className="flex-1 bg-transparent font-mono text-lg font-bold text-gold outline-none"
                    />
                    <span className="font-mono text-sm text-text-muted">DZD</span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <p className="text-[10px] text-text-muted uppercase tracking-widest mb-1.5">Note interne (optionnel)</p>
              <textarea
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Informations complémentaires..."
                rows={3}
                className="w-full bg-surface-highest px-4 py-3 rounded-xl text-sm text-text-primary placeholder:text-text-muted outline-none focus:ring-1 focus:ring-gold-dim/30 transition-all resize-none"
              />
            </div>

            <div className="bg-surface-low rounded-xl p-4 space-y-2">
              <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-2">Récapitulatif</p>
              {[
                ['Nom',        form.fullName],
                ['Téléphone',  form.phone],
                ['Pièce ID',   form.idNumber || '—'],
                ['IBAN / CCP', form.iban || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-xs text-text-muted">{k}</span>
                  <span className="font-mono text-xs text-text-primary font-medium text-right ml-4 truncate max-w-[55%]">{v}</span>
                </div>
              ))}
            </div>

            {error && (
              <p className="text-xs text-danger bg-danger/10 px-4 py-3 rounded-xl">{error}</p>
            )}
          </>
        )}
      </div>

      <div className="px-5 pb-6 pt-3 border-t border-surface-base">
        {step === 1 ? (
          <button
            onClick={() => setStep(2)}
            disabled={!canNext1}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-3.5 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            Continuer <ChevronRight size={16} strokeWidth={2.5} />
          </button>
        ) : (
          <button
            onClick={handleSave}
            disabled={!canSave || isPending}
            className="w-full bg-gold-gradient text-[#251A00] font-bold text-sm uppercase tracking-wider py-3.5 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isPending
              ? <><Loader2 size={16} className="animate-spin" /> Enregistrement…</>
              : <><Check size={15} strokeWidth={2.5} /> Enregistrer le client</>
            }
          </button>
        )}
      </div>
    </div>
  )
}
