import { FastifyPluginAsync } from 'fastify'
import { requireAuth } from '../middleware/auth'

const walletsRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/wallets — liste des wallets avec soldes agrégés
  server.get('/', { preHandler: requireAuth }, async (_request, reply) => {
    const wallets = await server.prisma.wallet.findMany({
      where:   { isActive: true },
      include: {
        accounts: {
          where:   { isActive: true },
          select:  { id: true, label: true, identifier: true, balanceDzd: true, balanceNative: true },
          orderBy: { label: 'asc' },
        },
      },
      orderBy: { type: 'asc' },
    })

    // Agréger les soldes par wallet
    const result = wallets.map(w => ({
      id:              w.id,
      type:            w.type,
      label:           w.label,
      currency:        w.currency,
      totalBalanceDzd: w.accounts.reduce((sum, a) => sum + Number(a.balanceDzd), 0),
      totalNative:     w.accounts.reduce((sum, a) => sum + Number(a.balanceNative), 0),
      accounts:        w.accounts.map(a => ({
        id:             a.id,
        label:          a.label,
        identifier:     a.identifier,
        balanceDzd:     Number(a.balanceDzd),
        balanceNative:  Number(a.balanceNative),
      })),
    }))

    return reply.send({ wallets: result })
  })

  // GET /api/wallets/:type — détail d'un wallet par type
  server.get<{ Params: { type: string } }>(
    '/:type',
    { preHandler: requireAuth },
    async (request, reply) => {
      const wallet = await server.prisma.wallet.findUnique({
        where:   { type: request.params.type as never },
        include: {
          accounts: { where: { isActive: true }, orderBy: { label: 'asc' } },
        },
      })
      if (!wallet) return reply.status(404).send({ message: 'Not found' })
      return reply.send({ wallet })
    }
  )
}

export default walletsRoutes
