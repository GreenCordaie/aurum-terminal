import { FastifyPluginAsync } from 'fastify'
import { requireRole } from '../middleware/auth'

const analyticsRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/analytics/summary — stats dashboard (ADMIN/AGENT)
  server.get('/summary', { preHandler: requireRole('ADMIN', 'AGENT') }, async (_request, reply) => {
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const [
      ordersToday,
      ordersPendingTotal,
      transactionsThisMonth,
      volumeThisMonth,
      recentOrders,
      topClients,
    ] = await Promise.all([
      // Ordres créés aujourd'hui
      server.prisma.order.count({ where: { createdAt: { gte: startOfDay } } }),

      // Ordres en attente au total
      server.prisma.order.count({ where: { status: { in: ['PENDING', 'ASSIGNED', 'PROCESSING'] } } }),

      // Transactions ce mois
      server.prisma.transaction.count({ where: { createdAt: { gte: startOfMonth } } }),

      // Volume DZD ce mois
      server.prisma.transaction.aggregate({
        where:   { createdAt: { gte: startOfMonth }, status: { in: ['COMPLETED', 'PAID_PROCESSING'] } },
        _sum:    { amountDzd: true },
      }),

      // 10 derniers ordres
      server.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take:    10,
        include: {
          transaction: { select: { reference: true, type: true, currency: true, amountNative: true, amountDzd: true } },
          client:      { select: { fullName: true, phone: true } },
        },
      }),

      // Top 5 clients par volume
      server.prisma.transaction.groupBy({
        by:       ['clientId'],
        _sum:     { amountDzd: true },
        _count:   { id: true },
        where:    { clientId: { not: null }, status: 'COMPLETED' },
        orderBy:  { _sum: { amountDzd: 'desc' } },
        take:     5,
      }),
    ])

    return reply.send({
      today: {
        ordersCreated: ordersToday,
        ordersPending: ordersPendingTotal,
      },
      month: {
        transactions: transactionsThisMonth,
        volumeDzd:    Number(volumeThisMonth._sum.amountDzd ?? 0),
      },
      recentOrders: recentOrders.map(o => ({
        id:        o.id,
        reference: o.reference,
        status:    o.status,
        client:    o.client,
        txType:    o.transaction.type,
        currency:  o.transaction.currency,
        amount:    Number(o.transaction.amountNative),
        amountDzd: Number(o.transaction.amountDzd),
        createdAt: o.createdAt,
      })),
      topClients: topClients.map(c => ({
        clientId:  c.clientId,
        count:     c._count.id,
        volumeDzd: Number(c._sum.amountDzd ?? 0),
      })),
    })
  })
}

export default analyticsRoutes
