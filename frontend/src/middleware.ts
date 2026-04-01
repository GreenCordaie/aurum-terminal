import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_PATHS = ['/t/'] // Uniquement les tokens QR
const STAFF_PATHS = ['/mobile', '/desktop']
const AUTH_PATH = '/login'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ─── 1. Tokens QR — seule route publique ────────────────────────────────
  if (pathname.startsWith('/t/')) {
    return NextResponse.next()
  }

  // ─── 2. Page de login ────────────────────────────────────────────────────
  if (pathname === AUTH_PATH) {
    const token = request.cookies.get('access_token')?.value
    if (token) {
      // Déjà connecté → rediriger selon device
      const isMobile = isMobileDevice(request)
      return NextResponse.redirect(
        new URL(isMobile ? '/mobile/dashboard' : '/desktop/dashboard', request.url)
      )
    }
    return NextResponse.next()
  }

  // ─── 3. Routes staff (mobile/desktop) — JWT requis ───────────────────────
  const isStaffPath = STAFF_PATHS.some(p => pathname.startsWith(p))
  if (isStaffPath) {
    const token = request.cookies.get('access_token')?.value
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    try {
      const [, payloadB64] = token.split('.')
      // Decode base64url safely in Edge Runtime
      const base64 = payloadB64.replace(/-/g, '+').replace(/_/g, '/')
      const payload = JSON.parse(atob(base64))

      // Token expiré ?
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        // Laisser passer — le frontend va gérer le refresh via lib/api.ts
        return NextResponse.next()
      }

      return NextResponse.next()
    } catch {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  // ─── 4. Tout le reste → 404 (app invisible) ─────────────────────────────
  return NextResponse.rewrite(new URL('/not-found', request.url))
}

function isMobileDevice(request: NextRequest): boolean {
  const ua = request.headers.get('user-agent') ?? ''
  return /android|iphone|ipad|ipod|mobile|phone/i.test(ua)
}

export const config = {
  matcher: [
    // Exclure les assets statiques et les API
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
}
