# CLAUDE.md — Frontend (Next.js 15)

## Stack

| Outil | Version | Rôle |
|---|---|---|
| Next.js | 15.0.3 | App Router (SSR/CSR) |
| React | 18.3 | UI |
| Tailwind CSS | 4 | Design system "Precision Noir" |
| Zustand | — | Auth store (persisté localStorage) |
| TanStack Query | 5.59 | À utiliser pour les appels API (pas encore câblé) |
| Framer Motion | — | Animations |
| Lucide React | — | Icônes uniquement |
| Decimal.js | — | Arithmétique financière |
| Geist | — | Font principale (via CSS var) |

---

## Structure des routes

```
src/app/
├── login/                     Auth
├── desktop/
│   ├── layout.tsx             Sidebar (w-64) + DesktopTopBar (h-14) fixes
│   ├── dashboard/             KPIs wallets + orders feed + tasks
│   ├── orders/
│   │   ├── page.tsx           Centre de Traitement (table + filtres)
│   │   └── nouveau/
│   │       └── page.tsx       Choix opération (BUY/SELL) ← STEP 1 workflow
│   ├── clients/               CRM + drawer
│   ├── analytics/             Charts CSS-only
│   └── settings/              4 onglets (Utilisateurs, Général, API Keys, Sécurité)
├── mobile/
│   ├── layout.tsx             TopBar + BottomNav fixes
│   ├── operation/             Choix opération ← STEP 1 mobile
│   ├── wallets/               Sélection wallet
│   ├── transaction/           Confirmation
│   └── historique/
└── t/[token]/                 QR token public (client final)
```

---

## Design system — Precision Noir

### Couleurs (tokens Tailwind → CSS vars)

| Token | Hex | Usage |
|---|---|---|
| `bg-surface-lowest` | `#0B0E11` | Fond principal des pages |
| `bg-surface-dim` | `#111417` | Sidebar, header |
| `bg-surface-low` | `#191C1F` | Lignes alternées |
| `bg-surface-base` | `#1D2023` | Cards, sections |
| `bg-surface-high` | `#272A2E` | Hover states |
| `bg-surface-highest` | `#323538` | Inputs, badges bg |
| `text-gold` / `bg-gold` | `#F0B90B` | Accent primaire, actif |
| `text-gold-dim` | `#F6BE16` | Accent secondaire |
| `text-success` / `bg-success` | `#3FE397` | Positif, actif, achat |
| `text-danger` / `bg-danger` | `#FFB4AB` | Négatif, erreur, vente |
| `text-text-primary` | `#E1E2E7` | Texte principal |
| `text-text-muted` | `#D3C5AC` | Labels, metadata |

### Typography

```tsx
// Section header
<h3 className="text-xs font-bold uppercase tracking-widest text-text-muted">

// Table header
<th className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted/60">

// Data / montants
<span className="font-mono text-sm">   // JetBrains Mono via font-mono

// Micro badge
<span className="px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-success/10 text-success">
```

### Composants récurrents

```tsx
// Status badge
<span className="px-2 py-0.5 rounded-sm text-[9px] font-black uppercase tracking-wider bg-{color}/10 text-{color}">

// Gold CTA button
<button className="bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-wider px-4 py-2.5 hover:brightness-110 active:scale-[0.98] transition-all">

// Input field
<input className="w-full bg-surface-highest px-4 py-2.5 font-mono text-sm outline-none focus:ring-1 focus:ring-gold-dim/30 border-none">

// Sidebar nav item actif
"text-gold bg-gradient-to-r from-gold/10 to-transparent border-l-2 border-gold"

// KPI border accent
"border-b-2 border-{color}"  // pour les KPIs en ligne
"border-l-2 border-{color}"  // pour les KPIs sidebar/widget
```

### Règles design impératives

- **Coins nets** — pas de `rounded-xl` ou `rounded-2xl`, maximum `rounded-lg`
- **Pas de libs de charts** — CSS-only : `conic-gradient` donut, flexbox bars, SVG `<polyline>`
- **Font mono pour les données** — tous les montants, timestamps, références → `font-mono`
- **Micro-typographie** — labels `text-[9px]`/`text-[10px]`, uppercase, tracking-widest
- **Stitch source** — toujours lire le HTML Stitch original avant de créer/modifier une page

---

## Appels API — pattern standard

### Client API (`src/lib/api.ts`)

```typescript
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

// GET
const data = await api.get<Order[]>('/api/orders', token)

// POST
const order = await api.post<Order>('/api/orders', { clientId, type, amount }, token)

// PATCH
await api.patch<Order>(`/api/orders/${id}/status`, { status: 'COMPLETED' }, token)
```

### Pattern TanStack Query (à utiliser pour les nouvelles pages)

```typescript
'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth'
import { api } from '@/lib/api'

// Dans le composant :
const token = useAuthStore(s => s.accessToken)

const { data: orders, isLoading } = useQuery({
  queryKey: ['orders'],
  queryFn: () => api.get<Order[]>('/api/orders', token ?? undefined),
  enabled: !!token,
})

const qc = useQueryClient()
const createOrder = useMutation({
  mutationFn: (body: CreateOrderDto) =>
    api.post<Order>('/api/orders', body, token ?? undefined),
  onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
})
```

### Gestion des états de chargement

```tsx
// Skeleton standard
if (isLoading) return (
  <div className="space-y-2">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="h-12 bg-surface-high animate-pulse" />
    ))}
  </div>
)

// Erreur standard
if (error) return (
  <div className="p-6 bg-danger/5 border-l-4 border-danger text-xs text-danger">
    Erreur de chargement. Réessayez.
  </div>
)
```

---

## Auth — lecture du store

```typescript
import { useAuthStore } from '@/store/auth'

const { user, accessToken } = useAuthStore()
// user.role : 'ADMIN' | 'AGENT' | 'TRAITEUR'
// user.username : string
// accessToken : JWT string (15m)
```

---

## Composants partagés desktop

| Composant | Chemin | Description |
|---|---|---|
| `Sidebar` | `components/desktop/Sidebar.tsx` | Nav 64px fixe, gold active state |
| `DesktopTopBar` | `components/desktop/DesktopTopBar.tsx` | 56px fixe, label route, horloge, Live |

Pour ajouter une route au label TopBar :
```typescript
// Dans DesktopTopBar.tsx — ROUTE_LABELS
'/desktop/orders/nouveau': 'Nouvelle Transaction',
```

---

## Pages desktop — statut

| Page | Route | Statut |
|---|---|---|
| Dashboard | `/desktop/dashboard` | ✅ Mock — brancher `/api/wallets` + `/api/orders` |
| Centre de Traitement | `/desktop/orders` | ✅ Mock — brancher `/api/orders` |
| Nouvelle Transaction | `/desktop/orders/nouveau` | ✅ Étape 1 — brancher au workflow |
| CRM Clients | `/desktop/clients` | ✅ Mock — brancher `/api/clients` |
| Analytics | `/desktop/analytics` | ✅ Mock — brancher `/api/analytics/summary` |
| Paramètres | `/desktop/settings` | ✅ Mock — brancher `/api/rates`, `/api/users` |

---

## Workflow Nouvelle Transaction (steps à créer)

```
/desktop/orders/nouveau          ← ✅ Choix BUY / SELL
/desktop/orders/nouveau/achat    ← 🔜 Formulaire achat (client, devise, montant)
/desktop/orders/nouveau/vente    ← 🔜 Formulaire vente
/desktop/orders/nouveau/recap    ← 🔜 Récapitulatif + confirmation
```

---

## Middleware (protection des routes)

```typescript
// src/middleware.ts — JWT check actuellement DÉSACTIVÉ (TODO)
// À réactiver avant production :
// vérifier accessToken dans cookie ou header, rediriger vers /login si absent
```

---

## Règles de développement

1. **Lire le Stitch HTML** avant de créer/modifier une page — fichiers dans `C:/Users/PC/Pictures/Nouveau dossier/`
2. **Pas de `'use client'`** si le composant n'a pas d'état ou d'events
3. **TanStack Query** pour tous les nouveaux appels API (pas de `useEffect` + `fetch` manuels)
4. **Pas de mocks** dans les pages qui ont un endpoint backend disponible
5. **Invalidate les queries** après chaque mutation pour garder l'UI synchronisée
6. **Decimal.js** pour afficher et calculer les montants (jamais `toFixed()` seul)
