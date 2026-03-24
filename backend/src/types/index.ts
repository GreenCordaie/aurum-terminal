import { UserRole } from '@prisma/client'

// ─── JWT Payload ──────────────────────────────────────────────────────────────
export interface JwtPayload {
  sub:      string
  username: string
  role:     UserRole
  iat?:     number
  exp?:     number
}

// ─── Augmentation @fastify/jwt (v8+) — typage de request.user ────────────────
// payload couvre à la fois les access tokens et les refresh tokens
type RefreshPayload = { sub: string; type: 'refresh' }

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtPayload | RefreshPayload
    user:    JwtPayload
  }
}
