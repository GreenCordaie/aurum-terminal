import { FastifyPluginAsync } from 'fastify'
import { eq, asc } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireAuth, requireRole } from '../middleware/auth'

const walletsRoutes: FastifyPluginAsync = async (server) => {
  const { wallets, accounts } = server.schema

  // GET /api/wallets — liste des wallets avec soldes agrégés
  server.get('/', { preHandler: requireAuth }, async (_request, reply) => {
    const result = await server.db.query.wallets.findMany({
      where: eq(wallets.isActive, true),
      with: {
        accounts: {
          where: eq(accounts.isActive, true),
          orderBy: [asc(accounts.label)],
        },
      },
      orderBy: [asc(wallets.type)],
    })

    // Agréger les soldes par wallet
    const formatted = result.map(w => ({
      id: w.id,
      type: w.type,
      label: w.label,
      currency: w.currency,
      totalBalanceDzd: w.accounts.reduce((sum, a) => sum + Number(a.balanceDzd), 0),
      totalNative: w.accounts.reduce((sum, a) => sum + Number(a.balanceNative), 0),
      accounts: w.accounts.map(a => ({
        id: a.id,
        label: a.label,
        holderName: a.holderName,
        identifier: a.identifier,
        qrCodeUrl: a.qrCodeUrl,
        balanceDzd: Number(a.balanceDzd),
        balanceNative: Number(a.balanceNative),
      })),
    }))

    return reply.send({ wallets: formatted })
  })

  // GET /api/wallets/:type — détail d'un wallet par type
  server.get<{ Params: { type: string } }>(
    '/:type',
    { preHandler: requireAuth },
    async (request, reply) => {
      const wallet = await server.db.query.wallets.findFirst({
        where: eq(wallets.type, request.params.type as any),
        with: {
          accounts: {
            where: eq(accounts.isActive, true),
            orderBy: [asc(accounts.label)]
          },
        },
      })
      if (!wallet) return reply.status(404).send({ message: 'Not found' })
      return reply.send({ wallet })
    }
  )

  // POST /api/wallets — créer un nouveau wallet (ADMIN)
  server.post<{ Body: { type: string; label: string; currency: string } }>(
    '/',
    { preHandler: requireRole('ADMIN') },
    async (request, reply) => {
      const { type, label, currency } = request.body

      try {
        const id = randomUUID()
        const [wallet] = await server.db.insert(wallets).values({
          id,
          type: type as any,
          label,
          currency
        }).returning()

        return reply.status(201).send({ wallet })
      } catch (error: any) {
        return reply.status(400).send({ message: 'Erreur création wallet', error: error.message })
      }
    }
  )
}

export default walletsRoutes
