import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const createClientSchema = z.object({
  fullName:  z.string().min(2),
  phone:     z.string().min(6).optional(),
  email:     z.string().email().optional(),
  idNumber:  z.string().optional(),
  idType:    z.string().optional(),
  address:   z.string().optional(),
  notes:     z.string().optional(),
})

const clientRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/clients — liste paginée
  server.get<{ Querystring: { page?: string; limit?: string; q?: string } }>(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const page  = Math.max(1, Number(request.query.page  ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)))
      const q     = request.query.q?.trim()

      const where = q ? {
        OR: [
          { fullName: { contains: q, mode: 'insensitive' as const } },
          { phone:    { contains: q } },
          { email:    { contains: q, mode: 'insensitive' as const } },
        ],
      } : {}

      const [total, clients] = await Promise.all([
        server.prisma.client.count({ where }),
        server.prisma.client.findMany({
          where,
          select: {
            id: true, fullName: true, phone: true, email: true,
            idNumber: true, idType: true, isActive: true, createdAt: true,
            _count: { select: { transactions: true, orders: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip:    (page - 1) * limit,
          take:    limit,
        }),
      ])

      return reply.send({ clients, total, page, limit, pages: Math.ceil(total / limit) })
    }
  )

  // GET /api/clients/search?q= — recherche rapide (pour autocomplete)
  server.get<{ Querystring: { q: string } }>(
    '/search',
    { preHandler: requireAuth },
    async (request, reply) => {
      const q = request.query.q?.trim()
      if (!q || q.length < 2) return reply.send({ clients: [] })

      const clients = await server.prisma.client.findMany({
        where: {
          isActive: true,
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { phone:    { contains: q } },
            { email:    { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, fullName: true, phone: true, email: true },
        take:   10,
      })

      return reply.send({ clients })
    }
  )

  // GET /api/clients/:id — détail client
  server.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      const client = await server.prisma.client.findUnique({
        where:   { id: request.params.id },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' },
            take:    10,
            select:  { id: true, reference: true, type: true, status: true, amountNative: true, currency: true, amountDzd: true, createdAt: true },
          },
          balances:    { select: { currency: true, balance: true } },
          customRates: { where: { isActive: true }, select: { currency: true, buyRate: true, sellRate: true, note: true, validUntil: true } },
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

      const client = await server.prisma.client.create({ data: body.data })

      await writeAudit({
        prisma:     server.prisma,
        action:     'CLIENT_CREATED',
        userId:     request.user!.sub,
        entityType: 'Client',
        entityId:   client.id,
        ipAddress:  request.ip,
        payload:    { fullName: client.fullName, phone: client.phone },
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

      const client = await server.prisma.client.update({
        where: { id: request.params.id },
        data:  body.data,
      }).catch(() => null)

      if (!client) return reply.status(404).send({ message: 'Not found' })

      await writeAudit({
        prisma:     server.prisma,
        action:     'CLIENT_UPDATED',
        userId:     request.user!.sub,
        entityType: 'Client',
        entityId:   client.id,
        ipAddress:  request.ip,
        payload:    body.data,
      })

      return reply.send({ client })
    }
  )
}

export default clientRoutes
