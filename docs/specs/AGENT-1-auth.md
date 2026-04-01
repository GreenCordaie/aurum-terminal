# AGENT 1 — Phase 1 : Auth Sécurisé + Middleware + lib/api.ts

## Contexte
Projet : Aurum Terminal (POS bureau de change)
Repo : `C:\Users\PC\Documents\aurum-terminal`
Stack : Fastify 4 + Next.js 15 + TypeScript + Tailwind + Zustand

## Règles absolues
- NE JAMAIS modifier le design (classes Tailwind, couleurs, HTML structure)
- Utiliser Decimal.js pour tout montant
- Toute mutation appelle writeAudit()
- Erreurs auth → 404 pas 401

## Tâche 1 : Corriger le port dans lib/api.ts

**Fichier :** `frontend/src/lib/api.ts`

Modifier la ligne 1 : changer le port fallback de `1003` en `3001`

Réécrire `lib/api.ts` complètement avec :
- Correction port : `process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'`
- Intercepteur refresh automatique :
  - Si une requête retourne 401 → appeler `POST /api/auth/refresh` (avec credentials: 'include')
  - Récupérer le nouveau `accessToken` de la réponse
  - Mettre à jour le store Zustand via `useAuthStore.getState().setAuth(user, newToken)`
  - Retry la requête originale avec le nouveau token
  - Si le refresh échoue (401) → appeler `useAuthStore.getState().clearAuth()` + `window.location.href = '/login'`
- Garder la même interface publique : `api.get`, `api.post`, `api.put`, `api.patch`, `api.delete`
- Chaque méthode doit automatiquement inclure le token depuis `useAuthStore.getState().accessToken`

## Tâche 2 : Backend — Cookie access_token

**Fichier :** `backend/src/routes/auth.ts`

Modifier les 3 endpoints :

### `POST /api/auth/login`
Après avoir créé l'accessToken, ajouter AVANT le `.send()` :
```typescript
.setCookie('access_token', accessToken, {
  httpOnly: false,        // Next.js middleware doit le lire côté serveur
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 15 * 60,        // 15 minutes
})
```

### `POST /api/auth/refresh`
Idem — setter le cookie `access_token` avec le nouveau accessToken.

### `POST /api/auth/logout`
Ajouter : `.clearCookie('access_token', { path: '/' })`

## Tâche 3 : Réactiver le middleware Next.js

**Fichier :** `frontend/src/middleware.ts`

Remplacer le bloc commenté (lignes 31-34) par une vérification réelle :

```typescript
if (isStaffPath) {
  const token = request.cookies.get('access_token')?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Décoder le payload JWT sans vérification crypto (le backend vérifie à chaque appel API)
  try {
    const [, payloadB64] = token.split('.')
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString())

    // Token expiré ?
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      // Laisser passer — le frontend va gérer le refresh via lib/api.ts
      // (le middleware ne peut pas appeler le backend facilement)
      return NextResponse.next()
    }

    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }
}
```

Note : La vérification complète se fait côté backend. Le middleware vérifie juste la présence et la structure du token.

## Tâche 4 : Zustand store — Ajouter refreshToken

**Fichier :** `frontend/src/store/auth.ts`

Ajouter dans l'interface `AuthState` :
```typescript
refreshToken: () => Promise<boolean>  // retourne true si succès
```

Implémenter dans le store :
```typescript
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
}
```

## Vérification finale
Après modification, vérifier que :
1. `frontend/src/lib/api.ts` utilise le port 3001
2. Le backend set bien le cookie `access_token` dans les réponses auth
3. Le middleware redirige vers /login si pas de cookie
4. Le store a la méthode refreshToken

## Commandes pour tester
```bash
# Démarrer backend
cd C:\Users\PC\Documents\aurum-terminal\backend && npm run dev

# Démarrer frontend
cd C:\Users\PC\Documents\aurum-terminal\frontend && npm run dev

# Tester : aller sur http://localhost:3000/desktop/dashboard sans être connecté
# → doit rediriger vers /login
```
