'use client'

/**
 * Génère une empreinte unique de l'appareil côté client
 * Utilisée pour le device locking des tokens QR
 * On ne stocke JAMAIS le fingerprint brut — il est hashé côté serveur
 */
export async function getDeviceFingerprint(): Promise<string> {
  const components: string[] = [
    navigator.userAgent,
    navigator.language,
    `${screen.width}x${screen.height}x${screen.colorDepth}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.hardwareConcurrency?.toString() ?? '0',
    navigator.platform ?? '',
    getCanvasFingerprint(),
  ]

  const raw = components.join('||')

  // Hash SHA-256 côté client avant envoi (double hachage avec le serveur)
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hashArray = Array.from(new Uint8Array(buffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.textBaseline = 'top'
    ctx.font = '14px JetBrains Mono'
    ctx.fillStyle = '#F0B90B'
    ctx.fillText('Aurum Terminal 🔐', 2, 2)
    return canvas.toDataURL().slice(-50)
  } catch {
    return ''
  }
}

/** Génère ou récupère un session ID persistant pour cet onglet */
export function getSessionId(): string {
  const key = 'aurum_session_id'
  let id = sessionStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
  }
  return id
}
