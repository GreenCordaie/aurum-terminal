# AGENT 5 — Phase 3 : SSE Broker + Bot Telegram + Workflow Temps Réel

## Contexte
Projet : Aurum Terminal
Repo : `C:\Users\PC\Documents\aurum-terminal`
Stack : Fastify 4 + Grammy (Telegram) + Next.js 15 + TypeScript

## Règles
- NE JAMAIS modifier le design frontend
- Decimal.js pour montants
- writeAudit() sur toutes les mutations
- Variables d'environnement pour tous les secrets Telegram

## PARTIE A — Backend SSE

### Tâche A1 : Plugin SSE

**Créer :** `backend/src/plugins/sse.ts`

```typescript
import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'

interface SSEClient {
  userId: string
  reply: any // FastifyReply
}

declare module 'fastify' {
  interface FastifyInstance {
    sse: {
      broadcast: (event: string, data: unknown) => void
      send: (userId: string, event: string, data: unknown) => void
      addClient: (client: SSEClient) => void
      removeClient: (userId: string) => void
    }
  }
}

const ssePlugin: FastifyPluginAsync = async (server) => {
  const clients = new Map<string, SSEClient>()

  const broadcast = (event: string, data: unknown) => {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    clients.forEach(client => {
      try { client.reply.raw.write(message) } catch {}
    })
  }

  const send = (userId: string, event: string, data: unknown) => {
    const client = clients.get(userId)
    if (client) {
      const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
      try { client.reply.raw.write(message) } catch {}
    }
  }

  const addClient = (client: SSEClient) => {
    clients.set(client.userId, client)
  }

  const removeClient = (userId: string) => {
    clients.delete(userId)
  }

  server.decorate('sse', { broadcast, send, addClient, removeClient })
}

export default fp(ssePlugin)
```

Enregistrer dans `backend/src/server.ts` :
```typescript
import ssePlugin from './plugins/sse'
// Après fastifyHelmet, avant les routes :
await server.register(ssePlugin)
```

### Tâche A2 : Route SSE

**Créer :** `backend/src/routes/sse.ts`

```typescript
import { FastifyPluginAsync } from 'fastify'
import { requireAuth } from '../middleware/auth'

const sseRoutes: FastifyPluginAsync = async (server) => {
  server.get(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const userId = request.user!.sub

      // Headers SSE
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': process.env.FRONTEND_URL ?? 'http://localhost:3000',
        'Access-Control-Allow-Credentials': 'true',
      })

      // Message initial de connexion
      reply.raw.write(`event: connected\ndata: ${JSON.stringify({ userId })}\n\n`)

      // Enregistrer le client
      server.sse.addClient({ userId, reply })

      // Heartbeat toutes les 30s
      const heartbeat = setInterval(() => {
        try {
          reply.raw.write(`: heartbeat\n\n`)
        } catch {
          clearInterval(heartbeat)
        }
      }, 30000)

      // Nettoyage à la déconnexion
      request.raw.on('close', () => {
        clearInterval(heartbeat)
        server.sse.removeClient(userId)
      })

      // Garder la connexion ouverte
      await new Promise(() => {})
    }
  )
}

export default sseRoutes
```

Enregistrer dans `server.ts` :
```typescript
import sseRoutes from './routes/sse'
server.register(sseRoutes, { prefix: '/api/sse' })
```

### Tâche A3 : Intégrer SSE dans les routes orders

**Modifier :** `backend/src/routes/orders.ts`

Dans `PATCH /:id/status`, après la mise à jour DB, ajouter :
```typescript
// Broadcast SSE selon le nouveau statut
server.sse.broadcast('order:status_changed', {
  orderId: order.id,
  reference: order.reference,
  status,
  assignedToId: order.assignedToId,
})

if (status === 'COMPLETED') {
  server.sse.broadcast('order:completed', { orderId: order.id, reference: order.reference })
}
```

Dans `POST /` (création d'ordre), après la création :
```typescript
server.sse.broadcast('order:created', {
  orderId: result.id,
  reference: result.reference,
  status: 'PENDING',
})
// Notifier Telegram
await server.telegram.notifyNewOrder(result)
```

## PARTIE B — Bot Telegram (Grammy)

### Tâche B1 : Plugin Telegram

**Créer :** `backend/src/plugins/telegram.ts`

```typescript
import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import { Bot, InlineKeyboard } from 'grammy'
import Decimal from 'decimal.js'

declare module 'fastify' {
  interface FastifyInstance {
    telegram: {
      notifyNewOrder: (order: any) => Promise<void>
      notifyAssigned: (order: any) => Promise<void>
      sendValidationCode: (telegramUserId: string, code: string, orderRef: string) => Promise<void>
      notifyCompleted: (order: any) => Promise<void>
      notifyRejected: (order: any) => Promise<void>
    }
  }
}

const telegramPlugin: FastifyPluginAsync = async (server) => {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const groupChatId = process.env.TELEGRAM_GROUP_CHAT_ID

  // Si pas de token configuré, créer des no-ops
  if (!token || !groupChatId) {
    server.log.warn('Telegram bot non configuré (TELEGRAM_BOT_TOKEN ou TELEGRAM_GROUP_CHAT_ID manquant)')
    server.decorate('telegram', {
      notifyNewOrder: async () => {},
      notifyAssigned: async () => {},
      sendValidationCode: async () => {},
      notifyCompleted: async () => {},
      notifyRejected: async () => {},
    })
    return
  }

  const bot = new Bot(token)

  // Format montant pour affichage
  const fmt = (val: string) => new Decimal(val).toFormat(2)

  // Commande /start
  bot.command('start', ctx => ctx.reply('🏦 Aurum Terminal Bot — Système de traitement des ordres'))

  // Commande /valider [code]
  bot.command('valider', async (ctx) => {
    const code = ctx.message?.text.split(' ')[1]
    if (!code) return ctx.reply('Usage: /valider [code]')

    const order = await server.prisma.order.findFirst({
      where: { validationCode: code, status: 'PROCESSING' },
      include: { transaction: true, client: true },
    })

    if (!order) return ctx.reply('❌ Code invalide ou ordre déjà traité.')

    await server.prisma.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED' },
    })
    await server.prisma.transaction.update({
      where: { id: order.transactionId },
      data: { status: 'COMPLETED' },
    })

    server.sse.broadcast('order:completed', { orderId: order.id, reference: order.reference })
    await ctx.reply(`✅ Ordre ${order.reference} validé avec succès.`)
  })

  // Commande /rejeter [code] [raison]
  bot.command('rejeter', async (ctx) => {
    const parts = ctx.message?.text.split(' ')
    const code = parts?.[1]
    const reason = parts?.slice(2).join(' ') || 'Rejeté par le traiteur'

    if (!code) return ctx.reply('Usage: /rejeter [code] [raison]')

    const order = await server.prisma.order.findFirst({
      where: { validationCode: code, status: { in: ['PROCESSING', 'ASSIGNED'] } },
    })

    if (!order) return ctx.reply('❌ Code invalide ou ordre déjà traité.')

    await server.prisma.order.update({
      where: { id: order.id },
      data: { status: 'REJECTED', rejectionReason: reason },
    })
    await server.prisma.transaction.update({
      where: { id: order.transactionId },
      data: { status: 'CANCELLED' },
    })

    server.sse.broadcast('order:rejected', { orderId: order.id, reference: order.reference, reason })
    await ctx.reply(`❌ Ordre ${order.reference} rejeté. Raison: ${reason}`)
  })

  // Notifications

  const notifyNewOrder = async (order: any) => {
    try {
      const tx = order.transaction
      const client = order.client
      const typeLabel = tx.type === 'VENTE' ? 'ACHAT (client)' : 'VENTE (client)'

      const keyboard = new InlineKeyboard()
        .text('✅ Prendre en charge', `assign:${order.id}`)
        .text('❌ Rejeter', `reject:${order.id}`)

      await bot.api.sendMessage(groupChatId!, [
        `🔔 *Nouvel ordre* #${order.reference}`,
        `Type: ${typeLabel}`,
        `Montant: ${fmt(tx.amountNative)} ${tx.currency} → ${fmt(tx.amountDzd)} DZD`,
        `Taux: ${fmt(tx.rateApplied)}`,
        client ? `Client: ${client.fullName}${client.phone ? ` (${client.phone})` : ''}` : '',
      ].filter(Boolean).join('\n'), {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      })
    } catch (err) {
      server.log.error('Erreur notification Telegram:', err)
    }
  }

  const notifyAssigned = async (order: any) => {
    try {
      await bot.api.sendMessage(groupChatId!, `👤 Ordre ${order.reference} pris en charge.`)
    } catch {}
  }

  const sendValidationCode = async (telegramUserId: string, code: string, orderRef: string) => {
    try {
      await bot.api.sendMessage(telegramUserId, [
        `🔐 *Code de validation* pour l'ordre ${orderRef}`,
        `Code: \`${code}\``,
        `Utilisez /valider ${code} pour confirmer`,
      ].join('\n'), { parse_mode: 'Markdown' })
    } catch {}
  }

  const notifyCompleted = async (order: any) => {
    try {
      await bot.api.sendMessage(groupChatId!, `✅ Ordre ${order.reference} complété.`)
    } catch {}
  }

  const notifyRejected = async (order: any) => {
    try {
      await bot.api.sendMessage(groupChatId!, `❌ Ordre ${order.reference} rejeté. Raison: ${order.rejectionReason || 'Non précisée'}`)
    } catch {}
  }

  // Callback queries (boutons inline Telegram)
  bot.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data
    if (data.startsWith('assign:')) {
      const orderId = data.replace('assign:', '')
      // Marquer comme ASSIGNED (sans userId Telegram pour l'instant)
      await server.prisma.order.update({
        where: { id: orderId, status: 'PENDING' },
        data: { status: 'ASSIGNED', assignedAt: new Date() },
      }).catch(() => null)
      server.sse.broadcast('order:status_changed', { orderId, status: 'ASSIGNED' })
      await ctx.answerCallbackQuery('Ordre pris en charge ✅')
    }
  })

  // Démarrer le bot en mode long polling
  bot.start().catch(err => server.log.error('Erreur démarrage bot Telegram:', err))

  server.decorate('telegram', { notifyNewOrder, notifyAssigned, sendValidationCode, notifyCompleted, notifyRejected })

  // Arrêt propre
  server.addHook('onClose', async () => {
    await bot.stop()
  })
}

export default fp(telegramPlugin)
```

Enregistrer dans `server.ts` :
```typescript
import telegramPlugin from './plugins/telegram'
// Après ssePlugin, avant les routes :
await server.register(telegramPlugin)
```

### Tâche B2 : Générer code de validation dans orders.ts

Dans `PATCH /:id/status`, quand le statut passe à `PROCESSING` :
```typescript
if (status === 'PROCESSING') {
  // Générer code 6 chiffres
  const code = String(Math.floor(100000 + Math.random() * 900000))
  updateData.validationCode = code
  updateData.processedAt = new Date()

  // Après l'update, envoyer le code via Telegram
  // Note: on envoie au groupe car on n'a pas le Telegram ID du traiteur
  // Le traiteur utilisera /valider [code] depuis le groupe
  await server.telegram.sendValidationCode(
    process.env.TELEGRAM_GROUP_CHAT_ID!,
    code,
    order.reference
  )
}
```

## PARTIE C — Frontend SSE Hook

### Tâche C1 : Hook useSSE

**Créer :** `frontend/src/lib/useSSE.ts`

```typescript
'use client'
import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../store/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export function useSSE() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!token) return

    // Connexion SSE avec le token dans l'URL (EventSource ne supporte pas les headers)
    const es = new EventSource(`${API_URL}/api/sse?token=${token}`, {
      withCredentials: true,
    })

    es.addEventListener('order:created', () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
    })

    es.addEventListener('order:status_changed', (e: MessageEvent) => {
      const data = JSON.parse(e.data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['order', data.orderId] })
    })

    es.addEventListener('order:completed', () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
    })

    es.addEventListener('order:rejected', () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    })

    esRef.current = es

    return () => {
      es.close()
      esRef.current = null
    }
  }, [token, queryClient])
}
```

Note : Le backend SSE doit accepter le token en query param aussi. Modifier `backend/src/routes/sse.ts` pour lire `?token=` si le header Authorization est absent (pour EventSource browser).

**Modifier le middleware backend SSE** pour accepter le token en query param :
```typescript
// Dans la route GET /api/sse
// Si request.headers.authorization est absent, lire ?token=
const tokenFromQuery = (request.query as any).token
if (tokenFromQuery && !request.headers.authorization) {
  request.headers.authorization = `Bearer ${tokenFromQuery}`
}
// Puis appeler requireAuth normalement
```

### Tâche C2 : Intégrer useSSE dans le layout desktop

**Modifier :** `frontend/src/app/desktop/layout.tsx`

Lire d'abord le fichier. Ajouter un composant `SSEProvider` :
```typescript
'use client'
import { useSSE } from '../../lib/useSSE'

function SSEProvider() {
  useSSE()
  return null
}

// Dans le layout, ajouter <SSEProvider /> à l'intérieur du QueryClientProvider
```

## Variables d'environnement à ajouter dans .env.example
```bash
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
TELEGRAM_GROUP_CHAT_ID=-100xxxxxxxxxx  # ID du groupe Telegram (négatif pour les groupes)
```

## Packages à vérifier
- Grammy est déjà dans `backend/package.json` — vérifier qu'il est bien installé
- Si pas installé : `cd backend && npm install grammy`
- `fastify-plugin` doit être installé : `npm install fastify-plugin`
