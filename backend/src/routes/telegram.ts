import { FastifyPluginAsync } from 'fastify'
import { requireRole } from '../middleware/auth'

const telegramRoutes: FastifyPluginAsync = async (server) => {
    server.post(
        '/test',
        { preHandler: requireRole('ADMIN') },
        async (_request, reply) => {
            await server.telegram.notifyNewOrder({
                reference: 'TEST-' + Date.now().toString().slice(-6),
                transaction: {
                    type: 'ACHAT',
                    amountNative: '100.00',
                    currency: 'USDT',
                    amountDzd: '24800.00',
                    rateApplied: '248.00',
                },
                client: { fullName: 'Test Webhook', phone: null },
            })
            return reply.send({ ok: true, message: 'Message de test envoyé au groupe Telegram.' })
        }
    )
}

export default telegramRoutes
