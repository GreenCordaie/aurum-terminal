import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { eq, gte, and, asc, desc } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const updateRatesSchema = z.object({
  rates: z.array(z.object({
    currency: z.string().min(1).max(10),
    buy: z.number().positive(),
    sell: z.number().positive(),
  })).min(1),
})

const ratesRoutes: FastifyPluginAsync = async (server) => {
  const { exchangeRates } = server.schema

  // GET /api/rates — taux du jour (avec fallback sur le dernier taux connu)
  server.get('/', async (_request, reply) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dateStr = today.toISOString().slice(0, 10)

    // 1. Récupérer les taux explicites d'aujourd'hui
    const todayRows = await server.db.query.exchangeRates.findMany({
      where: eq(exchangeRates.validDate, dateStr),
    })

    // 2. Récupérer les derniers taux connus pour TOUTES les devises (pour combler les manques)
    // On prend le dernier taux unique par devise
    const allLatest = await server.db.query.exchangeRates.findMany({
      orderBy: [desc(exchangeRates.validDate)],
    })

    // 3. Fusionner (Aujourd'hui > Dernier connu)
    const merged: Record<string, { buy: number; sell: number }> = {}

    // Remplir avec les derniers connus d'abord
    for (const r of allLatest) {
      if (!merged[r.currency]) {
        merged[r.currency] = { buy: Number(r.buyRate), sell: Number(r.sellRate) }
      }
    }

    // Écraser avec aujourd'hui (plus précis si existe)
    for (const r of todayRows) {
      merged[r.currency] = { buy: Number(r.buyRate), sell: Number(r.sellRate) }
    }

    return reply.send({ rates: merged, date: dateStr })
  })

  // PUT /api/rates — mettre à jour les taux du jour
  server.put(
    '/',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const body = updateRatesSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const dateStr = today.toISOString().slice(0, 10)
      const userId = request.user!.sub

      const upserted = await Promise.all(
        body.data.rates.map(r =>
          server.db.insert(exchangeRates)
            .values({
              id: randomUUID(),
              currency: r.currency,
              buyRate: r.buy.toString(),
              sellRate: r.sell.toString(),
              validDate: dateStr,
              setById: userId,
            })
            .onConflictDoUpdate({
              target: [exchangeRates.currency, exchangeRates.validDate],
              set: {
                buyRate: r.buy.toString(),
                sellRate: r.sell.toString(),
                setById: userId,
              }
            })
            .returning()
        )
      )

      await writeAudit({
        db: server.db,
        action: 'RATES_UPDATED',
        userId,
        entityType: 'ExchangeRate',
        ipAddress: request.ip,
        payload: { rates: body.data.rates },
      })

      return reply.send({ updated: upserted.length })
    }
  )

  // GET /api/rates/history?currency=USD&days=30 — historique
  server.get<{ Querystring: { currency?: string; days?: string } }>(
    '/history',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const { currency, days = '30' } = request.query
      const since = new Date()
      since.setDate(since.getDate() - Math.min(Number(days), 365))
      const sinceStr = since.toISOString().slice(0, 10)

      const rows = await server.db.query.exchangeRates.findMany({
        where: and(
          currency ? eq(exchangeRates.currency, currency) : undefined,
          gte(exchangeRates.validDate, sinceStr),
        ),
        orderBy: [desc(exchangeRates.validDate), asc(exchangeRates.currency)],
        limit: 500,
      })

      return reply.send({
        history: rows.map(r => ({
          currency: r.currency,
          buy: Number(r.buyRate),
          sell: Number(r.sellRate),
          date: r.validDate, // already a string from pg 'date' type in drizzle?
        }))
      })
    }
  )
}

export default ratesRoutes
