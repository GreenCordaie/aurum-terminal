import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import QRCode from 'qrcode'
import { requireAuth, requireRole } from '../middleware/auth'
import { generateSecureToken, hashFingerprint, tokenExpiresAt } from '../utils/token'
import { writeAudit } from '../utils/audit'

const generateSchema = z.object({
  transactionId: z.string().optional(),
  customRate: z.object({
    currency: z.string(),
    buy:      z.number().positive(),
    sell:     z.number().positive(),
  }).optional(),
})

const lockSchema = z.object({
  fingerprint: z.string().min(10),
  sessionId:   z.string().min(1),
})

const tokenRoutes: FastifyPluginAsync = async (server) => {

  // POST /api/tokens/generate — staff génère un QR (avec ou sans transaction existante)
  server.post('/generate', { preHandler: requireAuth }, async (request, reply) => {
    const body = generateSchema.safeParse(request.body)
    if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

    const { transactionId, customRate } = body.data

    // Si transactionId fourni, invalider tout token actif existant
    if (transactionId) {
      const existing = await server.prisma.transactionToken.findUnique({
        where: { transactionId },
      })
      if (existing && existing.status === 'LOCKED') {
        return reply.status(409).send({ message: 'Transaction déjà verrouillée sur un appareil' })
      }
      if (existing && existing.status === 'GENERATED') {
        await server.prisma.transactionToken.update({
          where: { id: existing.id },
          data:  { status: 'EXPIRED' },
        })
      }
    }

    const token     = generateSecureToken()
    const expiresAt = tokenExpiresAt(Number(process.env.QR_TOKEN_TTL_MINUTES ?? 10))
    const url       = `${process.env.FRONTEND_URL}/t/${token}`

    await server.prisma.transactionToken.create({
      data: {
        token,
        transactionId: transactionId ?? null,
        expiresAt,
        customRate:  customRate ? (customRate as Prisma.InputJsonValue) : Prisma.DbNull,
        createdById: request.user!.sub,
      },
    })

    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 300, margin: 2,
      color: { dark: '#F0B90B', light: '#0B0E11' },
    })

    await writeAudit({
      prisma:     server.prisma,
      action:     'TOKEN_GENERATED',
      userId:     request.user!.sub,
      entityType: 'TransactionToken',
      entityId:   token,
      ipAddress:  request.ip,
      payload:    { transactionId, expiresAt, hasCustomRate: !!customRate },
    })

    return reply.send({ token, url, qrDataUrl, expiresAt })
  })

  // POST /api/tokens/:token/lock — appelé au scan du QR côté client
  server.post<{ Params: { token: string }; Body: z.infer<typeof lockSchema> }>(
    '/:token/lock',
    async (request, reply) => {
      const { token } = request.params
      const body = lockSchema.safeParse(request.body)
      if (!body.success) return reply.status(400).send({ message: 'Données invalides' })

      const { fingerprint, sessionId } = body.data

      const record = await server.prisma.transactionToken.findUnique({ where: { token } })

      if (!record) return reply.status(404).send({ message: 'Not found' })

      if (record.expiresAt < new Date()) {
        await server.prisma.transactionToken.update({
          where: { token },
          data:  { status: 'EXPIRED' },
        })
        return reply.status(410).send({ code: 'TOKEN_EXPIRED', message: 'QR Code expiré' })
      }

      if (record.status === 'CONSUMED') {
        return reply.status(410).send({ code: 'TOKEN_CONSUMED', message: 'Transaction déjà complétée' })
      }

      if (record.status === 'LOCKED') {
        const incomingHash = hashFingerprint(fingerprint)
        if (record.deviceFingerprint !== incomingHash) {
          await writeAudit({
            prisma:     server.prisma,
            action:     'TOKEN_LOCK_REJECTED_WRONG_DEVICE',
            entityType: 'TransactionToken',
            entityId:   token,
            ipAddress:  request.ip,
          })
          return reply.status(403).send({ code: 'WRONG_DEVICE', message: 'Not found' })
        }
        // Même appareil — retourner les taux
        return reply.send(await buildLockResponse(server, record))
      }

      // Verrouiller sur cet appareil
      const fingerprintHash = hashFingerprint(fingerprint)
      await server.prisma.transactionToken.update({
        where: { token },
        data:  {
          status:           'LOCKED',
          deviceFingerprint: fingerprintHash,
          ipAddress:         request.ip,
          sessionId,
          lockedAt:          new Date(),
        },
      })

      await writeAudit({
        prisma:     server.prisma,
        action:     'TOKEN_LOCKED',
        entityType: 'TransactionToken',
        entityId:   token,
        ipAddress:  request.ip,
        payload:    { fingerprintHash, sessionId },
      })

      return reply.send(await buildLockResponse(server, record))
    }
  )

  // GET /api/tokens/:token/validate
  server.get<{ Params: { token: string }; Querystring: { fingerprint: string; sessionId: string } }>(
    '/:token/validate',
    async (request, reply) => {
      const { token } = request.params
      const { fingerprint, sessionId } = request.query

      const record = await server.prisma.transactionToken.findUnique({ where: { token } })
      if (!record || record.status === 'EXPIRED' || record.status === 'CONSUMED') {
        return reply.status(404).send({ message: 'Not found' })
      }
      if (record.expiresAt < new Date()) {
        return reply.status(410).send({ message: 'Expiré' })
      }
      if (record.status === 'LOCKED') {
        const hash = hashFingerprint(fingerprint)
        if (record.deviceFingerprint !== hash || record.sessionId !== sessionId) {
          return reply.status(403).send({ message: 'Not found' })
        }
      }
      return reply.send({ valid: true, status: record.status })
    }
  )

  // POST /api/tokens/:token/consume — finalisé par workflow.submit, pas appelé directement
  server.post<{ Params: { token: string }; Body: { fingerprint: string; sessionId: string } }>(
    '/:token/consume',
    async (request, reply) => {
      const { token } = request.params
      const { fingerprint, sessionId } = request.body

      const record = await server.prisma.transactionToken.findUnique({ where: { token } })
      if (!record || record.status !== 'LOCKED') {
        return reply.status(404).send({ message: 'Not found' })
      }
      if (record.expiresAt < new Date()) {
        return reply.status(410).send({ message: 'Expiré' })
      }
      const hash = hashFingerprint(fingerprint)
      if (record.deviceFingerprint !== hash || record.sessionId !== sessionId) {
        return reply.status(403).send({ message: 'Not found' })
      }

      await server.prisma.transactionToken.update({
        where: { token },
        data:  { status: 'CONSUMED', consumedAt: new Date() },
      })

      await writeAudit({
        prisma:     server.prisma,
        action:     'TOKEN_CONSUMED',
        entityType: 'TransactionToken',
        entityId:   token,
        ipAddress:  request.ip,
        payload:    { transactionId: record.transactionId },
      })

      return reply.send({ success: true })
    }
  )

  // POST /api/tokens/cleanup-expired — ADMIN uniquement
  server.post('/cleanup-expired', { preHandler: requireRole('ADMIN') }, async (_request, reply) => {
    const result = await server.prisma.transactionToken.updateMany({
      where: { status: 'GENERATED', expiresAt: { lt: new Date() } },
      data:  { status: 'EXPIRED' },
    })
    return reply.send({ expired: result.count })
  })
}

// ─── Helper : construit la réponse lock avec taux du jour ──────────────────
async function buildLockResponse(
  server: Parameters<FastifyPluginAsync>[0],
  record: { customRate: unknown },
) {
  // Taux du jour depuis la DB
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const rateRows = await server.prisma.exchangeRate.findMany({
    where: { validDate: startOfDay },
    select: { currency: true, buyRate: true, sellRate: true },
  })

  const rates = rateRows.length > 0
    ? Object.fromEntries(
        rateRows.map(r => [r.currency, { buy: Number(r.buyRate), sell: Number(r.sellRate) }])
      )
    : null // frontend tombe sur MOCK_RATES

  return { rates, customRate: record.customRate ?? null }
}

export default tokenRoutes
