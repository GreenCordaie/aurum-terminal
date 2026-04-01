# AGENT 2 — Phase 2a : Backend API Complet (Rates, Wallets, Accounts, Analytics)

## Contexte
Projet : Aurum Terminal
Repo : `C:\Users\PC\Documents\aurum-terminal`
Stack : Fastify 4 + Prisma 5 + PostgreSQL + TypeScript + Zod

## Règles
- Toujours utiliser Decimal.js, jamais float natif pour les montants
- Toute mutation sensible appelle writeAudit()
- Validation Zod sur tous les inputs
- Erreurs auth → 404 (pas 401) — déjà géré par requireAuth
- TypeScript strict, pas de any

## Tâche 1 : Compléter `backend/src/routes/rates.ts`

Lire d'abord le fichier existant. Implémenter complètement :

### `GET /api/rates`
- Retourner les taux de change actifs pour aujourd'hui
- Si pas de taux pour aujourd'hui → retourner le dernier taux disponible pour chaque devise
- Devises : USD, EUR, CAD, USDT
- Requiert `requireAuth`
- Réponse : `{ rates: [{ id, currency, buyRate, sellRate, validDate, setBy: { username } }] }`
- Les montants Decimal → convertir en string pour la sérialisation JSON

### `PUT /api/rates`
- Créer ou mettre à jour le taux du jour pour une devise
- Requiert `requireRole('ADMIN')`
- Body Zod schema : `{ currency: z.enum(['USD', 'EUR', 'CAD', 'USDT']), buyRate: z.number().positive(), sellRate: z.number().positive() }`
- Utiliser `prisma.exchangeRate.upsert` avec `where: { currency_validDate: { currency, validDate: today } }`
- Appeler writeAudit avec action 'RATE_UPDATED'
- Réponse : `{ rate: { ... } }`

## Tâche 2 : Compléter `backend/src/routes/wallets.ts`

Lire d'abord le fichier existant. Implémenter :

### `GET /api/wallets`
- Retourner tous les wallets actifs avec leurs comptes
- Requiert `requireAuth`
- Include : `accounts` (actifs uniquement)
- Convertir les Decimal en string
- Réponse : `{ wallets: [{ id, type, label, currency, accounts: [{ id, label, identifier, balanceDzd, balanceNative }] }] }`

### `GET /api/wallets/:id`
- Détail d'un wallet avec tous ses comptes
- Requiert `requireAuth`
- Réponse : `{ wallet: { ... avec accounts } }`

## Tâche 3 : Compléter `backend/src/routes/accounts.ts`

Lire d'abord le fichier existant. Implémenter :

### `GET /api/accounts`
- Query param optionnel : `?walletId=`
- Requiert `requireAuth`
- Réponse : `{ accounts: [...] }`

### `GET /api/accounts/:id`
- Détail compte
- Requiert `requireAuth`

### `POST /api/accounts`
- Créer un compte dans un wallet
- Requiert `requireRole('ADMIN')`
- Body schema Zod : `{ walletId, label, identifier?, balanceDzd?, balanceNative? }`
- Appeler writeAudit action 'ACCOUNT_CREATED'

### `PATCH /api/accounts/:id/balance`
- Ajuster manuellement le solde (saisie manuelle par admin)
- Requiert `requireRole('ADMIN')`
- Body schema Zod : `{ balanceDzd?: number, balanceNative?: number, note?: string }`
- Utiliser Decimal pour les calculs
- Appeler writeAudit action 'ACCOUNT_BALANCE_ADJUSTED'

## Tâche 4 : Compléter `backend/src/routes/analytics.ts`

Lire d'abord le fichier existant. Implémenter :

### `GET /api/analytics/summary`
- Query param : `?period=today|week|month` (défaut: today)
- Requiert `requireAuth`
- Calculer depuis la DB avec Prisma :

```typescript
// totalCaisseDzd : somme de balanceDzd de tous les accounts actifs
const accounts = await prisma.account.findMany({ where: { isActive: true }, select: { balanceDzd: true } })
const totalCaisseDzd = accounts.reduce((acc, a) => acc.plus(new Decimal(a.balanceDzd.toString())), new Decimal(0))

// profitRealise : somme amountDzd des transactions COMPLETED dans la période
// profitAttendu : somme amountDzd des transactions PENDING + PAID_PROCESSING
// encours : count des orders en PROCESSING + ASSIGNED

// Filtrer par période :
// today → createdAt >= début du jour
// week  → createdAt >= il y a 7 jours
// month → createdAt >= début du mois courant

// ordresParStatut : { PENDING: N, ASSIGNED: N, PROCESSING: N, COMPLETED: N, REJECTED: N }
const ordresParStatut = await prisma.order.groupBy({
  by: ['status'],
  _count: { id: true },
  where: { createdAt: { gte: dateDebut } }
})

// evolutionHebdomadaire : 7 derniers jours, somme amountDzd par jour
// topClients : 5 clients avec le plus grand volume

// Convertir TOUS les Decimal en string avant serialisation
```

- Réponse :
```json
{
  "totalCaisseDzd": "5420000.00",
  "profitRealise": "125000.00",
  "profitAttendu": "45000.00",
  "encours": "23000.00",
  "ordresParStatut": { "PENDING": 3, "ASSIGNED": 1, "PROCESSING": 2, "COMPLETED": 45, "REJECTED": 2 },
  "evolutionHebdomadaire": [{ "date": "2026-03-25", "montant": "18000.00" }, ...],
  "topClients": [{ "clientId": "...", "fullName": "...", "montantTotal": "450000.00" }]
}
```

### `GET /api/analytics/transactions`
- Query params : `?from=&to=&type=&currency=&page=&limit=`
- Requiert `requireAuth`
- Liste paginée des transactions pour exports et graphiques

## Tâche 5 : Vérifier et compléter `backend/src/routes/clients.ts`

Lire d'abord le fichier. S'assurer que ces endpoints existent et fonctionnent :

### `GET /api/clients`
- Query : `?search=&page=&limit=`
- Recherche fullText sur `fullName` et `phone` avec `mode: 'insensitive'`
- Pagination
- Réponse : `{ clients: [...], total, page, limit }`

### `GET /api/clients/:id`
- Détail client + ses dernières transactions (10 max)
- Réponse : `{ client: { ...champs, recentTransactions: [...] } }`

### `POST /api/clients`
- Requiert `requireAuth`
- Body schema : `{ fullName, phone?, email?, idNumber?, idType?, address?, notes? }`
- Vérifier doublon sur phone/email si fournis
- Appeler writeAudit action 'CLIENT_CREATED'

### `PATCH /api/clients/:id`
- Requiert `requireAuth`
- Mise à jour partielle des infos client
- Appeler writeAudit action 'CLIENT_UPDATED'

## Vérification finale
Après implémentation, s'assurer que :
1. Tous les endpoints retournent les Decimal en string (pas en objet Decimal JSON)
2. Les erreurs 400/404 ont des messages en français
3. Le build TypeScript passe sans erreur : `cd backend && npm run build`
4. Aucun float natif utilisé pour les montants
