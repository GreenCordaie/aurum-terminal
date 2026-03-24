# CLAUDE.md — Backend (Fastify + Prisma)

## Stack

| Outil | Version | Rôle |
|---|---|---|
| Fastify | 4.28 | HTTP server |
| Prisma | 5.22 | ORM PostgreSQL |
| @fastify/jwt | — | Access tokens (15m) |
| @fastify/cookie | — | Refresh tokens HttpOnly (7j) |
| bcryptjs | — | Hash passwords |
| QRCode | 1.5 | Génération PNG base64 |
| Zod | — | Validation des inputs |
| Decimal.js | — | Arithmétique financière |

---

## Structure

```
src/
├── server.ts          Fastify instance, plugins, route registration
├── middleware/
│   └── auth.ts        requireAuth + requireRole decorateurs
├── plugins/
│   └── prisma.ts      Prisma client attaché à fastify.prisma
├── routes/
│   ├── auth.ts        /api/auth/* (login, refresh, logout)
│   ├── tokens.ts      /api/tokens/* (generate, lock, validate, consume)
│   └── [à créer]      /api/orders, /api/clients, /api/rates, /api/wallets...
├── types/
│   └── index.ts       JwtPayload, UserRole, interfaces partagées
└── utils/
    ├── audit.ts       writeAudit() — immutable, silent-fail
    ├── decimal.ts     toDecimal, calcAmountDzd, calcRemaining
    └── token.ts       generateSecureToken, hashFingerprint, generateReference
```

---

## Pattern pour ajouter une route

```typescript
// src/routes/orders.ts
import { FastifyInstance } from 'fastify'
import { requireAuth, requireRole } from '../middleware/auth'
import { writeAudit } from '../utils/audit'
import { z } from 'zod'

export async function ordersRoutes(fastify: FastifyInstance) {

  // GET — liste (ADMIN + AGENT)
  fastify.get('/api/orders', {
    preHandler: requireAuth(fastify),
  }, async (request, reply) => {
    const orders = await fastify.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    return reply.send(orders)
  })

  // POST — créer (AGENT minimum)
  fastify.post('/api/orders', {
    preHandler: requireRole(fastify, ['ADMIN', 'AGENT']),
  }, async (request, reply) => {
    const body = z.object({
      clientId: z.string().uuid(),
      type: z.enum(['ACHAT', 'VENTE']),
      currency: z.string(),
      amountNative: z.string(), // Decimal string
    }).parse(request.body)

    const order = await fastify.prisma.order.create({ data: { ...body } })

    await writeAudit({
      prisma: fastify.prisma,
      action: 'ORDER_CREATED',
      userId: (request.user as any).sub,
      entityType: 'Order',
      entityId: order.id,
      payload: body,
      ipAddress: request.ip,
    })

    return reply.status(201).send(order)
  })
}
```

Enregistrer dans `server.ts` :
```typescript
import { ordersRoutes } from './routes/orders'
await fastify.register(ordersRoutes)
```

---

## Endpoints existants

| Route | Méthode | Auth | Description |
|---|---|---|---|
| `/api/auth/login` | POST | Aucune | Login username/password |
| `/api/auth/refresh` | POST | Cookie HttpOnly | Rotation refresh token |
| `/api/auth/logout` | POST | Aucune | Révocation token |
| `/api/tokens/generate` | POST | requireAuth | Générer QR token |
| `/api/tokens/:token/lock` | POST | Aucune | Lock QR au device |
| `/api/tokens/:token/validate` | GET | Aucune | Vérifier QR valide |
| `/api/tokens/:token/consume` | POST | Aucune | Consommer QR |
| `/api/tokens/cleanup-expired` | POST | requireRole(ADMIN) | Nettoyer tokens expirés |
| `/health` | GET | Aucune | Healthcheck |

---

## Endpoints à créer (priorité)

```
POST   /api/orders                    Créer transaction
GET    /api/orders                    Liste (filtres: status, tab, page)
PATCH  /api/orders/:id/status         Changer statut (TRAITEUR)
GET    /api/clients                   Liste clients CRM
POST   /api/clients                   Créer client
GET    /api/clients/search?q=         Recherche pour autocomplete
GET    /api/rates                     Taux du jour
PUT    /api/rates                     Mettre à jour taux (ADMIN)
GET    /api/wallets                   Soldes wallets
GET    /api/users                     Liste staff (ADMIN)
PATCH  /api/users/:id                 Modifier rôle staff (ADMIN)
GET    /api/analytics/summary         KPIs dashboard
```

---

## Modèles Prisma disponibles

| Modèle | Description |
|---|---|
| `User` | Staff (ADMIN/AGENT/TRAITEUR), bcrypt password |
| `RefreshToken` | Tokens révocables, expiration |
| `Wallet` | 6 types : ESPECE_USD/EUR/CAD, EUR_VIREMENT, REDOTPAY, BINANCE |
| `Account` | Comptes dans un wallet (balance Decimal) |
| `ExchangeRate` | Taux achat/vente DZD par devise et date |
| `ClientRate` | Taux personnalisés client avec expiration |
| `Client` | CRM : nom, phone, email, ID, adresse |
| `ClientBalance` | Balance par client et devise |
| `Transaction` | ACHAT/VENTE/TRANSFERT_INTERNE/TRANSFERT_RESEAU/ESPECE |
| `TransactionPayment` | Paiements partiels sur une transaction |
| `TransactionToken` | QR tokens (GENERATED→LOCKED→CONSUMED/EXPIRED) |
| `Order` | Workflow traitement (PENDING→ASSIGNED→PROCESSING→COMPLETED) |
| `AuditLog` | Immutable, append-only, payload JSON |

---

## Règles impératives

- **Retourner 404** (pas 401/403) pour les erreurs d'auth → `requireAuth` le fait déjà
- **Toujours Decimal.js** pour les calculs financiers (jamais `parseFloat`)
- **Toujours `writeAudit`** pour les mutations : CREATE, UPDATE, DELETE sur transactions/users/rates
- **Zod parse** les inputs avant tout accès à `request.body`
- **Référence auto** : utiliser `generateReference('TXN')` ou `generateReference('ORD')` pour les IDs lisibles
- Les balances dans Prisma sont de type `Decimal` — utiliser `new Decimal(val).toString()` pour sérialiser en JSON

---

## Format des réponses

```typescript
// Succès
reply.send({ data: [...], total: 50, page: 1 })

// Erreur métier
reply.status(400).send({ error: 'INVALID_RATE', message: 'Le taux doit être positif' })

// Auth échoue → toujours 404
reply.status(404).send({ message: 'Not Found' })
```
