# CLAUDE.md — Aurum Terminal (Monorepo Root)

## Projet

**Bureau de change interne** pour une agence de change algérienne.
Deux interfaces : **Desktop admin** (Fastify API + Next.js) et **Mobile client** (QR workflow).
Stack : Fastify 4 · Prisma 5 · PostgreSQL · Next.js 15 · Zustand · Tailwind 4.

```
aurum-terminal/
├── backend/   → API Fastify + Prisma ORM
└── frontend/  → Next.js 15 App Router (desktop + mobile)
```

Voir [`backend/CLAUDE.md`](backend/CLAUDE.md) et [`frontend/CLAUDE.md`](frontend/CLAUDE.md) pour les détails.

---

## Règles globales non-négociables

1. **Argent = Decimal.js** — jamais de float natif JS pour les montants. Utiliser `Decimal` côté frontend et backend.
2. **Audit = obligatoire** — toute mutation sensible (transaction, user, rate) appelle `writeAudit(...)`.
3. **Sécurité = 404 pas 401** — les erreurs d'auth retournent 404 pour ne pas révéler l'existence des routes.
4. **Pas de secret en clair** — jamais de token/password loggé ou retourné dans les réponses.
5. **Rôles** : `ADMIN` > `AGENT` > `TRAITEUR` — protéger chaque route avec le bon `requireRole`.

---

## Environnement dev

```bash
# Backend (port 3001)
cd backend && npm run dev

# Frontend (port 3000)
cd frontend && npm run dev

# DB (Docker Compose requis)
docker-compose up -d
```

Variables d'env : copier `.env.example` → `.env` dans chaque dossier.

Credentials seed : `admin / Admin@2025!`
