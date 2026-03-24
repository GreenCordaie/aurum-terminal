import crypto from 'crypto'

/**
 * Génère un token cryptographiquement sûr de 32 bytes (64 chars hex)
 * Impossible à bruteforcer (2^256 combinaisons)
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Hash SHA-256 du device fingerprint envoyé par le client
 * On ne stocke jamais le fingerprint brut
 */
export function hashFingerprint(fingerprint: string): string {
  return crypto.createHash('sha256').update(fingerprint).digest('hex')
}

/**
 * Génère la référence d'une transaction
 * ex: TXN-20250324-A3F2
 */
export function generateReference(prefix: 'TXN' | 'ORD'): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const random = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `${prefix}-${date}-${random}`
}

/**
 * Calcule la date d'expiration d'un token QR
 */
export function tokenExpiresAt(ttlMinutes = 10): Date {
  const expires = new Date()
  expires.setMinutes(expires.getMinutes() + ttlMinutes)
  return expires
}
