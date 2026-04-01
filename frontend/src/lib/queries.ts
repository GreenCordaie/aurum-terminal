import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

// --- RATES ---
export const useRates = () => useQuery({
    queryKey: ['rates'],
    queryFn: () => api.get<any>('/api/rates')
})

export const useRatesHistory = (currency?: string, days?: string) => useQuery({
    queryKey: ['rates-history', currency, days],
    queryFn: () => api.get<any>(`/api/rates/history?currency=${currency ?? ''}&days=${days ?? '30'}`)
})

export const useUpdateRates = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.put('/api/rates', data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['rates'] })
    })
}

// --- WALLETS ---
export const useWallets = () => useQuery({
    queryKey: ['wallets'],
    queryFn: () => api.get<any>('/api/wallets')
})

export const useWallet = (type: string) => useQuery({
    queryKey: ['wallet', type],
    queryFn: () => api.get<any>(`/api/wallets/${type}`)
})

export const useCreateWallet = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.post('/api/wallets', data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] })
    })
}

// --- ACCOUNTS ---
export const useCreateAccount = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.post('/api/accounts', data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] })
    })
}

export const useUpdateAccount = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, data }: { id: string, data: any }) => api.patch(`/api/accounts/${id}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['wallets'] })
    })
}

// --- ANALYTICS ---
export const useAnalyticsSummary = () => useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => api.get<any>('/api/analytics/summary')
})

export const useTransactions = (page = 1, limit = 20, status?: string) => useQuery({
    queryKey: ['transactions', page, limit, status],
    queryFn: () => api.get<any>(`/api/analytics/transactions?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`)
})

// --- CLIENTS ---
export const useClients = (page = 1, limit = 20, q?: string) => useQuery({
    queryKey: ['clients', page, limit, q],
    queryFn: () => api.get<any>(`/api/clients?page=${page}&limit=${limit}${q ? `&q=${q}` : ''}`)
})

export const useClientSearch = (q: string) => useQuery({
    queryKey: ['client-search', q],
    queryFn: () => api.get<any>(`/api/clients/search?q=${q}`),
    enabled: q.length >= 2
})

export const useClient = (id: string, enabled = true) => useQuery({
    queryKey: ['client', id],
    queryFn: () => api.get<any>(`/api/clients/${id}`),
    enabled: !!id && enabled
})

export const useCreateClient = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.post('/api/clients', data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] })
    })
}

export const useUpdateClient = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, data }: { id: string, data: any }) => api.patch(`/api/clients/${id}`, data),
        onSuccess: (_, { id }) => {
            qc.invalidateQueries({ queryKey: ['clients'] })
            qc.invalidateQueries({ queryKey: ['client', id] })
        }
    })
}

// --- ORDERS ---
export const useOrders = (page = 1, limit = 20, status?: string) => useQuery({
    queryKey: ['orders', page, limit, status],
    queryFn: () => api.get<any>(`/api/orders?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}`)
})

export const useCreateOrder = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.post('/api/orders', data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['orders'] })
            qc.invalidateQueries({ queryKey: ['analytics-summary'] })
        }
    })
}

export const useUpdateOrderStatus = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, status, reason }: { id: string, status: string, reason?: string }) =>
            api.patch(`/api/orders/${id}/status`, { status, reason }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['orders'] })
            qc.invalidateQueries({ queryKey: ['analytics-summary'] })
        }
    })
}

// --- USERS & STAFF ---
export const useUsers = () => useQuery({
    queryKey: ['users'],
    queryFn: () => api.get<any>('/api/users')
})

export const useCreateUser = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (data: any) => api.post('/api/users', data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] })
    })
}

export const useUpdateUser = () => {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, data }: { id: string, data: any }) => api.patch(`/api/users/${id}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] })
    })
}

// --- AUDIT LOGS ---
export const useAuditLogs = (page = 1, limit = 50) => useQuery({
    queryKey: ['audit-logs', page, limit],
    queryFn: () => api.get<any>(`/api/audit?page=${page}&limit=${limit}`)
})

export const useAuditSummary = () => useQuery({
    queryKey: ['audit-summary'],
    queryFn: () => api.get<any>('/api/audit/summary')
})
