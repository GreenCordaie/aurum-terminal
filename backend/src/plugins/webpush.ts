import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import webpush from 'web-push'

// In-memory subscription store (survives restarts via client re-subscribe)
type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } }
const subscriptions = new Map<string, PushSub>()

declare module 'fastify' {
  interface FastifyInstance {
    webpush: {
      subscribe: (endpoint: string, keys: { p256dh: string; auth: string }) => void
      unsubscribe: (endpoint: string) => void
      sendToAll: (payload: { title: string; body: string; tag?: string; data?: Record<string, unknown> }) => Promise<void>
    }
  }
}

const webpushPlugin: FastifyPluginAsync = async (server) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const email = process.env.VAPID_EMAIL ?? 'mailto:admin@aurum.exchange'

  if (!publicKey || !privateKey) {
    server.log.warn('Web Push non configuré (VAPID_PUBLIC_KEY ou VAPID_PRIVATE_KEY manquant)')
    server.decorate('webpush', {
      subscribe: () => {},
      unsubscribe: () => {},
      sendToAll: async () => {},
    })
    return
  }

  webpush.setVapidDetails(email, publicKey, privateKey)

  const sendToAll = async (payload: { title: string; body: string; tag?: string; data?: Record<string, unknown> }) => {
    const notification = JSON.stringify(payload)
    const dead: string[] = []

    await Promise.allSettled(
      [...subscriptions.values()].map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            notification,
          )
        } catch (err: any) {
          // 410 Gone = subscription expired
          if (err.statusCode === 410) dead.push(sub.endpoint)
          else server.log.warn({ err }, 'Push notification failed')
        }
      })
    )

    dead.forEach(e => subscriptions.delete(e))
  }

  server.decorate('webpush', {
    subscribe: (endpoint, keys) => {
      subscriptions.set(endpoint, { endpoint, keys })
    },
    unsubscribe: (endpoint) => {
      subscriptions.delete(endpoint)
    },
    sendToAll,
  })
}

export default fp(webpushPlugin)
