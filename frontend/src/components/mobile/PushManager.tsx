'use client'

import { useEffect, useRef } from 'react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const arr = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i++) arr[i] = rawData.charCodeAt(i)
  return arr
}

export function PushManager() {
  const token = useAuthStore((s) => s.accessToken)
  const registered = useRef(false)

  useEffect(() => {
    if (!token || registered.current) return
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return

    registered.current = true

    async function setup() {
      try {
        // Register service worker
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
        await navigator.serviceWorker.ready

        // Check / request permission
        if (Notification.permission === 'denied') return
        if (Notification.permission === 'default') {
          const result = await Notification.requestPermission()
          if (result !== 'granted') return
        }

        // Fetch VAPID public key
        const { publicKey } = await api.get<{ publicKey: string }>('/api/push/vapid-public-key', token!)

        // Subscribe
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        })

        const { endpoint, keys } = sub.toJSON() as {
          endpoint: string
          keys: { p256dh: string; auth: string }
        }

        await api.post('/api/push/subscribe', { endpoint, keys }, token!)
      } catch (err) {
        // Silently fail — push is non-critical
        console.warn('[PushManager] setup failed:', err)
      }
    }

    setup()
  }, [token])

  return null
}
