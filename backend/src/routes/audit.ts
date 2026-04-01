import { FastifyPluginAsync } from 'fastify'
import { desc, count, eq } from 'drizzle-orm'
import { requireRole } from '../middleware/auth'

const auditRoutes: FastifyPluginAsync = async (server) => {
    const { auditLogs } = server.schema

    // GET /api/audit — liste des logs d'audit (Admin only)
    server.get<{ Querystring: { page?: string; limit?: string } }>(
        '/',
        { preHandler: requireRole('ADMIN') },
        async (request, reply) => {
            const page = Math.max(1, Number(request.query.page ?? 1))
            const limit = Math.min(100, Math.max(1, Number(request.query.limit ?? 50)))

            const [totalResult] = await server.db.select({ value: count() }).from(auditLogs)
            const total = Number(totalResult.value)

            const logs = await server.db.query.auditLogs.findMany({
                orderBy: [desc(auditLogs.createdAt)],
                limit,
                offset: (page - 1) * limit,
                with: {
                    user: true,
                }
            })

            return reply.send({
                logs,
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            })
        }
    )

    // GET /api/audit/summary — pulse activity
    server.get(
        '/summary',
        { preHandler: requireRole('ADMIN') },
        async (_request, reply) => {
            const recent = await server.db.query.auditLogs.findMany({
                orderBy: [desc(auditLogs.createdAt)],
                limit: 10,
                with: { user: true }
            })
            return reply.send({ recent })
        }
    )
}

export default auditRoutes
