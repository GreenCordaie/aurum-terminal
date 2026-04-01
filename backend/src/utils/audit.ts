import { db } from '../db'
import { auditLogs } from '../db/schema'
import { randomUUID } from 'node:crypto'

interface AuditParams {
  db: typeof db
  action: string
  userId?: string
  entityType?: string
  entityId?: string
  payload?: Record<string, unknown>
  ipAddress?: string
}

/**
 * Écrit dans le log d'audit immuable.
 * Ne lève jamais d'erreur — un échec d'audit ne doit pas bloquer la transaction.
 */
export async function writeAudit(params: AuditParams): Promise<void> {
  try {
    await params.db.insert(auditLogs).values({
      id: randomUUID(),
      action: params.action,
      userId: params.userId,
      entityType: params.entityType,
      entityId: params.entityId,
      payload: params.payload ?? {},
      ipAddress: params.ipAddress,
    })
  } catch (err) {
    // Log silencieux — ne jamais bloquer une opération financière pour un log raté
    console.error('[AUDIT ERROR]', err)
  }
}
