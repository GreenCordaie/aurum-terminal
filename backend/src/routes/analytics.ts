import { FastifyPluginAsync } from 'fastify'
import { eq, and, gte, lte, desc, count, sql, inArray, sum } from 'drizzle-orm'
import { requireRole } from '../middleware/auth'

const analyticsRoutes: FastifyPluginAsync = async (server) => {
  const { orders, transactions, clients, users, accounts, wallets } = server.schema

  // GET /api/analytics/summary — stats dashboard
  server.get('/summary', { preHandler: requireRole('ADMIN', 'AGENT') }, async (_request, reply) => {
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    // Aggregations in Drizzle
    const [ordersTodayResult] = await server.db.select({ value: count() }).from(orders).where(gte(orders.createdAt, startOfDay))
    const [ordersPendingResult] = await server.db.select({ value: count() }).from(orders).where(inArray(orders.status, ['PENDING', 'ASSIGNED', 'PROCESSING']))
    const [txMonthCountResult] = await server.db.select({ value: count() }).from(transactions).where(gte(transactions.createdAt, startOfMonth))
    const [volumeMonthResult] = await server.db.select({ value: sum(transactions.amountDzd) }).from(transactions)
      .where(and(gte(transactions.createdAt, startOfMonth), inArray(transactions.status, ['COMPLETED', 'PAID_PROCESSING'])))

    const recentOrders = await server.db.query.orders.findMany({
      orderBy: [desc(orders.createdAt)],
      limit: 10,
      with: {
        transaction: true,
        client: true,
      }
    })

    const topClientsResult = await server.db.select({
      clientId: transactions.clientId,
      fullName: clients.fullName,
      volumeDzd: sum(transactions.amountDzd),
      count: count(transactions.id),
    })
      .from(transactions)
      .leftJoin(clients, eq(transactions.clientId, clients.id))
      .where(and(eq(transactions.status, 'COMPLETED'), sql`${transactions.clientId} IS NOT NULL`))
      .groupBy(transactions.clientId, clients.fullName)
      .orderBy(desc(sum(transactions.amountDzd)))
      .limit(5)

    return reply.send({
      today: {
        ordersCreated: Number(ordersTodayResult.value),
        ordersPending: Number(ordersPendingResult.value),
      },
      month: {
        transactions: Number(txMonthCountResult.value),
        volumeDzd: Number(volumeMonthResult.value ?? 0),
      },
      recentOrders: recentOrders.map(o => ({
        id: o.id,
        reference: o.reference,
        status: o.status,
        client: o.client,
        txType: o.transaction.type,
        currency: o.transaction.currency,
        amount: Number(o.transaction.amountNative),
        amountDzd: Number(o.transaction.amountDzd),
        createdAt: o.createdAt,
      })),
      topClients: topClientsResult.map(c => ({
        clientId: c.clientId,
        fullName: c.fullName,
        count: Number(c.count),
        volumeDzd: Number(c.volumeDzd ?? 0),
      })),
    })
  })

  // GET /api/analytics/transactions — paginated list
  server.get<{ Querystring: { page?: string; limit?: string; status?: string } }>(
    '/transactions',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const page = Math.max(1, Number(request.query.page ?? 1))
      const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 20)))
      const status = request.query.status

      const filters = status ? eq(transactions.status, status as any) : undefined

      const [totalResult] = await server.db.select({ value: count() }).from(transactions).where(filters)
      const total = Number(totalResult.value)

      const result = await server.db.query.transactions.findMany({
        where: filters,
        orderBy: [desc(transactions.createdAt)],
        limit,
        offset: (page - 1) * limit,
        with: {
          client: true,
          fromAccount: { with: { wallet: true } },
          toAccount: { with: { wallet: true } },
        }
      })

      return reply.send({
        transactions: result,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      })
    }
  )

  server.get<{ Querystring: { period?: string; from?: string; to?: string } }>(
    '/finance',
    { preHandler: requireRole('ADMIN', 'AGENT') },
    async (request, reply) => {
      const { period = 'month', from, to } = request.query

      const now = new Date()
      let startDate: Date
      let endDate: Date = new Date(now)
      endDate.setHours(23, 59, 59, 999)

      if (period === 'custom' && from && to) {
        startDate = new Date(from)
        startDate.setHours(0, 0, 0, 0)
        endDate = new Date(to)
        endDate.setHours(23, 59, 59, 999)
      } else if (period === 'today') {
        startDate = new Date(now)
        startDate.setHours(0, 0, 0, 0)
      } else if (period === 'week') {
        startDate = new Date(now)
        startDate.setDate(now.getDate() - 6)
        startDate.setHours(0, 0, 0, 0)
      } else {
        startDate = new Date(now)
        startDate.setDate(1)
        startDate.setHours(0, 0, 0, 0)
      }

      const dateFilter = and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate))

      const [caResult] = await server.db.select({ value: sum(transactions.amountDzd) })
        .from(transactions)
        .innerJoin(orders, eq(orders.transactionId, transactions.id))
        .where(and(eq(orders.status, 'COMPLETED'), gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)))

      const [encaisseResult] = await server.db.select({ value: sum(transactions.amountDzd) })
        .from(transactions)
        .innerJoin(orders, eq(orders.transactionId, transactions.id))
        .where(and(eq(orders.status, 'COMPLETED'), eq(transactions.type, 'VENTE'), gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)))

      const [decaisseResult] = await server.db.select({ value: sum(transactions.amountDzd) })
        .from(transactions)
        .innerJoin(orders, eq(orders.transactionId, transactions.id))
        .where(and(eq(orders.status, 'COMPLETED'), eq(transactions.type, 'ACHAT'), gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)))

      const [nonPercuResult] = await server.db.select({ value: sum(transactions.amountDzd) })
        .from(transactions)
        .innerJoin(orders, eq(orders.transactionId, transactions.id))
        .where(and(inArray(orders.status, ['PENDING', 'ASSIGNED', 'PROCESSING']), eq(transactions.type, 'VENTE')))

      const [aRemettreResult] = await server.db.select({ value: sum(transactions.amountDzd) })
        .from(transactions)
        .innerJoin(orders, eq(orders.transactionId, transactions.id))
        .where(and(inArray(orders.status, ['PENDING', 'ASSIGNED', 'PROCESSING']), eq(transactions.type, 'ACHAT')))

      const [ordersCountResult] = await server.db.select({ value: count() })
        .from(orders)
        .where(dateFilter)

      const [completedCountResult] = await server.db.select({ value: count() })
        .from(orders)
        .where(and(eq(orders.status, 'COMPLETED'), gte(orders.createdAt, startDate), lte(orders.createdAt, endDate)))

      const [pendingCountResult] = await server.db.select({ value: count() })
        .from(orders)
        .where(inArray(orders.status, ['PENDING', 'ASSIGNED', 'PROCESSING']))

      const encaisse = Number(encaisseResult.value ?? 0)
      const decaisse = Number(decaisseResult.value ?? 0)
      const benefice = encaisse - decaisse

      return reply.send({
        period,
        from: startDate.toISOString(),
        to: endDate.toISOString(),
        ca: Number(caResult.value ?? 0),
        encaisse,
        decaisse,
        benefice,
        nonPercu: Number(nonPercuResult.value ?? 0),
        aRemettre: Number(aRemettreResult.value ?? 0),
        ordersCount: Number(ordersCountResult.value),
        completedCount: Number(completedCountResult.value),
        pendingCount: Number(pendingCountResult.value),
      }
      )

      // GET /api/analytics/transactions/csv — export complet
      server.get(
        '/transactions/csv',
        { preHandler: requireRole('ADMIN') },
        async (_request, reply) => {
          const data = await server.db.query.transactions.findMany({
            orderBy: [desc(transactions.createdAt)],
            with: {
              client: true,
            }
          })

          let csv = 'Date,Reference,Client,Type,Currency,Amount,AmountDZD,Status\n'
          for (const t of data) {
            const date = new Date(t.createdAt).toISOString()
            const client = t.client?.fullName || 'N/A'
            csv += `${date},${t.reference},"${client}",${t.type},${t.currency},${t.amountNative},${t.amountDzd},${t.status}\n`
          }

          reply
            .header('Content-Type', 'text/csv')
            .header('Content-Disposition', 'attachment; filename=transactions_export.csv')
            .send(csv)
        }
      )
    }

export default analyticsRoutes
