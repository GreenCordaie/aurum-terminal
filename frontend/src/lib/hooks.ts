import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { useAuthStore } from '@/store/auth'

// ─── Types API ────────────────────────────────────────────────────────────────

export interface ApiWallet {
  id: string; type: string; label: string; currency: string
  totalBalanceDzd: number; totalNative: number
  accounts: { id: string; label: string; holderName: string | null; identifier: string | null; qrCodeUrl: string | null; balanceDzd: number; balanceNative: number }[]
}

export interface ApiClient {
  id: string; fullName: string; phone: string | null; email: string | null
  idNumber: string | null; idType: string | null; isActive: boolean; createdAt: string
  iban?: string | null; binanceId?: string | null; redotPayId?: string | null
  qrCodeUrl?: string | null; idCardUrl?: string | null
  _count?: { transactions: number; orders: number }
  balances?: { currency: string; balance: string }[]
  customRates?: { currency: string; buyRate: string | null; sellRate: string | null; note: string | null; validUntil: string | null }[]
  transactions?: ApiOrderTransaction[]
}

export interface ApiOrderTransaction {
  id?: string; reference: string; type: string; status?: string
  amountNative: string; currency: string; amountDzd: string; rateApplied?: string
  recipientAddress?: string | null
  amountRemaining?: string
}

export interface ApiOrder {
  id: string; reference: string; status: string; createdAt: string
  transaction: ApiOrderTransaction
  client: { id: string; fullName: string; phone: string | null } | null
  assignedTo: { id: string; username: string } | null
  createdBy: { id: string; username: string }
  rejectionReason: string | null
}

export interface ApiAnalytics {
  today: { ordersCreated: number; ordersPending: number }
  month: { transactions: number; volumeDzd: number }
  recentOrders: {
    id: string; reference: string; status: string; createdAt: string
    client: { fullName: string; phone: string | null } | null
    txType: string; currency: string; amount: number; amountDzd: number
  }[]
  topClients: { clientId: string | null; count: number; volumeDzd: number }[]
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
    queryFn: () => api.get<{ wallets: ApiWallet[] }>('/api/wallets', token),
    enabled: !!token,
  })
}

// Clients (paginés + recherche)
export function useClients(q?: string, page = 1) {
  const token = useToken()
  const qs = q ? `?q=${encodeURIComponent(q)}&page=${page}` : `?page=${page}`
  return useQuery({
    queryKey: ['clients', q, page],
    queryFn: () => api.get<{ clients: ApiClient[]; total: number; pages: number }>(`/api/clients${qs}`, token),
    enabled: !!token,
  })
}

// Détail client
export function useClient(id: string | null) {
  const token = useToken()
  return useQuery({
    queryKey: ['clients', id],
    queryFn: () => api.get<{ client: ApiClient }>(`/api/clients/${id}`, token),
    enabled: !!token && !!id,
  })
}

// Créer un ordre
export function useCreateOrder() {
  const token = useToken()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      type: 'ACHAT' | 'VENTE',
      walletId: string,
      accountId?: string,
      amountNative: number,
      rateApplied: number,
      client: { fullName: string, phone?: string, recipientInfo?: string }
    }) => api.post<{ order: ApiOrder }>('/api/orders', data, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
    }
  })
}

// Détail ordre
type OrderResponse = { order: ApiOrder }
export function useOrder(id: string | null, options?: Omit<Parameters<typeof useQuery<OrderResponse>>[0], 'queryKey' | 'queryFn' | 'enabled'>) {
  const token = useToken()
  return useQuery<OrderResponse>({
    queryKey: ['orders', id],
    queryFn: () => api.get<OrderResponse>(`/api/orders/${id}`, token),
    enabled: !!token && !!id,
    ...options
  })
}

// Ordres (paginés + filtre statut)
export function useOrders(status?: string, page = 1) {
  const token = useToken()
  const qs = [status ? `status=${status}` : '', `page=${page}`].filter(Boolean).join('&')
  return useQuery({
    queryKey: ['orders', status, page],
    queryFn: () => api.get<{ orders: ApiOrder[]; total: number; pages: number }>(`/api/orders?${qs}`, token),
    enabled: !!token,
  })
}

// Analytics summary
export function useAnalytics() {
  const token = useToken()
  return useQuery({
    queryKey: ['analytics'],
    queryFn: () => api.get<ApiAnalytics>('/api/analytics/summary', token),
    enabled: !!token,
    staleTime: 30_000,
  })
}

export interface ApiFinanceAnalytics {
  period: string; from: string; to: string
  ca: number; encaisse: number; decaisse: number; benefice: number
  nonPercu: number; aRemettre: number
  ordersCount: number; completedCount: number; pendingCount: number
}

export function useFinanceAnalytics(period: string, from?: string, to?: string) {
  const token = useToken()
  const qs = new URLSearchParams({ period })
  if (from) qs.set('from', from)
  if (to) qs.set('to', to)
  return useQuery({
    queryKey: ['finance-analytics', period, from, to],
    queryFn: () => api.get<ApiFinanceAnalytics>(`/api/analytics/finance?${qs.toString()}`, token),
    enabled: !!token,
    staleTime: 30_000,
  })
}

// Taux du jour
export function useRates() {
  const token = useToken()
  return useQuery({
    queryKey: ['rates'],
    queryFn: () => api.get<ApiRates>('/api/rates', token),
    enabled: !!token,
  })
}

// Staff users (ADMIN only)
export function useUsers() {
  const token = useToken()
  return useQuery({
    queryKey: ['users'],
    queryFn: () => api.get<{ users: ApiUser[] }>('/api/users', token),
    enabled: !!token,
  })
}

// Audit Logs (ADMIN only)
export function useAuditLogs(page = 1, limit = 50) {
  const token = useToken()
  return useQuery({
    queryKey: ['audit-logs', page, limit],
    queryFn: () => api.get<{ logs: any[]; total: number; pages: number }>(`/api/audit?page=${page}&limit=${limit}`, token),
    enabled: !!token,
  })
}

// Audit Summary (Pulse)
export function useAuditSummary() {
  const token = useToken()
  return useQuery({
    queryKey: ['audit-summary'],
    queryFn: () => api.get<{ recent: any[] }>('/api/audit/summary', token),
    enabled: !!token,
  })
}

// Upload fichier
export function useUploadFile() {
  const token = useToken()
  return useMutation({
    mutationFn: (file: File) => api.upload<{ url: string }>('/api/upload', file, token),
  })
}

// Test Telegram bot
export function useTestTelegram() {
  const token = useToken()
  return useMutation({
    mutationFn: () => api.post<{ ok: boolean; message: string }>('/api/telegram/test', {}, token),
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

// Créer un utilisateur
export function useCreateUser() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: any) =>
      api.post<{ user: ApiUser }>('/api/users', body, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

// Modifier un utilisateur

// Créer un client
export function useCreateClient() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: {
      fullName: string;
      phone?: string;
      email?: string;
      idNumber?: string;
      notes?: string;
      iban?: string;
      binanceId?: string;
      redotPayId?: string;
      qrCodeUrl?: string;
      idCardUrl?: string;
    }) => api.post<{ client: ApiClient }>('/api/clients', body, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  })
}

// Modifier un client
export function usePatchClient() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; fullName?: string; phone?: string; idNumber?: string; iban?: string; binanceId?: string; redotPayId?: string; isActive?: boolean }) =>
      api.patch<{ client: ApiClient }>(`/api/clients/${id}`, data, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

// Mettre à jour le statut d'un ordre
export function usePatchOrderStatus() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, rejectionReason, amountPaid }: { id: string; status: string; rejectionReason?: string; amountPaid?: number }) =>
      api.patch<{ order: ApiOrder }>(`/api/orders/${id}/status`, { status, rejectionReason, amountPaid }, token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

// Mettre à jour les taux
export function usePutRates() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rates: { currency: string; buy: number; sell: number }[]) =>
      api.put<{ updated: number }>('/api/rates', { rates }, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rates'] }),
  })
}

// Modifier un utilisateur
export function usePatchUser() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; role?: string; isActive?: boolean }) =>
      api.patch<{ user: ApiUser }>(`/api/users/${id}`, data, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

// Créer un portefeuille
export function useCreateWallet() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { type: string; label: string; currency: string }) =>
      api.post<{ wallet: ApiWallet }>('/api/wallets', body, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] }),
  })
}

// Créer un compte
export function useCreateAccount() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { walletId: string; label: string; holderName?: string; identifier?: string; qrCodeUrl?: string }) =>
      api.post<{ account: any }>('/api/accounts', body, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] }),
  })
}

// Modifier un compte
export function usePatchAccount() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; label?: string; holderName?: string; identifier?: string; qrCodeUrl?: string; isActive?: boolean }) =>
      api.patch<{ account: any }>(`/api/accounts/${id}`, data, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] }),
  })
}

// Supprimer (désactiver) un compte
export function useDeleteAccount() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      api.delete<{ message: string }>(`/api/accounts/${id}`, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] }),
  })
}
