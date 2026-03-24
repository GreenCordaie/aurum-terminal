# Aurum Terminal

Système de gestion de bureau de change — Stack élite, zéro erreur financière.

## Stack
- **Frontend** : Next.js 15 + TypeScript + Tailwind CSS (Precision Noir) + shadcn/ui
- **Backend**  : Fastify + Prisma + PostgreSQL
- **Calculs**  : Decimal.js (frontend) + decimal.js (backend) — jamais de float
- **Auth**     : JWT access (15min) + Refresh (7j) avec rotation + blacklist
- **QR**       : One-Time Token + Device Fingerprint + TTL 10min
- **Bot**      : Grammy (Telegram)

## Démarrage rapide

### 1. Prérequis
- Node.js 20+
- Docker Desktop
- pnpm (recommandé) ou npm

### 2. Installation
```bash
# Copier les variables d'environnement
cp .env.example .env
# Éditer .env avec tes valeurs

# Installer toutes les dépendances
npm install
```

### 3. Base de données
```bash
# Démarrer PostgreSQL
docker-compose up -d

# Générer le client Prisma + migrations
npm run db:migrate

# Peupler les données initiales (wallets + admin)
npm run db:seed
```

### 4. Lancer le projet
```bash
npm run dev
```
- Frontend : http://localhost:3000
- Backend  : http://localhost:3001
- pgAdmin  : http://localhost:5050 (admin@aurum.local / admin)

### 5. Premier accès
Login : `admin` / `Admin@2025!`

## Sécurité
- L'app est **invisible** pour quiconque n'a pas de QR code ou de compte staff
- Toute URL inconnue retourne un **404 générique**
- Les tokens QR expirent après **10 minutes** et sont verrouillés sur l'appareil du client

## Portefeuilles
| Wallet | Devise | Type |
|--------|--------|------|
| Espèce USD | USD | Cash physique |
| Espèce EUR | EUR | Cash physique |
| Espèce CAD | CAD | Cash physique |
| EUR Virement | EUR | Virement bancaire |
| Redotpay | USDT | Interne + BEP20 |
| Binance | USDT | Interne + BEP20 |

## Structure
```
aurum-terminal/
├── frontend/          Next.js 15
│   └── src/
│       ├── app/       Routes (App Router)
│       ├── components/
│       ├── lib/       api, decimal, fingerprint
│       └── store/     Zustand (auth)
├── backend/           Fastify API
│   ├── prisma/        Schéma + migrations + seed
│   └── src/
│       ├── routes/    auth, tokens...
│       ├── middleware/ auth, rbac
│       └── utils/     decimal, token, audit
└── docker-compose.yml
```
