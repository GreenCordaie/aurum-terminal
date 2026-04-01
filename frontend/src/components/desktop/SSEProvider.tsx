'use client'
import { useSSE } from '@/lib/useSSE'

export function SSEProvider() {
    useSSE()
    return null
}
