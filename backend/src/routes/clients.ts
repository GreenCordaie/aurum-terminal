import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { eq, or, ilike, desc, count, sql, and } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const createClientSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(6).optional(),
  email: z.string().email().optional(),
  idNumber: z.string().optional(),
  idType: z.string().optional(),
  address: z.string().optional(),
  iban: z.string().optional(),
  binanceId: z.string().optional(),
  redotPayId: z.string().optional(),
  qrCodeUrl: z.string().optional(),
  idCardUrl: z.string().optional(),
  notes: z.string().optional(),
})

const clientRoutes: FastifyPluginAsync = async (server) => {
  const { clients, clientBalances, clientRates, transactions, orders } = server.schema

  // GET /api/clients — liste paginée
  server.get<{ Querystring: { page?: string; limit?: string; q?: string } }>(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const page = Math.max(1, Number(request.query.page ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)))
      const q = request.query.q?.trim()

      const filters = q ? or(
        ilike(clients.fullName, `%${q}%`),
        ilike(clients.phone, `%${q}%`),
        ilike(clients.email, `%${q}%`)
      ) : undefined

      const [totalResult] = await server.db.select({ count: count() }).from(clients).where(filters)
      const total = Number(totalResult.count)

      const result = await server.db.query.clients.findMany({
        where: filters,
        orderBy: [desc(clients.createdAt)],
        limit,
        offset: (page - 1) * limit,
        with: {
          orders: { columns: { id: true } },
          transactions: { columns: { id: true } },
        }
      })

      const clientsMapped = result.map(c => ({
        ...c,
        _count: {
          transactions: c.transactions.length,
          orders: c.orders.length
        }
      }))

      return reply.send({ clients: clientsMapped, total, page, limit, pages: Math.ceil(total / limit) })
    }
  )

  // GET /api/clients/search?q= — recherche rapide (pour autocomplete)
  server.get<{ Querystring: { q: string } }>(
    '/search',
    { preHandler: requireAuth },
    async (request, reply) => {
      const q = request.query.q?.trim()
      if (!q || q.length < 2) return reply.send({ clients: [] })

      const result = await server.db.query.clients.findMany({
        where: and(
          eq(clients.isActive, true),
          or(
            ilike(clients.fullName, `%${q}%`),
            ilike(clients.phone, `%${q}%`),
            ilike(clients.email, `%${q}%`)
          )
        ),
        limit: 10,
      })

      return reply.send({ clients: result })
    }
  )

  // GET /api/clients/:id — détail client
  server.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      const client = await server.db.query.clients.findFirst({
        where: eq(clients.id, request.params.id),
        with: {
          transactions: {
            orderBy: [desc(transactions.createdAt)],
            limit: 10,
          },
          balances: true,
          customRates: {
            where: eq(clientRates.isActive, true)
          },
        },
      })

      if (!client) return reply.status(404).send({ message: 'Not found' })
      return reply.send({ client })
    }
  )

  // POST /api/clients — créer un client
  server.post(
    '/',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const body = createClientSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

      const id = randomUUID()
      const [client] = await server.db.insert(clients).values({
        id,
        ...body.data,
      }).returning()

      await writeAudit({
        db: server.db,
        action: 'CLIENT_CREATED',
        userId: request.user!.sub,
        entityType: 'Client',
        entityId: client.id,
        ipAddress: request.ip,
        payload: { fullName: client.fullName, phone: client.phone },
      })

      return reply.status(201).send({ client })
    }
  )

  // PATCH /api/clients/:id — modifier un client
  server.patch<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const body = createClientSchema.partial().safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

      const [client] = await server.db.update(clients)
        .set({ ...body.data, updatedAt: new Date() })
        .where(eq(clients.id, request.params.id))
        .returning()

      if (!client) return reply.status(404).send({ message: 'Not found' })

      await writeAudit({
        db: server.db,
        action: 'CLIENT_UPDATED',
        userId: request.user!.sub,
        entityType: 'Client',
        entityId: client.id,
        ipAddress: request.ip,
        payload: body.data,
      })

      return reply.send({ client })
    }
  )

  // GET /api/clients/:id/transactions — historique paginé
  server.get<{ Params: { id: string }; Querystring: { page?: string; limit?: string } }>(
    '/:id/transactions',
    { preHandler: requireAuth },
    async (request, reply) => {
      const { id } = request.params
      const page = Math.max(1, Number(request.query.page ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 10)))

      const [totalResult] = await server.db.select({ count: count() })
        .from(transactions)
        .where(eq(transactions.clientId, id))

      const total = Number(totalResult.count)

      const result = await server.db.query.transactions.findMany({
        where: eq(transactions.clientId, id),
        orderBy: [desc(transactions.createdAt)],
        limit,
        offset: (page - 1) * limit,
        with: {
          order: true,
          fromAccount: { with: { wallet: true } },
          toAccount: { with: { wallet: true } },
        }
      })

      return reply.send({
        transactions: result,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      })
    }
  )

  // PATCH /api/clients/:id/rates — taux personnalisé
  server.patch<{ Params: { id: string }; Body: { currency: string; buyRate: number; sellRate: number; isActive?: boolean } }>(
    '/:id/rates',
    { preHandler: requireRole('ADMIN') },
    async (request, reply) => {
      const { id } = request.params
      const { currency, buyRate, sellRate, isActive = true } = request.body

      try {
        // Désactiver les anciens taux pour cette devise pour ce client
        await server.db.update(clientRates)
          .set({ isActive: false })
          .where(and(eq(clientRates.clientId, id), eq(clientRates.currency, currency)))

        // Insérer le nouveau taux
        const [newRate] = await server.db.insert(clientRates).values({
          id: randomUUID(),
          clientId: id,
          currency,
          buyRate: buyRate.toString(),
          sellRate: sellRate.toString(),
          setById: request.user!.sub,
          isActive,
        }).returning()

        await writeAudit({
          db: server.db,
          action: 'CLIENT_RATE_UPDATED',
          userId: request.user!.sub,
          entityType: 'ClientRate',
          entityId: newRate.id,
          ipAddress: request.ip,
          payload: { clientId: id, currency, buyRate, sellRate },
        })

        return reply.send({ rate: newRate })
      } catch (error: any) {
        return reply.status(400).send({ message: 'Erreur mise à jour taux client', error: error.message })
      }
    }
  )
}

export default clientRoutes
