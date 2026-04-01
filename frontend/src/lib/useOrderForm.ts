'use client'
import { useState } from 'react'
import { useCreateOrder } from './hooks'
import Decimal from 'decimal.js'

export interface OrderFormOptions {
    type: 'ACHAT' | 'VENTE'
    walletId: string
    accountId?: string
    currency: string
    rate: number
    onSuccess: (orderId: string, reference: string) => void
    onError?: (message: string) => void
}

export function useOrderForm(opts: OrderFormOptions) {
    const { mutate: createOrder, isPending } = useCreateOrder()
    const [amount, setAmount] = useState('')
    const [fullName, setFullName] = useState('')
    const [phone, setPhone] = useState('')
    const [recipientInfo, setRecipientInfo] = useState('')
    const [error, setError] = useState('')

    const amountNum = parseFloat(amount.replace(',', '.') || '0')
    const amountDzd = amountNum * opts.rate
    const isValid = amountNum > 0 && !isPending

    function submit() {
        if (!isValid) return
        setError('')
        createOrder({
            type: opts.type,
            walletId: opts.walletId,
            accountId: opts.accountId,
            amountNative: amountNum,
            rateApplied: opts.rate,
            client: {
                fullName: fullName.trim() || 'CLIENT PASSAGE',
                phone: phone.trim() || undefined,
                recipientInfo: opts.type === 'ACHAT' ? (recipientInfo.trim() || undefined) : undefined,
            },
        }, {
            onSuccess: (data: any) => opts.onSuccess(data.order.id, data.order.reference),
            onError: (err: any) => {
                const msg = err?.message ?? 'Erreur lors de la création de l\'ordre'
                setError(msg)
                opts.onError?.(msg)
            },
        })
    }

    return {
        amount, setAmount, fullName, setFullName,
        phone, setPhone, recipientInfo, setRecipientInfo,
        amountNum, amountDzd, isValid, isPending, error, submit,
    }
}
