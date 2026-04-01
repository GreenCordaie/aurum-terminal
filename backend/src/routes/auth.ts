import { FastifyPluginAsync } from 'fastify'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { eq, and, gt } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { writeAudit } from '../utils/audit'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

const authRoutes: FastifyPluginAsync = async (server) => {
  const { users, refreshTokens } = server.schema

  // POST /api/auth/login
  server.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body)
    if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

    const { username, password } = body.data

    const user = await server.db.query.users.findFirst({
      where: eq(users.username, username),
    })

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

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await server.db.insert(refreshTokens).values({
      id: randomUUID(), // Assuming text ID, using UUID for new records
      token: refreshToken,
      userId: user.id,
      expiresAt,
    })

    await writeAudit({
      db: server.db,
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
      .setCookie('access_token', accessToken, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 15 * 60,
      })
      .send({ accessToken, user: { id: user.id, username: user.username, role: user.role } })
  })

  // POST /api/auth/refresh
  server.post('/refresh', async (request, reply) => {
    const refreshToken = request.cookies?.refresh_token
    if (!refreshToken) return reply.status(401).send({ message: 'Non autorisé' })

    const stored = await server.db.query.refreshTokens.findFirst({
      where: eq(refreshTokens.token, refreshToken),
      with: {
        user: true
      }
    })

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
      return reply.status(401).send({ message: 'Session expirée' })
    }

    await server.db.update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, stored.id))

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

    await server.db.insert(refreshTokens).values({
      id: randomUUID(),
      token: newRefreshToken,
      userId: user.id,
      expiresAt,
    })

    return reply
      .setCookie('refresh_token', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth/refresh',
        maxAge: 60 * 60 * 24 * 7,
      })
      .setCookie('access_token', newAccessToken, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 15 * 60,
      })
      .send({ accessToken: newAccessToken })
  })

  // POST /api/auth/logout
  server.post('/logout', async (request, reply) => {
    const refreshToken = request.cookies?.refresh_token
    if (refreshToken) {
      await server.db.update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.token, refreshToken))
    }
    return reply
      .clearCookie('refresh_token', { path: '/api/auth/refresh' })
      .clearCookie('access_token', { path: '/' })
      .send({ message: 'Déconnecté' })
  })
}

export default authRoutes
