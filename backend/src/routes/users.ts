import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { UserRole } from '@prisma/client'
import { requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'

const createUserSchema = z.object({
  username: z.string().min(3).max(32),
  email:    z.string().email(),
  password: z.string().min(8),
  role:     z.nativeEnum(UserRole).default('AGENT'),
})

const patchUserSchema = z.object({
  role:     z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
  email:    z.string().email().optional(),
})

const usersRoutes: FastifyPluginAsync = async (server) => {

  // GET /api/users — liste du staff (ADMIN uniquement)
  server.get('/', { preHandler: requireRole('ADMIN') }, async (_request, reply) => {
    const users = await server.prisma.user.findMany({
      select: {
        id: true, username: true, email: true, role: true,
        isActive: true, createdAt: true, updatedAt: true,
        _count: {
          select: {
            transactionsCreated: true,
            ordersCreated:        true,
            auditLogs:            true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    })
    return reply.send({ users })
  })

  // GET /api/users/me — profil de l'utilisateur connecté
  server.get('/me', { preHandler: requireRole('ADMIN', 'AGENT', 'TRAITEUR') }, async (request, reply) => {
    const user = await server.prisma.user.findUnique({
      where:  { id: request.user!.sub },
      select: { id: true, username: true, email: true, role: true, isActive: true, createdAt: true },
    })
    if (!user) return reply.status(404).send({ message: 'Not found' })
    return reply.send({ user })
  })

  // POST /api/users — créer un utilisateur staff (ADMIN uniquement)
  server.post('/', { preHandler: requireRole('ADMIN') }, async (request, reply) => {
    const body = createUserSchema.safeParse(request.body)
    if (!body.success) return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })

    const { username, email, password, role } = body.data
    const passwordHash = await bcrypt.hash(password, 12)

    const user = await server.prisma.user.create({
      data:   { username, email, passwordHash, role },
      select: { id: true, username: true, email: true, role: true, createdAt: true },
    }).catch((err: { code?: string }) => {
      if (err.code === 'P2002') return null
      throw err
    })

    if (!user) return reply.status(409).send({ message: 'Nom d\'utilisateur ou email déjà utilisé' })

    await writeAudit({
      prisma:     server.prisma,
      action:     'USER_CREATED',
      userId:     request.user!.sub,
      entityType: 'User',
      entityId:   user.id,
      ipAddress:  request.ip,
      payload:    { username, role },
    })

    return reply.status(201).send({ user })
  })

  // PATCH /api/users/:id — modifier rôle ou statut (ADMIN uniquement)
  server.patch<{ Params: { id: string } }>(
    '/:id',
    { preHandler: requireRole('ADMIN') },
    async (request, reply) => {
      const body = patchUserSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

      // Empêcher l'admin de se désactiver lui-même
      if (request.params.id === request.user!.sub && body.data.isActive === false) {
        return reply.status(400).send({ message: 'Vous ne pouvez pas vous désactiver vous-même' })
      }

      const user = await server.prisma.user.update({
        where:  { id: request.params.id },
        data:   body.data,
        select: { id: true, username: true, email: true, role: true, isActive: true },
      }).catch(() => null)

      if (!user) return reply.status(404).send({ message: 'Not found' })

      await writeAudit({
        prisma:     server.prisma,
        action:     'USER_UPDATED',
        userId:     request.user!.sub,
        entityType: 'User',
        entityId:   user.id,
        ipAddress:  request.ip,
        payload:    body.data,
      })

      return reply.send({ user })
    }
  )
}

export default usersRoutes
