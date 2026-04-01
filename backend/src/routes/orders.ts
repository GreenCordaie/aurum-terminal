import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { eq, and, desc, count, sql, gte } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'
import { generateReference } from '../utils/token'
import { calcAmountDzd, decimalToString } from '../utils/decimal'
import Decimal from 'decimal.js'
import { updateBalancesForTransaction } from '../utils/balances'

const postOrderSchema = z.object({
  type: z.enum(['ACHAT', 'VENTE']),
  walletId: z.string(),
  accountId: z.string().optional(),
  amountNative: z.number().positive(),
  rateApplied: z.number().positive(),
  client: z.object({
    fullName: z.string().min(1),
    phone: z.string().optional(),
    recipientInfo: z.string().optional(),
  })
})

const patchStatusSchema = z.object({
  status: z.enum(['PENDING', 'ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED', 'REJECTED', 'CANCELLED']),
  rejectionReason: z.string().optional(),
  validationCode: z.string().optional(),
  amountPaid: z.number().positive().optional(),
})

const ordersRoutes: FastifyPluginAsync = async (server) => {
  const { orders, transactions, clients, wallets, accounts, users } = server.schema

  // POST /api/orders — Création manuelle d'un ordre
  server.post(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const body = postOrderSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

      const { type, walletId, accountId, amountNative, rateApplied, client } = body.data
      const userId = request.user!.sub

      const txType = type === 'ACHAT' ? 'VENTE' : 'ACHAT'

      let dbClientId: string
      if (client.phone) {
        const [existing] = await server.db.insert(clients)
          .values({ id: randomUUID(), fullName: client.fullName, phone: client.phone })
          .onConflictDoUpdate({
            target: [clients.phone],
            set: { fullName: client.fullName }
          })
          .returning()
        dbClientId = existing.id
      } else {
        const [newClient] = await server.db.insert(clients).values({
          id: randomUUID(),
          fullName: client.fullName
        }).returning()
        dbClientId = newClient.id
      }

      const amtNativeDec = new Decimal(amountNative)
      const rateDec = new Decimal(rateApplied)
      const amountDzd = calcAmountDzd(amtNativeDec, rateDec)

      const wallet = await server.db.query.wallets.findFirst({ where: eq(wallets.id, walletId) })
      if (!wallet) return reply.status(404).send({ message: 'Wallet non trouvé' })

      const txRef = generateReference('TXN')
      const ordRef = generateReference('ORD')

      const result = await server.db.transaction(async (tx) => {
        const [newTx] = await tx.insert(transactions).values({
          id: randomUUID(),
          reference: txRef,
          type: txType as any,
          status: 'PENDING',
          clientId: dbClientId,
          fromAccountId: type === 'VENTE' ? (accountId ?? null) : null,
          toAccountId: type === 'ACHAT' ? (accountId ?? null) : null,
          createdById: userId,
          amountNative: decimalToString(amtNativeDec),
          currency: wallet.currency,
          rateApplied: decimalToString(rateDec),
          amountDzd: decimalToString(amountDzd),
          amountRemaining: decimalToString(amountDzd),
          recipientAddress: type === 'VENTE' ? (client.recipientInfo ?? null) : null,
        }).returning()

        const [newOrd] = await tx.insert(orders).values({
          id: randomUUID(),
          reference: ordRef,
          status: 'PENDING',
          transactionId: newTx.id,
          clientId: dbClientId,
          createdById: userId,
        }).returning()

        const fullOrd = await tx.query.orders.findFirst({
          where: eq(orders.id, newOrd.id),
          with: {
            transaction: {
              with: {
                fromAccount: true,
                toAccount: true,
              }
            },
            client: true,
          }
        })
        return fullOrd!
      })

      await writeAudit({
        db: server.db,
        action: 'ORDER_CREATED_MANUAL',
        userId,
        entityType: 'Order',
        entityId: result.id,
        ipAddress: request.ip,
      })

      server.sse.broadcast('order:created', {
        orderId: result.id,
        reference: result.reference,
        status: 'PENDING',
      })
      await server.telegram.notifyNewOrder(result)

      const tx = result.transaction as any
      const typeLabel = type === 'ACHAT' ? 'Achat' : 'Vente'
      await server.webpush.sendToAll({
        title: `Nouvel ordre — ${typeLabel}`,
        body: `${result.reference} · ${tx?.amountNative ?? ''} ${tx?.currency ?? ''} → ${tx?.amountDzd ?? ''} DZD`,
        tag: `order-${result.id}`,
        data: { orderId: result.id, url: `/mobile/transaction/${result.id}` },
      })

      return reply.status(201).send({ order: result })
    }
  )

  // GET /api/orders — liste avec filtres
  server.get<{
    Querystring: {
      page?: string; limit?: string
      status?: string; assignedToId?: string; clientId?: string
    }
  }>(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const page = Math.max(1, Number(request.query.page ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)))
      const { status, assignedToId, clientId } = request.query

      const filters = and(
        status ? eq(orders.status, status as any) : undefined,
        assignedToId ? eq(orders.assignedToId, assignedToId) : undefined,
        clientId ? eq(orders.clientId, clientId) : undefined
      )

      const [totalResult] = await server.db.select({ count: count() }).from(orders).where(filters)
      const total = Number(totalResult.count)

      const result = await server.db.query.orders.findMany({
        where: filters,
        with: {
          transaction: true,
          client: true,
          assignedTo: true,
          createdBy: true,
        },
        orderBy: [desc(orders.createdAt)],
        limit,
        offset: (page - 1) * limit,
      })

      const ordersMapped = result.map(o => ({
        ...o,
        requiresValidationCode: !!o.validationCode
      }))

      return reply.send({ orders: ordersMapped, total, page, limit, pages: Math.ceil(total / limit) })
    }
  )

  // GET /api/orders/:id — détail d'un ordre
  server.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      const order = await server.db.query.orders.findFirst({
        where: eq(orders.id, request.params.id),
        with: {
          transaction: true,
          client: true,
          assignedTo: true,
          createdBy: true,
        },
      })
      if (!order) return reply.status(404).send({ message: 'Not found' })
      return reply.send({ order: { ...order, requiresValidationCode: !!order.validationCode } })
    }
  )

  // PATCH /api/orders/:id/status — changer le statut d'un ordre
  server.patch<{ Params: { id: string } }>(
    '/:id/status',
    { preHandler: requireRole('ADMIN', 'AGENT', 'TRAITEUR') },
    async (request, reply) => {
      const body = patchStatusSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

      const { status, rejectionReason, validationCode, amountPaid } = body.data
      const userId = request.user!.sub

      let finalOrder: any = null

      await server.db.transaction(async (tx) => {
        const updateData: any = { status, updatedAt: new Date() }
        if (status === 'ASSIGNED') {
          updateData.assignedToId = userId
          updateData.assignedAt = new Date()
        }
        if (status === 'PROCESSING') {
          const code = String(Math.floor(100000 + Math.random() * 900000))
          updateData.validationCode = code
          updateData.processedAt = new Date()
        }
        if (status === 'REJECTED' && rejectionReason) {
          updateData.rejectionReason = rejectionReason
        }
        if (validationCode) {
          updateData.validationCode = validationCode
        }

        const [order] = await tx.update(orders)
          .set(updateData)
          .where(eq(orders.id, request.params.id))
          .returning()

        if (!order) throw new Error('NOT_FOUND')

        // Vérification du code de validation si nécessaire
        if (status === 'COMPLETED' && order.validationCode) {
          if (validationCode !== order.validationCode) {
            throw new Error('INVALID_VALIDATION_CODE')
          }
        }

        finalOrder = order

        if (status === 'COMPLETED') {
          await tx.update(transactions)
            .set({ status: 'COMPLETED', updatedAt: new Date() })
            .where(eq(transactions.id, order.transactionId))

          await updateBalancesForTransaction(tx, order.transactionId, { status: 'COMPLETED' })
        } else if (status === 'REJECTED' || status === 'CANCELLED') {
          await tx.update(transactions)
            .set({ status: 'CANCELLED', updatedAt: new Date() })
            .where(eq(transactions.id, order.transactionId))

          await updateBalancesForTransaction(tx, order.transactionId, { status: 'REJECTED' })
        } else if (status === 'PARTIAL' && amountPaid !== undefined) {
          const txRow = await tx.query.transactions.findFirst({ where: eq(transactions.id, order.transactionId) })
          if (txRow) {
            const amountDzdDec = new Decimal(txRow.amountDzd)
            const paidDec = new Decimal(amountPaid)
            const remaining = amountDzdDec.minus(paidDec)
            await tx.update(transactions)
              .set({
                status: 'PARTIAL',
                amountPaid: decimalToString(paidDec),
                amountRemaining: decimalToString(remaining.isNegative() ? new Decimal(0) : remaining),
                updatedAt: new Date(),
              })
              .where(eq(transactions.id, order.transactionId))

            await updateBalancesForTransaction(tx, order.transactionId, { status: 'PARTIAL', amountPaid })
          }
        } else if (status === 'A_RECUPERER') {
          await tx.update(transactions)
            .set({ status: 'PAID_PROCESSING', updatedAt: new Date() })
            .where(eq(transactions.id, order.transactionId))
        }
      }).catch(err => {
        if (err.message === 'NOT_FOUND') return reply.status(404).send({ message: 'Not found' })
        if (err.message === 'INVALID_VALIDATION_CODE') return reply.status(403).send({ message: 'Code de validation incorrect' })
        throw err
      })

      if (!finalOrder) return

      server.sse.broadcast('order:status_changed', {
        orderId: finalOrder.id,
        reference: finalOrder.reference,
        status,
        assignedToId: finalOrder.assignedToId,
      })

      if (status === 'COMPLETED') {
        server.sse.broadcast('order:completed', { orderId: finalOrder.id, reference: finalOrder.reference })
        await server.telegram.notifyCompleted(finalOrder)
      }
      if (status === 'REJECTED') {
        await server.telegram.notifyRejected(finalOrder)
      }
      if (status === 'PROCESSING' && finalOrder.validationCode) {
        await server.telegram.sendValidationCode(
          process.env.TELEGRAM_GROUP_CHAT_ID!,
          finalOrder.validationCode,
          finalOrder.reference
        )
      }

      await writeAudit({
        db: server.db,
        action: `ORDER_STATUS_${status}`,
        userId,
        entityType: 'Order',
        entityId: finalOrder.id,
        ipAddress: request.ip,
        payload: { status, rejectionReason },
      })

      return reply.send({ order: finalOrder })
    }
  )

  // PATCH /api/orders/:id/assign — s'assigner un ordre
  server.patch<{ Params: { id: string } }>(
    '/:id/assign',
    { preHandler: requireRole('ADMIN', 'TRAITEUR') },
    async (request, reply) => {
      const userId = request.user!.sub

      const [order] = await server.db.update(orders)
        .set({ status: 'ASSIGNED', assignedToId: userId, assignedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(orders.id, request.params.id), eq(orders.status, 'PENDING')))
        .returning()

      if (!order) return reply.status(404).send({ message: 'Ordre introuvable ou déjà assigné' })

      await writeAudit({
        db: server.db,
        action: 'ORDER_ASSIGNED',
        userId,
        entityType: 'Order',
        entityId: order.id,
        ipAddress: request.ip,
      })

      return reply.send({ order })
    }
  )
}

export default ordersRoutes
