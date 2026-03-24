import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { TransactionType, NetworkType, WalletType } from '@prisma/client'
import { hashFingerprint, generateReference } from '../utils/token'
import { writeAudit } from '../utils/audit'
import { calcAmountDzd, decimalToString } from '../utils/decimal'
import Decimal from 'decimal.js'

// ─── Devise par type de wallet ────────────────────────────────────────────────
const WALLET_CURRENCY: Record<string, string> = {
  ESPECE_USD:   'USD',
  ESPECE_EUR:   'EUR',
  ESPECE_CAD:   'CAD',
  EUR_VIREMENT: 'EUR',
  REDOTPAY:     'USD',
  BINANCE:      'USDT',
}

// ─── Méthode → NetworkType ────────────────────────────────────────────────────
const METHOD_NETWORK: Partial<Record<string, NetworkType>> = {
  INTERNAL: 'INTERNAL',
  BEP20:    'BEP20',
  TRC20:    'TRC20',
}

const submitSchema = z.object({
  token:       z.string().min(10),
  fingerprint: z.string().min(10),
  sessionId:   z.string().min(1),
  operation:   z.enum(['ACHAT', 'VENTE']),
  walletType:  z.nativeEnum(WalletType),
  method:      z.enum(['INTERNAL', 'BEP20', 'TRC20']).optional(),
  montant:     z.string().regex(/^\d+(\.\d{0,8})?$/, 'Montant invalide'),
  client: z.object({
    nom:           z.string().min(1),
    prenom:        z.string().min(1),
    telephone:     z.string().min(6),
    iban:          z.string().optional(),
    adresseWallet: z.string().optional(),
  }),
})

const workflowRoutes: FastifyPluginAsync = async (server) => {

  // POST /api/workflow/submit — soumission du wizard client QR
  server.post('/submit', async (request, reply) => {
    const body = submitSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ message: 'Données invalides', errors: body.error.flatten() })
    }

    const { token, fingerprint, sessionId, operation, walletType, method, montant, client } = body.data

    // 1. Vérifier le token
    const tokenRecord = await server.prisma.transactionToken.findUnique({ where: { token } })

    if (!tokenRecord || tokenRecord.status === 'CONSUMED' || tokenRecord.status === 'EXPIRED') {
      return reply.status(404).send({ message: 'Not found' })
    }
    if (tokenRecord.expiresAt < new Date()) {
      return reply.status(410).send({ code: 'TOKEN_EXPIRED', message: 'QR Code expiré' })
    }
    if (tokenRecord.status !== 'LOCKED') {
      return reply.status(409).send({ message: 'Token non verrouillé — scannez d\'abord le QR' })
    }

    // 2. Vérifier le device
    const hash = hashFingerprint(fingerprint)
    if (tokenRecord.deviceFingerprint !== hash || tokenRecord.sessionId !== sessionId) {
      return reply.status(403).send({ code: 'WRONG_DEVICE', message: 'Not found' })
    }

    // 3. Déterminer le taux applicable
    const currency = WALLET_CURRENCY[walletType]
    let rateApplied: Decimal

    const customRate = tokenRecord.customRate as { currency?: string; buy?: number; sell?: number } | null

    if (customRate && customRate.currency === currency) {
      const raw = operation === 'ACHAT' ? customRate.sell : customRate.buy
      rateApplied = new Decimal(raw ?? 0)
    } else {
      const startOfDay = new Date()
      startOfDay.setHours(0, 0, 0, 0)

      const rateRow = await server.prisma.exchangeRate.findUnique({
        where: { currency_validDate: { currency, validDate: startOfDay } },
      })
      if (!rateRow) {
        return reply.status(422).send({ message: `Aucun taux disponible pour ${currency} aujourd'hui` })
      }
      rateApplied = new Decimal(
        operation === 'ACHAT' ? rateRow.sellRate.toString() : rateRow.buyRate.toString()
      )
    }

    const amountNative = new Decimal(montant)
    const amountDzd    = calcAmountDzd(amountNative, rateApplied)

    // 4. Upsert client par téléphone
    const fullName = `${client.prenom} ${client.nom}`
    const dbClient = await server.prisma.client.upsert({
      where:  { phone: client.telephone },
      update: { fullName },
      create: { fullName, phone: client.telephone },
    })

    // 5. Récupérer le compte du wallet (pour lier la transaction)
    const wallet = await server.prisma.wallet.findUnique({
      where:   { type: walletType },
      include: { accounts: { where: { isActive: true }, take: 1 } },
    })
    const account = wallet?.accounts[0] ?? null

    // 6. createdById — agent qui a généré le token (fallback: premier admin)
    let createdById = tokenRecord.createdById
    if (!createdById) {
      const admin = await server.prisma.user.findFirst({ where: { role: 'ADMIN', isActive: true } })
      createdById = admin?.id ?? null
    }
    if (!createdById) {
      return reply.status(500).send({ message: 'Aucun agent disponible' })
    }

    // 7. Numéro de file d'attente
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0)
    const todayCount = await server.prisma.order.count({ where: { createdAt: { gte: startOfDay } } })
    const queueNumber = `A-${String(todayCount + 1).padStart(3, '0')}`

    const txRef  = generateReference('TXN')
    const ordRef = generateReference('ORD')
    const txType: TransactionType = operation === 'ACHAT' ? 'ACHAT' : 'VENTE'
    const network = method ? (METHOD_NETWORK[method] ?? null) : null

    // 8. Transaction atomique : créer tx + order + consommer le token
    await server.prisma.$transaction(async (tx) => {
      // Créer la transaction financière
      const newTx = await tx.transaction.create({
        data: {
          reference:       txRef,
          type:            txType,
          status:          'PENDING',
          clientId:        dbClient.id,
          fromAccountId:   operation === 'VENTE' ? (account?.id ?? null) : null,
          toAccountId:     operation === 'ACHAT' ? (account?.id ?? null) : null,
          createdById,
          amountNative:    decimalToString(amountNative),
          currency,
          rateApplied:     decimalToString(rateApplied),
          amountDzd:       decimalToString(amountDzd),
          amountRemaining: decimalToString(amountDzd),
          network,
          recipientAddress: operation === 'VENTE'
            ? (client.adresseWallet ?? client.iban ?? null)
            : null,
        },
      })

      // Lier le token à la transaction + consommer
      await tx.transactionToken.update({
        where: { token },
        data:  { status: 'CONSUMED', consumedAt: new Date(), transactionId: newTx.id },
      })

      // Créer l'ordre de traitement
      await tx.order.create({
        data: {
          reference:    ordRef,
          status:       'PENDING',
          transactionId: newTx.id,
          clientId:     dbClient.id,
          createdById,
        },
      })
    })

    await writeAudit({
      prisma:     server.prisma,
      action:     'WORKFLOW_SUBMITTED',
      entityType: 'Order',
      ipAddress:  request.ip,
      payload:    {
        token, txRef, ordRef, queueNumber, operation,
        walletType, currency, montant, clientId: dbClient.id,
      },
    })

    return reply.send({
      queueNumber,
      orderRef:    ordRef,
      orderStatus: 'PENDING' as const,
    })
  })
}

export default workflowRoutes
