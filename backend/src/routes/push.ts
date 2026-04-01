import { FastifyPluginAsync } from 'fastify'
import { requireAuth } from '../middleware/auth'

const pushRoutes: FastifyPluginAsync = async (server) => {
  // GET /api/push/vapid-public-key — frontend needs this to subscribe
  server.get('/vapid-public-key', { preHandler: requireAuth }, async (_request, reply) => {
    const key = process.env.VAPID_PUBLIC_KEY
    if (!key) return reply.status(503).send({ message: 'Web Push non configuré' })
    return reply.send({ publicKey: key })
  })

  // POST /api/push/subscribe
  server.post<{
    Body: { endpoint: string; keys: { p256dh: string; auth: string } }
  }>('/subscribe', { preHandler: requireAuth }, async (request, reply) => {
    const { endpoint, keys } = request.body
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return reply.status(400).send({ message: 'Subscription invalide' })
    }
    server.webpush.subscribe(endpoint, keys)
    return reply.status(201).send({ ok: true })
  })

  // DELETE /api/push/unsubscribe
  server.delete<{
    Body: { endpoint: string }
  }>('/unsubscribe', { preHandler: requireAuth }, async (request, reply) => {
    const { endpoint } = request.body
    if (endpoint) server.webpush.unsubscribe(endpoint)
    return reply.send({ ok: true })
  })
}

export default pushRoutes
