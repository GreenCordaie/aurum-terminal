'use client'
import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../store/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export function useSSE() {
    const queryClient = useQueryClient()
    const token = useAuthStore(s => s.accessToken)
    const esRef = useRef<EventSource | null>(null)

    useEffect(() => {
        if (!token) return

        // EventSource does not support custom headers — pass token as query param
        const es = new EventSource(`${API_URL}/api/sse?token=${token}`, {
            withCredentials: true,
        })

        es.addEventListener('order:created', () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] })
            queryClient.invalidateQueries({ queryKey: ['analytics'] })
        })

        es.addEventListener('order:status_changed', (e: MessageEvent) => {
            const data = JSON.parse(e.data)
            queryClient.invalidateQueries({ queryKey: ['orders'] })
            queryClient.invalidateQueries({ queryKey: ['orders', data.orderId] })
        })

        es.addEventListener('order:completed', () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] })
            queryClient.invalidateQueries({ queryKey: ['analytics'] })
        })

        es.addEventListener('order:rejected', () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] })
        })

        esRef.current = es

        return () => {
            es.close()
            esRef.current = null
        }
    }, [token, queryClient])
}
