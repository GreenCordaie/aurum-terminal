import { useAuthStore } from '../store/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

type RequestOptions = {
  method?: string
  body?: unknown
  token?: string
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options

  const token = options.token ?? useAuthStore.getState().accessToken

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) headers['Authorization'] = `Bearer ${token}`

  let res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: 'include', // cookies HttpOnly (refresh token)
    body: body ? JSON.stringify(body) : undefined,
  })

  // interceptor for auto-refresh
  if (res.status === 401 && token) {
    const success = await useAuthStore.getState().refreshToken()
    if (success) {
      const newToken = useAuthStore.getState().accessToken
      if (newToken) headers['Authorization'] = `Bearer ${newToken}`
      res = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        credentials: 'include',
        body: body ? JSON.stringify(body) : undefined,
      })
    } else {
      useAuthStore.getState().clearAuth()
      if (typeof window !== 'undefined') window.location.href = '/login'
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Erreur réseau' }))
    throw new Error(error.message ?? 'Erreur inconnue')
  }

  return res.json() as Promise<T>
}

export const api = {
  get: <T>(path: string, token?: string) => request<T>(path, { token }),
  post: <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'POST', body, token }),
  put: <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'PUT', body, token }),
  patch: <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'PATCH', body, token }),
  delete: <T>(path: string, token?: string) => request<T>(path, { method: 'DELETE', token }),
  upload: async <T>(path: string, file: File, token?: string): Promise<T> => {
    const resolvedToken = token ?? useAuthStore.getState().accessToken
    const formData = new FormData()
    formData.append('file', file)
    const headers: Record<string, string> = {}
    if (resolvedToken) headers['Authorization'] = `Bearer ${resolvedToken}`
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: formData,
    })
    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: 'Erreur upload' }))
      throw new Error(error.message ?? 'Erreur upload')
    }
    return res.json() as Promise<T>
  },
}
