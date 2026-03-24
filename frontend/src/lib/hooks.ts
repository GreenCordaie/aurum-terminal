import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { useAuthStore } from '@/store/auth'

// ─── Types API ────────────────────────────────────────────────────────────────

export interface ApiWallet {
  id: string; type: string; label: string; currency: string
  totalBalanceDzd: number; totalNative: number
  accounts: { id: string; label: string; identifier: string | null; balanceDzd: number; balanceNative: number }[]
}

export interface ApiClient {
  id: string; fullName: string; phone: string | null; email: string | null
  idNumber: string | null; idType: string | null; isActive: boolean; createdAt: string
  _count?: { transactions: number; orders: number }
  balances?: { currency: string; balance: string }[]
  customRates?: { currency: string; buyRate: string | null; sellRate: string | null; note: string | null; validUntil: string | null }[]
  transactions?: ApiOrderTransaction[]
}

export interface ApiOrderTransaction {
  id?: string; reference: string; type: string
  amountNative: string; currency: string; amountDzd: string; rateApplied?: string
}

export interface ApiOrder {
  id: string; reference: string; status: string; createdAt: string
  transaction: ApiOrderTransaction
  client: { id: string; fullName: string; phone: string | null } | null
  assignedTo: { id: string; username: string } | null
  createdBy: { id: string; username: string }
}

export interface ApiAnalytics {
  today:        { ordersCreated: number; ordersPending: number }
  month:        { transactions: number; volumeDzd: number }
  recentOrders: {
    id: string; reference: string; status: string; createdAt: string
    client: { fullName: string; phone: string | null } | null
    txType: string; currency: string; amount: number; amountDzd: number
  }[]
  topClients:   { clientId: string | null; count: number; volumeDzd: number }[]
}

export interface ApiRates {
  rates: Record<string, { buy: number; sell: number }>
  date: string
}

export interface ApiUser {
  id: string; username: string; email: string; role: string
  isActive: boolean; createdAt: string; updatedAt: string
  _count?: { transactionsCreated: number; ordersCreated: number; auditLogs: number }
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useToken() {
  return useAuthStore(s => s.accessToken) ?? undefined
}

// Wallets
export function useWallets() {
  const token = useToken()
  return useQuery({
    queryKey: ['wallets'],
    queryFn:  () => api.get<{ wallets: ApiWallet[] }>('/api/wallets', token),
    enabled:  !!token,
  })
}

// Clients (paginés + recherche)
export function useClients(q?: string, page = 1) {
  const token = useToken()
  const qs    = q ? `?q=${encodeURIComponent(q)}&page=${page}` : `?page=${page}`
  return useQuery({
    queryKey: ['clients', q, page],
    queryFn:  () => api.get<{ clients: ApiClient[]; total: number; pages: number }>(`/api/clients${qs}`, token),
    enabled:  !!token,
  })
}

// Détail client
export function useClient(id: string | null) {
  const token = useToken()
  return useQuery({
    queryKey: ['clients', id],
    queryFn:  () => api.get<{ client: ApiClient }>(`/api/clients/${id}`, token),
    enabled:  !!token && !!id,
  })
}

// Détail ordre
export function useOrder(id: string | null) {
  const token = useToken()
  return useQuery({
    queryKey: ['orders', id],
    queryFn:  () => api.get<{ order: ApiOrder }>(`/api/orders/${id}`, token),
    enabled:  !!token && !!id,
  })
}

// Ordres (paginés + filtre statut)
export function useOrders(status?: string, page = 1) {
  const token = useToken()
  const qs    = [status ? `status=${status}` : '', `page=${page}`].filter(Boolean).join('&')
  return useQuery({
    queryKey: ['orders', status, page],
    queryFn:  () => api.get<{ orders: ApiOrder[]; total: number; pages: number }>(`/api/orders?${qs}`, token),
    enabled:  !!token,
  })
}

// Analytics summary
export function useAnalytics() {
  const token = useToken()
  return useQuery({
    queryKey: ['analytics'],
    queryFn:  () => api.get<ApiAnalytics>('/api/analytics/summary', token),
    enabled:  !!token,
    staleTime: 30_000,
  })
}

// Taux du jour
export function useRates() {
  const token = useToken()
  return useQuery({
    queryKey: ['rates'],
    queryFn:  () => api.get<ApiRates>('/api/rates', token),
    enabled:  !!token,
  })
}

// Staff users (ADMIN only)
export function useUsers() {
  const token = useToken()
  return useQuery({
    queryKey: ['users'],
    queryFn:  () => api.get<{ users: ApiUser[] }>('/api/users', token),
    enabled:  !!token,
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

// Créer un client
export function useCreateClient() {
  const token = useToken()
  const qc    = useQueryClient()
  return useMutation({
    mutationFn: (body: { fullName: string; phone?: string; email?: string; idNumber?: string; notes?: string }) =>
      api.post<{ client: ApiClient }>('/api/clients', body, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  })
}

// Mettre à jour le statut d'un ordre
export function usePatchOrderStatus() {
  const token = useToken()
  const qc    = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) =>
      api.patch<{ order: ApiOrder }>(`/api/orders/${id}/status`, { status, rejectionReason }, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

// Mettre à jour les taux
export function usePutRates() {
  const token = useToken()
  const qc    = useQueryClient()
  return useMutation({
    mutationFn: (rates: { currency: string; buy: number; sell: number }[]) =>
      api.put<{ updated: number }>('/api/rates', { rates }, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rates'] }),
  })
}

// Modifier un utilisateur
export function usePatchUser() {
  const token = useToken()
  const qc    = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; role?: string; isActive?: boolean }) =>
      api.patch<{ user: ApiUser }>(`/api/users/${id}`, data, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}
