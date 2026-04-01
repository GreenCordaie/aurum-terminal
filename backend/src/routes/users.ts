import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { eq, asc, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const createUserSchema = z.object({
  username: z.string().min(3).max(32),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'AGENT', 'TRAITEUR']).default('AGENT'),
})

const patchUserSchema = z.object({
  role: z.enum(['ADMIN', 'AGENT', 'TRAITEUR']).optional(),
  isActive: z.boolean().optional(),
  email: z.string().email().optional(),
})

const usersRoutes: FastifyPluginAsync = async (server) => {
  const { users, transactions, orders, auditLogs } = server.schema

  // GET /api/users — liste du staff
  server.get('/', { preHandler: requireRole('ADMIN') }, async (_request, reply) => {
    // Aggregations in Drizzle
    const staff = await server.db.select({
      id: users.id,
      username: users.username,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      // Manual counts for relations
      transactionsCount: sql<number>`(SELECT count(*) FROM transactions WHERE created_by_id = ${users.id})`.mapWith(Number),
      ordersCount: sql<number>`(SELECT count(*) FROM orders WHERE created_by_id = ${users.id})`.mapWith(Number),
      auditCount: sql<number>`(SELECT count(*) FROM audit_logs WHERE user_id = ${users.id})`.mapWith(Number),
    })
      .from(users)
      .orderBy(asc(users.createdAt))

    const formatted = staff.map(u => ({
      ...u,
      _count: {
        transactionsCreated: u.transactionsCount,
        ordersCreated: u.ordersCount,
        auditLogs: u.auditCount,
      }
    }))

    return reply.send({ users: formatted })
  })

  // GET /api/users/me — profil connecte
  server.get('/me', { preHandler: requireRole('ADMIN', 'AGENT', 'TRAITEUR') }, async (request, reply) => {
    const user = await server.db.query.users.findFirst({
      where: eq(users.id, request.user!.sub),
    })
    if (!user) return reply.status(404).send({ message: 'Not found' })

    const { passwordHash, ...safeUser } = user
    return reply.send({ user: safeUser })
  })

  // POST /api/users — creer staff
  server.post('/', { preHandler: requireRole('ADMIN') }, async (request, reply) => {
    const body = createUserSchema.safeParse(request.body)
    if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

    const { username, email, password, role } = body.data
    const passwordHash = await bcrypt.hash(password, 12)

    try {
      const [user] = await server.db.insert(users).values({
        id: randomUUID(),
        username,
        email,
        passwordHash,
        role: role as any,
      }).returning({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt
      })

      await writeAudit({
        db: server.db,
        action: 'USER_CREATED',
        userId: request.user!.sub,
        entityType: 'User',
        entityId: user.id,
        ipAddress: request.ip,
        payload: { username, role },
      })

      return reply.status(201).send({ user })
    } catch (err: any) {
      if (err.code === '23505') { // Postgres Unique Violation
        return reply.status(409).send({ message: 'Nom d\'utilisateur ou email déjà utilisé' })
      }
      throw err
    }
  })

  // PATCH /api/users/:id — modifier staff
  server.patch<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireRole('ADMIN') },
    async (request, reply) => {
      const body = patchUserSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

      if (request.params.id === request.user!.sub && body.data.isActive === false) {
        return reply.status(400).send({ message: 'Vous ne pouvez pas vous désactiver vous-même' })
      }

      const [user] = await server.db.update(users)
        .set({ ...body.data, updatedAt: new Date() })
        .where(eq(users.id, request.params.id))
        .returning({
          id: users.id,
          username: users.username,
          email: users.email,
          role: users.role,
          isActive: users.isActive
        })

      if (!user) return reply.status(404).send({ message: 'Not found' })

      await writeAudit({
        db: server.db,
        action: 'USER_UPDATED',
        userId: request.user!.sub,
        entityType: 'User',
        entityId: user.id,
        ipAddress: request.ip,
        payload: body.data,
      })

      return reply.send({ user })
    }
  )
}

export default usersRoutes
