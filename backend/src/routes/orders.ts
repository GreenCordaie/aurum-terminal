import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { OrderStatus } from '@prisma/client'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const patchStatusSchema = z.object({
  status:          z.nativeEnum(OrderStatus),
  rejectionReason: z.string().optional(),
  validationCode:  z.string().optional(),
})

const ordersRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/orders — liste avec filtres
  server.get<{ Querystring: {
    page?: string; limit?: string
    status?: string; assignedToId?: string; clientId?: string
  } }>(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const page  = Math.max(1, Number(request.query.page  ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)))
      const { status, assignedToId, clientId } = request.query

      const where: Record<string, unknown> = {}
      if (status)       where.status       = status
      if (assignedToId) where.assignedToId = assignedToId
      if (clientId)     where.clientId     = clientId

      const [total, orders] = await Promise.all([
        server.prisma.order.count({ where }),
        server.prisma.order.findMany({
          where,
          include: {
            transaction: {
              select: { reference: true, type: true, amountNative: true, currency: true, amountDzd: true, rateApplied: true },
            },
            client:     { select: { id: true, fullName: true, phone: true } },
            assignedTo: { select: { id: true, username: true } },
            createdBy:  { select: { id: true, username: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip:    (page - 1) * limit,
          take:    limit,
        }),
      ])

      return reply.send({ orders, total, page, limit, pages: Math.ceil(total / limit) })
    }
  )

  // GET /api/orders/:id — détail d'un ordre
  server.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      const order = await server.prisma.order.findUnique({
        where:   { id: request.params.id },
        include: {
          transaction: true,
          client:      true,
          assignedTo:  { select: { id: true, username: true } },
          createdBy:   { select: { id: true, username: true } },
        },
      })
      if (!order) return reply.status(404).send({ message: 'Not found' })
      return reply.send({ order })
    }
  )

  // PATCH /api/orders/:id/status — changer le statut d'un ordre
  server.patch<{ Params: { id: string } }>(
    '/:id/status',
    { preHandler: requireRole('ADMIN', 'AGENT', 'TRAITEUR') },
    async (request, reply) => {
      const body = patchStatusSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

      const { status, rejectionReason, validationCode } = body.data
      const userId = request.user!.sub

      const updateData: Record<string, unknown> = { status }
      if (status === 'ASSIGNED') {
        updateData.assignedToId = userId
        updateData.assignedAt   = new Date()
      }
      if (status === 'PROCESSING') {
        updateData.processedAt = new Date()
      }
      if (status === 'REJECTED' && rejectionReason) {
        updateData.rejectionReason = rejectionReason
      }
      if (validationCode) {
        updateData.validationCode = validationCode
      }

      const order = await server.prisma.order.update({
        where: { id: request.params.id },
        data:  updateData,
      }).catch(() => null)

      if (!order) return reply.status(404).send({ message: 'Not found' })

      // Synchroniser le statut de la transaction associée
      if (status === 'COMPLETED') {
        await server.prisma.transaction.update({
          where: { id: order.transactionId },
          data:  { status: 'COMPLETED' },
        })
      } else if (status === 'REJECTED') {
        await server.prisma.transaction.update({
          where: { id: order.transactionId },
          data:  { status: 'CANCELLED' },
        })
      }

      await writeAudit({
        prisma:     server.prisma,
        action:     `ORDER_STATUS_${status}`,
        userId,
        entityType: 'Order',
        entityId:   order.id,
        ipAddress:  request.ip,
        payload:    { status, rejectionReason },
      })

      return reply.send({ order })
    }
  )

  // PATCH /api/orders/:id/assign — s'assigner un ordre (TRAITEUR)
  server.patch<{ Params: { id: string } }>(
    '/:id/assign',
    { preHandler: requireRole('ADMIN', 'TRAITEUR') },
    async (request, reply) => {
      const userId = request.user!.sub

      const order = await server.prisma.order.update({
        where: { id: request.params.id, status: 'PENDING' },
        data:  { status: 'ASSIGNED', assignedToId: userId, assignedAt: new Date() },
      }).catch(() => null)

      if (!order) return reply.status(404).send({ message: 'Ordre introuvable ou déjà assigné' })

      await writeAudit({
        prisma:     server.prisma,
        action:     'ORDER_ASSIGNED',
        userId,
        entityType: 'Order',
        entityId:   order.id,
        ipAddress:  request.ip,
      })

      return reply.send({ order })
    }
  )
}

export default ordersRoutes
