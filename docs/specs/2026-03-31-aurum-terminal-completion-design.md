# Spec — Aurum Terminal : Complétion Complète
**Date :** 2026-03-31
**Auteur :** Claude Sonnet 4.6 (Senior Full-Stack)
**Statut :** Approuvé par le client

---

## Contexte & Objectif

Aurum Terminal est un POS (Point of Sale) pour bureau de change algérien. Le projet est à ~70% complet. Ce spec couvre la complétion totale en 5 phases selon l'approche **Vertical Slices** — chaque phase livre une valeur métier testable de bout en bout.

**Contrainte absolue :** Design pixel-perfect — aucune modification visuelle aux composants existants. Toute logique est injectée dans les composants existants sans toucher aux classes Tailwind, couleurs ou structure HTML.

---

## Architecture globale

```
aurum-terminal/
├── backend/          Fastify 4 + Prisma 5 + PostgreSQL
│   ├── src/routes/   API endpoints
│   ├── src/plugins/  prisma, telegram, sse
│   └── prisma/       schema + migrations
└── frontend/         Next.js 15 App Router + TypeScript
    ├── src/app/      pages (desktop/ mobile/ t/[token]/)
    ├── src/lib/      api.ts, hooks.ts, queries.ts
    └── src/store/    auth.ts (Zustand)
```

**Ports :**
- Frontend : 3000
- Backend : 3001
- PostgreSQL : 5433 (Docker)

---

## Bug critique identifié

`frontend/src/lib/api.ts` ligne 1 : `process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:1003'`
→ Le port fallback est **1003** au lieu de **3001**. À corriger en priorité absolue.

---

## Flux d'authentification — Problème & Solution

### Problème actuel
Le middleware Next.js (`src/middleware.ts`) vérifie le cookie `access_token` (ligne 32), mais le backend retourne l'accessToken **dans le body** de la réponse (pas en cookie), et le frontend le stocke en **Zustand/localStorage**.

### Solution retenue
Modifier le backend `POST /api/auth/login` et `POST /api/auth/refresh` pour **aussi** setter le cookie `access_token` (non-HttpOnly, same-site=lax, secure en prod) en plus du body JSON. Le middleware Next.js peut alors le lire. Le store Zustand continue de l'utiliser pour les calls API.

Modifier `lib/api.ts` pour :
1. Corriger le port (1003 → 3001)
2. Ajouter intercepteur de refresh auto : si réponse 401, appeler `/api/auth/refresh`, récupérer le nouveau token, retry la requête originale, mettre à jour le store Zustand.

---

## PHASE 1 — Fondations Auth Sécurisées

### Objectif
Aucune page accessible sans JWT valide. Refresh automatique. Redirection intelligente.

### Fichiers à modifier

#### `backend/src/routes/auth.ts`
- `POST /api/auth/login` : ajouter `reply.setCookie('access_token', accessToken, { httpOnly: false, secure: prod, sameSite: 'lax', path: '/', maxAge: 15 * 60 })`
- `POST /api/auth/refresh` : idem pour le nouveau access token
- `POST /api/auth/logout` : ajouter `reply.clearCookie('access_token', { path: '/' })`

#### `frontend/src/lib/api.ts`
Réécrire complètement avec :
```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

// Intercepteur refresh auto
async function request<T>(path, options): Promise<T> {
  // 1. Tenter la requête avec le token du store
  // 2. Si 401 → POST /api/auth/refresh
  // 3. Mettre à jour store Zustand avec le nouveau token
  // 4. Retry la requête originale
  // 5. Si refresh échoue → clearAuth() + redirect /login
}
```

#### `frontend/src/middleware.ts`
Décommenter les lignes 31-34 (vérification JWT). Ajouter redirection selon rôle :
```typescript
// Décoder le cookie access_token (sans vérification crypto — juste lire le payload)
// Si rôle ADMIN/AGENT → /desktop/dashboard
// Si rôle TRAITEUR → /desktop/orders (centre de traitement)
```

#### `frontend/src/store/auth.ts`
Ajouter méthode `refreshToken()` qui appelle `/api/auth/refresh` et met à jour le store.

### Critères de succès Phase 1
- [ ] Accès `/desktop/dashboard` sans login → redirige vers `/login`
- [ ] Login valide → redirige vers `/desktop/dashboard`
- [ ] Token expiré → refresh auto transparent
- [ ] Refresh expiré → déconnexion + `/login`

---

## PHASE 2 — Transactions Complètes

### Objectif
Créer une transaction de bout en bout, avec formulaires desktop pixel-perfect, taux manuels, et connexion API via TanStack Query.

### 2.1 Infrastructure TanStack Query

#### `frontend/src/lib/queries.ts` (nouveau fichier)
Centraliser tous les hooks React Query :
```typescript
// Rates
export function useRates() { return useQuery({ queryKey: ['rates'], queryFn: () => api.get('/api/rates') }) }
export function useUpdateRate() { return useMutation({ mutationFn: (data) => api.put('/api/rates', data) }) }

// Wallets
export function useWallets() { return useQuery({ queryKey: ['wallets'], queryFn: () => api.get('/api/wallets') }) }
export function useAccounts(walletId: string) { return useQuery({ queryKey: ['accounts', walletId], queryFn: () => api.get(`/api/accounts?walletId=${walletId}`) }) }

// Orders
export function useOrders(filters) { return useQuery({ queryKey: ['orders', filters], queryFn: () => api.get('/api/orders', filters) }) }
export function useOrder(id: string) { return useQuery({ queryKey: ['order', id], queryFn: () => api.get(`/api/orders/${id}`) }) }
export function useCreateOrder() { return useMutation({ mutationFn: (data) => api.post('/api/orders', data) }) }
export function useUpdateOrderStatus() { return useMutation({ mutationFn: ({ id, ...data }) => api.patch(`/api/orders/${id}/status`, data) }) }
export function useAssignOrder() { return useMutation({ mutationFn: (id) => api.patch(`/api/orders/${id}/assign`, {}) }) }

// Clients
export function useClients(search?: string) { return useQuery({ queryKey: ['clients', search], queryFn: () => api.get('/api/clients', { search }) }) }
export function useCreateClient() { return useMutation({ mutationFn: (data) => api.post('/api/clients', data) }) }

// Analytics
export function useAnalytics(period) { return useQuery({ queryKey: ['analytics', period], queryFn: () => api.get(`/api/analytics/summary?period=${period}`) }) }

// Users (admin)
export function useUsers() { return useQuery({ queryKey: ['users'], queryFn: () => api.get('/api/users') }) }
export function useUpdateUser() { return useMutation({ mutationFn: ({ id, ...data }) => api.patch(`/api/users/${id}`, data) }) }
```

### 2.2 Backend — Endpoints manquants

#### `backend/src/routes/rates.ts`
Implémenter complètement :
- `GET /api/rates` → retourner les taux du jour pour chaque devise (USD, EUR, CAD, USDT). Si aucun taux pour aujourd'hui, retourner le dernier taux disponible.
- `PUT /api/rates` → créer ou upsert le taux du jour pour une devise. Requiert rôle ADMIN. Body: `{ currency, buyRate, sellRate }`.
- Réponse: `{ rates: [{ currency, buyRate, sellRate, validDate, setBy }] }`

#### `backend/src/routes/wallets.ts`
Implémenter complètement :
- `GET /api/wallets` → retourner tous les wallets actifs avec leurs comptes et soldes
- `GET /api/wallets/:id` → détail d'un wallet avec comptes

#### `backend/src/routes/accounts.ts`
- `GET /api/accounts?walletId=` → comptes d'un wallet
- `GET /api/accounts/:id` → détail compte
- `POST /api/accounts` → créer un compte (ADMIN)
- `PATCH /api/accounts/:id/balance` → ajuster solde (ADMIN) — pour saisie manuelle

#### `backend/src/routes/analytics.ts`
- `GET /api/analytics/summary` → KPIs: totalCaisseDzd, profitRealise, profitAttendu, encours, ordresParStatut, evolutionHebdomadaire
- `GET /api/analytics/transactions` → liste pour graphiques

### 2.3 Frontend — Pages manquantes (PIXEL-PERFECT)

Les pages suivantes doivent être créées en se basant STRICTEMENT sur les screenshots Stitch dans :
`C:\Users\PC\Downloads\stitch_plan_de_projet_r_criture_exchange_pos (1)\stitch_plan_de_projet_r_criture_exchange_pos\`

#### `frontend/src/app/desktop/orders/nouveau/achat/page.tsx`
Sélection du wallet pour un achat cash. Référence screenshot : `achat_esp_ce_desktop/screenshot.png`
- Affiche la liste des wallets disponibles (ESPECE_USD, ESPECE_EUR, ESPECE_CAD)
- Clic sur un wallet → navigation vers `/desktop/orders/nouveau/achat/[walletId]`

#### `frontend/src/app/desktop/orders/nouveau/achat/[walletId]/page.tsx`
Formulaire complet d'achat. Référence screenshot : `achat_esp_ce_desktop/code.html`
- Champ montant (devise native) — Decimal.js, JetBrains Mono
- Affiche le taux du jour (depuis `useRates()`)
- Calcul temps réel : montantNative × taux = montantDzd
- Champ client : nom + téléphone (autocomplete depuis `useClients()`)
- Bouton Confirmer → `useCreateOrder()` → navigation vers `/desktop/orders/[id]/suivi`

#### `frontend/src/app/desktop/orders/nouveau/vente/page.tsx`
Sélection wallet pour vente. Identique à achat mais pour VENTE.

#### `frontend/src/app/desktop/orders/nouveau/vente/[walletId]/page.tsx`
Formulaire vente. Référence : `vente_de_devise_digitale_1/code.html` et screenshots associés.
- Montant en devise
- Taux du jour
- Adresse de réception (IBAN ou wallet address)
- Sélection réseau (INTERNAL / BEP20 / TRC20)
- Client info

#### `frontend/src/app/desktop/orders/[id]/suivi/page.tsx`
Suivi d'un ordre en temps réel. Référence : `d_tails_de_la_transaction_modal/code.html`
- Affiche le statut actuel avec timeline
- Boutons contextuels selon rôle et statut

### 2.4 Connexion API — Pages existantes

Remplacer les mock data dans ces pages par les hooks TanStack Query :

#### `frontend/src/app/desktop/dashboard/page.tsx`
- KPI cards → `useAnalytics('today')`
- Orders feed → `useOrders({ limit: 10, status: 'PENDING' })`
- Wallets balances → `useWallets()`

#### `frontend/src/app/desktop/orders/page.tsx`
- Table orders → `useOrders(filters)` avec pagination
- Filtres status, date, search
- Bouton Assigner → `useAssignOrder()`
- Bouton Valider/Rejeter → `useUpdateOrderStatus()`

#### `frontend/src/app/desktop/clients/page.tsx`
- Liste → `useClients(search)`
- Création → `useCreateClient()`

#### `frontend/src/app/desktop/settings/page.tsx`
- Taux → `useRates()` + `useUpdateRate()`
- Users → `useUsers()` + `useUpdateUser()`

### Critères de succès Phase 2
- [ ] Créer une transaction achat/vente desktop → visible dans la liste des ordres
- [ ] Taux de change modifiables par l'Admin
- [ ] Dashboard affiche données réelles
- [ ] Calcul montant DZD en temps réel dans les formulaires

---

## PHASE 3 — Workflow Traiteur + Telegram + SSE

### Objectif
Circuit complet : ordre créé → notification Telegram groupe → Traiteur assigne → valide → SSE met à jour l'UI en temps réel.

### 3.1 SSE Broker

#### `backend/src/plugins/sse.ts` (nouveau)
```typescript
// Plugin Fastify SSE
// Maintient un Set de connexions actives par userId
// Méthode globale: server.sse.broadcast(event, data)
// Méthode ciblée: server.sse.send(userId, event, data)

// Events émis:
// - order:created { order }
// - order:assigned { order }
// - order:status_changed { orderId, status }
// - order:completed { order }
// - order:rejected { orderId, reason }
```

#### `backend/src/routes/sse.ts` (nouveau)
```
GET /api/sse — endpoint SSE, requireAuth
Headers: text/event-stream, no-cache
Enregistre la connexion dans le broker
Heartbeat toutes les 30s
```

#### `frontend/src/lib/useSSE.ts` (nouveau hook)
```typescript
// Hook qui ouvre une connexion SSE vers /api/sse
// Parse les events et invalide les queries React Query correspondantes
// useSSE() → appelé dans le layout desktop
// Events → queryClient.invalidateQueries(['orders'])
```

### 3.2 Telegram Bot (Grammy)

#### `backend/src/plugins/telegram.ts` (nouveau)
```typescript
import { Bot } from 'grammy'

// Configuration via env:
// TELEGRAM_BOT_TOKEN
// TELEGRAM_GROUP_CHAT_ID (ID du groupe de l'équipe)

// Commandes bot:
// /start → message de bienvenue
// /valider [code] → valide l'ordre correspondant au code
// /rejeter [code] [raison] → rejette l'ordre

// Fonction: notifyNewOrder(order) → envoie message formaté dans le groupe
// Format message groupe:
// 🔔 Nouvel ordre #ORD-xxx
// Type: ACHAT | VENTE
// Montant: 1,000 USD → 135,000 DZD
// Client: Nom (téléphone)
// [Boutons inline: ✅ Prendre en charge | ❌ Rejeter]

// Fonction: sendValidationCode(telegramUserId, code, orderRef)
// → DM au traiteur assigné avec le code de validation
```

#### `backend/src/routes/orders.ts` — Modifier `PATCH /:id/status`
Après changement de statut :
- `ASSIGNED` → `server.telegram.notifyAssigned(order)` + `server.sse.broadcast('order:assigned', { order })`
- `PROCESSING` → générer code 6 chiffres aléatoire → stocker en DB → `server.telegram.sendValidationCode(...)` + `server.sse.broadcast('order:status_changed', ...)`
- `COMPLETED` → `server.sse.broadcast('order:completed', { order })`
- `REJECTED` → `server.sse.broadcast('order:rejected', { orderId, reason })`

### 3.3 Frontend — Centre de traitement temps réel

#### `frontend/src/app/desktop/layout.tsx`
Ajouter `<SSEProvider />` qui initialise le hook `useSSE()`.

#### `frontend/src/app/desktop/orders/page.tsx`
- Feed temps réel via SSE (les nouveaux ordres apparaissent sans rechargement)
- Indicateur LIVE animé (déjà dans le design)
- Boutons Assigner/Valider/Rejeter connectés aux mutations

### Critères de succès Phase 3
- [ ] Créer un ordre → notification apparaît dans le groupe Telegram
- [ ] Traiteur s'assigne depuis Telegram ou UI
- [ ] Code de validation envoyé en DM Telegram au Traiteur
- [ ] Valider un ordre depuis l'UI → statut mis à jour en temps réel sur tous les écrans connectés
- [ ] Dashboard se met à jour sans rechargement

---

## PHASE 4 — CRM + Historique + Analytics

### 4.1 Backend — Compléter les routes clients

#### `backend/src/routes/clients.ts`
- `GET /api/clients` → recherche fullText sur nom/téléphone, pagination, tri
- `GET /api/clients/:id` → détail + historique des transactions + solde
- `POST /api/clients` → création avec validation doublons (téléphone/email)
- `PATCH /api/clients/:id` → mise à jour infos
- `GET /api/clients/:id/transactions` → historique paginé
- `PATCH /api/clients/:id/rates` → taux personnalisé

### 4.2 Frontend — Connexion API

#### `frontend/src/app/desktop/clients/page.tsx`
- Liste clients → `useClients(search)` avec debounce 300ms
- Drawer détail → `useClient(id)` avec historique
- Formulaire création → `useCreateClient()`

#### `frontend/src/app/desktop/analytics/page.tsx`
- KPIs → `useAnalytics(period)`
- Graphiques → données réelles depuis API
- Filtres date → queryKey mis à jour

#### Mobile pages — Même connectivité API

### 4.3 Analytics Backend

#### `backend/src/routes/analytics.ts` — Compléter
```typescript
GET /api/analytics/summary?period=today|week|month
→ {
  totalCaisseDzd: Decimal,    // somme des balanceDzd de tous les comptes
  profitRealise: Decimal,     // transactions COMPLETED du jour/semaine
  profitAttendu: Decimal,     // transactions PENDING + PROCESSING
  encours: Decimal,           // transactions PAID_PROCESSING
  ordresParStatut: { PENDING: N, ASSIGNED: N, ... },
  topClients: [{ client, montantTotal }],
  evolutionHebdomadaire: [{ date, montant }]  // 7 derniers jours
}

GET /api/analytics/transactions?from=&to=&type=&currency=
→ Liste paginée pour exports
```

### Critères de succès Phase 4
- [ ] CRM affiche les vrais clients avec leur historique
- [ ] Analytics affiche les KPIs réels
- [ ] Recherche client fonctionne avec debounce

---

## PHASE 5 — Déploiement VPS (Docker Compose Production)

### 5.1 Dockerfiles

#### `backend/Dockerfile`
```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN npx prisma generate

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
CMD ["node", "dist/server.js"]
```

#### `frontend/Dockerfile`
```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
CMD ["node", "server.js"]
```
Note: activer `output: 'standalone'` dans `next.config.js`.

### 5.2 `docker-compose.prod.yml`
```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: aurum_terminal
      POSTGRES_USER: aurum
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U aurum"]
      interval: 10s

  backend:
    build: ./backend
    env_file: .env.prod
    depends_on:
      postgres:
        condition: service_healthy
    command: sh -c "npx prisma migrate deploy && node dist/server.js"
    expose:
      - "3001"

  frontend:
    build: ./frontend
    env_file: .env.prod
    expose:
      - "3000"

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend
      - frontend

volumes:
  postgres_data:
```

### 5.3 `nginx.conf`
Reverse proxy :
- `api.domain.com` → `backend:3001`
- `app.domain.com` → `frontend:3000`
- HTTPS avec Let's Encrypt / certificat manuel

### 5.4 `.env.prod.example`
Variables d'environnement pour la production avec toutes les valeurs attendues.

### Critères de succès Phase 5
- [ ] `docker-compose -f docker-compose.prod.yml up -d` démarre tout
- [ ] Migration auto au démarrage du backend
- [ ] Frontend accessible via Nginx sur port 80/443
- [ ] API accessible via proxy Nginx

---

## Règles transversales (non négociables)

1. **Decimal.js** — Tout montant manipulé via `new Decimal()`. Jamais de float JS.
2. **Audit** — Toute mutation (transaction, user, rate, ordre) appelle `writeAudit()`.
3. **Sécurité** — Erreurs auth → 404 (pas 401). Jamais de token loggé.
4. **Design** — Zéro modification aux classes Tailwind, couleurs, structure HTML existants.
5. **TypeScript** — Pas de `any`. Types Prisma générés utilisés partout.
6. **Validation** — Zod côté backend, validation native côté formulaires frontend.
7. **Références** — Toujours utiliser `generateReference('TXN')` ou `generateReference('ORD')`.

---

## Ordre d'exécution recommandé pour les agents

```
Agent 1: Phase 1 — Auth + Middleware + lib/api.ts
Agent 2: Phase 2a — Backend rates/wallets/accounts/analytics (endpoints complets)
Agent 3: Phase 2b — Frontend queries.ts + connexion API pages existantes
Agent 4: Phase 2c — Pages desktop manquantes (achat/vente forms) pixel-perfect
Agent 5: Phase 3a — SSE Broker backend + plugin
Agent 6: Phase 3b — Telegram Bot (Grammy) + intégration orders
Agent 7: Phase 3c — Frontend SSE hook + layout desktop
Agent 8: Phase 4 — CRM complet + Analytics
Agent 9: Phase 5 — Dockerfiles + docker-compose.prod.yml + nginx.conf
```

---

## Ressources de référence

- **Screenshots Stitch :** `C:\Users\PC\Downloads\stitch_plan_de_projet_r_criture_exchange_pos (1)\stitch_plan_de_projet_r_criture_exchange_pos\[nom_écran]\screenshot.png`
- **Code HTML Stitch :** `...\[nom_écran]\code.html`
- **Design system :** `C:\Users\PC\Downloads\...\aurum_terminal\DESIGN.md`
- **Schéma DB :** `backend/prisma/schema.prisma`
- **Credentials seed :** `admin / Admin@2025!`
- **Repo :** `C:\Users\PC\Documents\aurum-terminal`
