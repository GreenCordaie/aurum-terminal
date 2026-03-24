import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const updateRatesSchema = z.object({
  rates: z.array(z.object({
    currency: z.string().min(1).max(10),
    buy:      z.number().positive(),
    sell:     z.number().positive(),
  })).min(1),
})

const ratesRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/rates — taux du jour (public, appelé au lock QR et par le dashboard)
  server.get('/', async (_request, reply) => {
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)

    const rows = await server.prisma.exchangeRate.findMany({
      where:   { validDate: startOfDay },
      select:  { currency: true, buyRate: true, sellRate: true },
      orderBy: { currency: 'asc' },
    })

    const rates = Object.fromEntries(
      rows.map(r => [r.currency, { buy: Number(r.buyRate), sell: Number(r.sellRate) }])
    )

    return reply.send({ rates, date: startOfDay.toISOString().slice(0, 10) })
  })

  // PUT /api/rates — mettre à jour les taux du jour (AGENT ou ADMIN)
  server.put(
    '/',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const body = updateRatesSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const userId = request.user!.sub

      const upserted = await Promise.all(
        body.data.rates.map(r =>
          server.prisma.exchangeRate.upsert({
            where:  { currency_validDate: { currency: r.currency, validDate: today } },
            update: { buyRate: r.buy, sellRate: r.sell, setById: userId },
            create: { currency: r.currency, buyRate: r.buy, sellRate: r.sell, validDate: today, setById: userId },
          })
        )
      )

      await writeAudit({
        prisma:     server.prisma,
        action:     'RATES_UPDATED',
        userId,
        entityType: 'ExchangeRate',
        ipAddress:  request.ip,
        payload:    { rates: body.data.rates },
      })

      return reply.send({ updated: upserted.length })
    }
  )

  // GET /api/rates/history?currency=USD&days=30 — historique (ADMIN/AGENT)
  server.get<{ Querystring: { currency?: string; days?: string } }>(
    '/history',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const { currency, days = '30' } = request.query
      const since = new Date()
      since.setDate(since.getDate() - Math.min(Number(days), 365))

      const rows = await server.prisma.exchangeRate.findMany({
        where: {
          ...(currency ? { currency } : {}),
          validDate: { gte: since },
        },
        orderBy: [{ validDate: 'desc' }, { currency: 'asc' }],
        select:  { currency: true, buyRate: true, sellRate: true, validDate: true },
        take:    500,
      })

      return reply.send({ history: rows.map(r => ({
        currency: r.currency,
        buy:      Number(r.buyRate),
        sell:     Number(r.sellRate),
        date:     r.validDate.toISOString().slice(0, 10),
      })) })
    }
  )
}

export default ratesRoutes
