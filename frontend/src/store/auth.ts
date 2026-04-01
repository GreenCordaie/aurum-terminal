import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type UserRole = 'ADMIN' | 'AGENT' | 'TRAITEUR'

interface AuthUser {
  id: string
  username: string
  role: UserRole
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  setAuth: (user: AuthUser, token: string) => void
  clearAuth: () => void
  isAuthenticated: () => boolean
  refreshToken: () => Promise<boolean>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,

      setAuth: (user, accessToken) => set({ user, accessToken }),

      clearAuth: () => set({ user: null, accessToken: null }),

      isAuthenticated: () => !!get().accessToken && !!get().user,

      refreshToken: async () => {
        try {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/api/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
          })
          if (!res.ok) {
            get().clearAuth()
            return false
          }
          const { accessToken } = await res.json()
          set(state => ({ ...state, accessToken }))
          return true
        } catch {
          get().clearAuth()
          return false
        }
      },
    }),
    {
      name: 'aurum-auth',
      // Ne persister que le minimum nécessaire
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken }),
    }
  )
)
