import { FastifyRequest, FastifyReply } from 'fastify'
import { UserRole } from '@prisma/client'
import { JwtPayload } from '../types'

// Vérifie le JWT — renvoie 404 (pas 401) pour ne rien révéler
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    const payload = await request.jwtVerify<JwtPayload>()
    request.user = payload
  } catch {
    return reply.status(404).send({ message: 'Not found' })
  }
}

// Factory pour restriction par rôle
export function requireRole(...roles: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await requireAuth(request, reply)
    if (!request.user || !roles.includes(request.user.role)) {
      return reply.status(404).send({ message: 'Not found' })
    }
  }
}
