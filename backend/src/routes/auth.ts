import { FastifyPluginAsync } from 'fastify'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { writeAudit } from '../utils/audit'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

const authRoutes: FastifyPluginAsync = async (server) => {

  // POST /api/auth/login
  server.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body)
    if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

    const { username, password } = body.data

    const user = await server.prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, role: true, passwordHash: true, isActive: true },
    })

    // Réponse identique si user inexistant ou mauvais mdp — anti-énumération
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false
    if (!user || !valid || !user.isActive) {
      return reply.status(401).send({ message: 'Identifiants incorrects' })
    }

    const payload = { sub: user.id, username: user.username, role: user.role }

    const accessToken = server.jwt.sign(payload, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES ?? '15m',
    })

    const refreshToken = server.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: process.env.JWT_REFRESH_EXPIRES ?? '7d' }
    )

    // Stocker le refresh token en DB
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)
    await server.prisma.refreshToken.create({
      data: { token: refreshToken, userId: user.id, expiresAt },
    })

    await writeAudit({
      prisma: server.prisma,
      action: 'AUTH_LOGIN',
      userId: user.id,
      ipAddress: request.ip,
      payload: { username: user.username },
    })

    return reply
      .setCookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth/refresh',
        maxAge: 60 * 60 * 24 * 7,
      })
      .send({ accessToken, user: { id: user.id, username: user.username, role: user.role } })
  })

  // POST /api/auth/refresh
  server.post('/refresh', async (request, reply) => {
    const refreshToken = request.cookies?.refresh_token
    if (!refreshToken) return reply.status(401).send({ message: 'Non autorisé' })

    // Vérifier que le token existe et n'est pas révoqué
    const stored = await server.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: { select: { id: true, username: true, role: true, isActive: true } } },
    })

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      return reply.status(401).send({ message: 'Session expirée' })
    }

    // Rotation : révoquer l'ancien, créer un nouveau
    await server.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    })

    const { user } = stored
    const payload = { sub: user.id, username: user.username, role: user.role }
    const newAccessToken = server.jwt.sign(payload, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES ?? '15m',
    })
    const newRefreshToken = server.jwt.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: process.env.JWT_REFRESH_EXPIRES ?? '7d' }
    )

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)
    await server.prisma.refreshToken.create({
      data: { token: newRefreshToken, userId: user.id, expiresAt },
    })

    return reply
      .setCookie('refresh_token', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth/refresh',
        maxAge: 60 * 60 * 24 * 7,
      })
      .send({ accessToken: newAccessToken })
  })

  // POST /api/auth/logout
  server.post('/logout', async (request, reply) => {
    const refreshToken = request.cookies?.refresh_token
    if (refreshToken) {
      await server.prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      })
    }
    return reply
      .clearCookie('refresh_token', { path: '/api/auth/refresh' })
      .send({ message: 'Déconnecté' })
  })
}

export default authRoutes
