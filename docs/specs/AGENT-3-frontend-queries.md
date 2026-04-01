# AGENT 3 — Phase 2b : Frontend — TanStack Query + Connexion API pages existantes

## Contexte
Projet : Aurum Terminal
Repo : `C:\Users\PC\Documents\aurum-terminal`
Stack : Next.js 15 App Router + TypeScript + TanStack Query v5 + Zustand + Decimal.js

## Règles ABSOLUES
- NE JAMAIS modifier les classes Tailwind, couleurs, structure HTML existante
- Pixel-perfect : injecter la logique dans les composants existants sans changer le rendu
- Utiliser Decimal.js pour tout montant affiché
- Pas de any TypeScript

## Tâche 1 : Créer `frontend/src/lib/queries.ts`

Créer ce nouveau fichier avec tous les hooks TanStack Query de l'application :

```typescript
'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { useAuthStore } from '../store/auth'

// ─── Types ─────────────────────────────────────────────────────────────────

export interface Rate {
  id: string
  currency: string
  buyRate: string
  sellRate: string
  validDate: string
  setBy: { username: string }
}

export interface Wallet {
  id: string
  type: string
  label: string
  currency: string
  accounts: Account[]
}

export interface Account {
  id: string
  label: string
  identifier: string | null
  balanceDzd: string
  balanceNative: string
}

export interface OrderClient {
  id: string
  fullName: string
  phone: string | null
}

export interface Order {
  id: string
  reference: string
  status: 'PENDING' | 'ASSIGNED' | 'PROCESSING' | 'COMPLETED' | 'REJECTED'
  transaction: {
    reference: string
    type: string
    amountNative: string
    currency: string
    amountDzd: string
    rateApplied: string
  }
  client: OrderClient | null
  assignedTo: { id: string; username: string } | null
  createdBy: { id: string; username: string }
  createdAt: string
  rejectionReason: string | null
}

export interface Client {
  id: string
  fullName: string
  phone: string | null
  email: string | null
  idNumber: string | null
  isActive: boolean
  createdAt: string
}

export interface AnalyticsSummary {
  totalCaisseDzd: string
  profitRealise: string
  profitAttendu: string
  encours: string
  ordresParStatut: Record<string, number>
  evolutionHebdomadaire: { date: string; montant: string }[]
  topClients: { clientId: string; fullName: string; montantTotal: string }[]
}

// ─── Rates ────────────────────────────────────────────────────────────────

export function useRates() {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ rates: Rate[] }>({
    queryKey: ['rates'],
    queryFn: () => api.get('/api/rates', token ?? undefined),
    staleTime: 1000 * 60 * 5, // 5 min
  })
}

export function useUpdateRate() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: (data: { currency: string; buyRate: number; sellRate: number }) =>
      api.put('/api/rates', data, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rates'] }),
  })
}

// ─── Wallets ──────────────────────────────────────────────────────────────

export function useWallets() {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ wallets: Wallet[] }>({
    queryKey: ['wallets'],
    queryFn: () => api.get('/api/wallets', token ?? undefined),
    staleTime: 1000 * 30,
  })
}

export function useAccounts(walletId?: string) {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ accounts: Account[] }>({
    queryKey: ['accounts', walletId],
    queryFn: () => api.get(`/api/accounts?walletId=${walletId}`, token ?? undefined),
    enabled: !!walletId,
  })
}

// ─── Orders ───────────────────────────────────────────────────────────────

export interface OrderFilters {
  status?: string
  page?: number
  limit?: number
}

export function useOrders(filters: OrderFilters = {}) {
  const token = useAuthStore(s => s.accessToken)
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.limit) params.set('limit', String(filters.limit))
  const query = params.toString() ? `?${params}` : ''

  return useQuery<{ orders: Order[]; total: number; page: number; pages: number }>({
    queryKey: ['orders', filters],
    queryFn: () => api.get(`/api/orders${query}`, token ?? undefined),
    refetchInterval: 10000, // polling 10s en attendant le SSE
  })
}

export function useOrder(id: string) {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ order: Order & { transaction: any; client: any } }>({
    queryKey: ['order', id],
    queryFn: () => api.get(`/api/orders/${id}`, token ?? undefined),
    enabled: !!id,
  })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: (data: any) => api.post('/api/orders', data, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; status: string; rejectionReason?: string }) =>
      api.patch(`/api/orders/${id}/status`, data, token ?? undefined),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['order', vars.id] })
    },
  })
}

export function useAssignOrder() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: (id: string) => api.patch(`/api/orders/${id}/assign`, {}, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })
}

// ─── Clients ──────────────────────────────────────────────────────────────

export function useClients(search?: string) {
  const token = useAuthStore(s => s.accessToken)
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return useQuery<{ clients: Client[]; total: number }>({
    queryKey: ['clients', search],
    queryFn: () => api.get(`/api/clients${query}`, token ?? undefined),
    staleTime: 1000 * 30,
  })
}

export function useClient(id: string) {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ client: Client & { recentTransactions: any[] } }>({
    queryKey: ['client', id],
    queryFn: () => api.get(`/api/clients/${id}`, token ?? undefined),
    enabled: !!id,
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: (data: Partial<Client>) => api.post('/api/clients', data, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

// ─── Analytics ────────────────────────────────────────────────────────────

export function useAnalytics(period: 'today' | 'week' | 'month' = 'today') {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<AnalyticsSummary>({
    queryKey: ['analytics', period],
    queryFn: () => api.get(`/api/analytics/summary?period=${period}`, token ?? undefined),
    staleTime: 1000 * 60,
  })
}

// ─── Users ────────────────────────────────────────────────────────────────

export interface StaffUser {
  id: string
  username: string
  email: string
  role: 'ADMIN' | 'AGENT' | 'TRAITEUR'
  isActive: boolean
  createdAt: string
}

export function useUsers() {
  const token = useAuthStore(s => s.accessToken)
  return useQuery<{ users: StaffUser[] }>({
    queryKey: ['users'],
    queryFn: () => api.get('/api/users', token ?? undefined),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  const token = useAuthStore(s => s.accessToken)
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; role?: string; isActive?: boolean }) =>
      api.patch(`/api/users/${id}`, data, token ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}
```

## Tâche 2 : Connecter le Dashboard Desktop

**Fichier :** `frontend/src/app/desktop/dashboard/page.tsx`

Lire d'abord le fichier. Remplacer les données mock par :
- KPI cards → `useAnalytics('today')` → afficher `totalCaisseDzd`, `profitRealise`, `profitAttendu`, `encours`
- Orders feed → `useOrders({ limit: 10 })` → afficher les ordres récents
- Wallet balances → `useWallets()` → afficher les soldes
- Afficher un skeleton ou spinner pendant le chargement (utiliser les classes Tailwind existantes pour opacity-50 ou un indicateur de chargement)
- Les montants → formater via Decimal.js : `new Decimal(value).toFormat(2)`

## Tâche 3 : Connecter la page Orders Desktop

**Fichier :** `frontend/src/app/desktop/orders/page.tsx`

Lire d'abord le fichier. Remplacer les données mock par :
- `useOrders({ status: filterStatus, page, limit: 20 })`
- Bouton "Assigner" → `useAssignOrder().mutate(orderId)`
- Bouton "Valider" → `useUpdateOrderStatus().mutate({ id, status: 'COMPLETED' })`
- Bouton "Rejeter" → ouvrir modal raison → `useUpdateOrderStatus().mutate({ id, status: 'REJECTED', rejectionReason })`
- Pagination : afficher boutons prev/next basés sur `pages` de la réponse

## Tâche 4 : Connecter la page Clients Desktop

**Fichier :** `frontend/src/app/desktop/clients/page.tsx`

Lire d'abord le fichier. Remplacer les données mock par :
- `useClients(searchQuery)` avec debounce 300ms sur l'input search
- Clic sur client → `useClient(id)` pour le drawer détail
- Formulaire création → `useCreateClient().mutate(data)`

## Tâche 5 : Connecter la page Settings Desktop

**Fichier :** `frontend/src/app/desktop/settings/page.tsx`

Lire d'abord le fichier. Remplacer les données mock par :
- Onglet Taux : `useRates()` pour afficher, `useUpdateRate().mutate()` pour sauvegarder
- Onglet Users : `useUsers()` pour afficher, `useUpdateUser().mutate()` pour modifier rôle/statut

## Tâche 6 : Connecter la page Analytics Desktop

**Fichier :** `frontend/src/app/desktop/analytics/page.tsx`

Lire d'abord le fichier. Remplacer les données mock par :
- `useAnalytics(period)` avec le filtre de période existant dans l'UI
- Formater les valeurs Decimal correctement

## Tâche 7 : Vérifier providers.tsx

**Fichier :** `frontend/src/app/providers.tsx`

S'assurer que `QueryClientProvider` est bien configuré :
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 30,
    },
  },
})
```

## Vérification finale
- `npm run build` dans le frontend passe sans erreur TypeScript
- Aucune donnée mock restante dans les pages connectées
- Les montants Decimal s'affichent correctement formatés
