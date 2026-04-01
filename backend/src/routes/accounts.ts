import { FastifyPluginAsync } from 'fastify'
import { eq, asc } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const accountsRoutes: FastifyPluginAsync = async (server) => {
    const { accounts, wallets } = server.schema

    // GET /api/accounts — liste
    server.get('/', { preHandler: requireAuth }, async (_request, reply) => {
        const result = await server.db.query.accounts.findMany({
            where: eq(accounts.isActive, true),
            with: { wallet: true },
            orderBy: [asc(accounts.label)],
        })
        return reply.send({ accounts: result })
    })

    // GET /api/accounts/:id — detail
    server.get<{ Params: { id: string } }>(
        '/:id',
        { preHandler: requireAuth },
        async (request, reply) => {
            const result = await server.db.query.accounts.findFirst({
                where: eq(accounts.id, request.params.id),
                with: { wallet: true },
            })
            if (!result) return reply.status(404).send({ message: 'Compte introuvable' })
            return reply.send({ account: result })
        }
    )

    // POST /api/accounts — creer (ADMIN/AGENT)
    server.post<{ Body: { walletId: string; label: string; holderName?: string; identifier?: string; qrCodeUrl?: string } }>(
        '/',
        { preHandler: requireRole('ADMIN', 'AGENT') },
        async (request, reply) => {
            const { walletId, label, holderName, identifier, qrCodeUrl } = request.body

            try {
                const [newAccount] = await server.db.insert(accounts).values({
                    id: randomUUID(),
                    walletId,
                    label,
                    holderName,
                    identifier,
                    qrCodeUrl,
                }).returning()
                return reply.status(201).send({ account: newAccount })
            } catch (error: any) {
                return reply.status(400).send({ message: 'Erreur création compte', error: error.message })
            }
        }
    )

    // PATCH /api/accounts/:id — modifier (ADMIN/AGENT)
    server.patch<{ Params: { id: string }; Body: any }>(
        '/:id',
        { preHandler: requireRole('ADMIN', 'AGENT') },
        async (request, reply) => {
            const { id } = request.params
            try {
                const [updated] = await server.db.update(accounts)
                    .set({ ...(request.body as any), updatedAt: new Date() })
                    .where(eq(accounts.id, id))
                    .returning()
                return reply.send({ account: updated })
            } catch (error: any) {
                return reply.status(400).send({ message: 'Erreur modification compte', error: error.message })
            }
        }
    )

    // DELETE /api/accounts/:id — désactiver (ADMIN/AGENT)
    server.delete<{ Params: { id: string } }>(
        '/:id',
        { preHandler: requireRole('ADMIN', 'AGENT') },
        async (request, reply) => {
            const { id } = request.params

            try {
                await server.db.update(accounts)
                    .set({ isActive: false, updatedAt: new Date() })
                    .where(eq(accounts.id, id))
                return reply.send({ message: 'Compte désactivé avec succès' })
            } catch (error: any) {
                return reply.status(400).send({ message: 'Erreur suppression compte', error: error.message })
            }
        }
    )

    // PATCH /api/accounts/:id/balance — ajuster solde (ADMIN)
    server.patch<{ Params: { id: string }; Body: { balanceNative: number } }>(
        '/:id/balance',
        { preHandler: requireRole('ADMIN') },
        async (request, reply) => {
            const { id } = request.params
            const { balanceNative } = request.body
            const userId = request.user!.sub

            try {
                const [updated] = await server.db.update(accounts)
                    .set({
                        balanceNative: balanceNative.toString(),
                        updatedAt: new Date()
                    })
                    .where(eq(accounts.id, id))
                    .returning()

                if (!updated) return reply.status(404).send({ message: 'Compte introuvable' })

                await writeAudit({
                    db: server.db,
                    action: 'ACCOUNT_BALANCE_ADJUSTED',
                    userId,
                    entityId: id,
                    entityType: 'Account',
                    ipAddress: request.ip,
                    payload: { newBalance: balanceNative },
                })

                return reply.send({ account: updated })
            } catch (error: any) {
                return reply.status(400).send({ message: 'Erreur ajustement solde', error: error.message })
            }
        }
    )
}

export default accountsRoutes
