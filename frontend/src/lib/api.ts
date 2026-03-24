const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

type RequestOptions = {
  method?: string
  body?: unknown
  token?: string
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    credentials: 'include', // cookies HttpOnly (refresh token)
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Erreur réseau' }))
    throw new Error(error.message ?? 'Erreur inconnue')
  }

  return res.json() as Promise<T>
}

export const api = {
  get:    <T>(path: string, token?: string) => request<T>(path, { token }),
  post:   <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'POST', body, token }),
  put:    <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'PUT', body, token }),
  patch:  <T>(path: string, body: unknown, token?: string) => request<T>(path, { method: 'PATCH', body, token }),
  delete: <T>(path: string, token?: string) => request<T>(path, { method: 'DELETE', token }),
}
