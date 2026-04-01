import { eq, sql } from 'drizzle-orm'
import { accounts, transactions } from '../db/schema'
import Decimal from 'decimal.js'
import { decimalToString } from './decimal'

/**
 * Updates account balances based on a transaction status change.
 * This should be called within a database transaction.
 */
export async function updateBalancesForTransaction(
    db: any,
    transactionId: string,
    options: {
        status: 'COMPLETED' | 'PARTIAL' | 'REJECTED'
        amountPaid?: number // Only for PARTIAL
        previousStatus?: string
    }
) {
    const { status, amountPaid, previousStatus } = options

    // 1. Fetch transaction details
    const txRecord = await db.query.transactions.findFirst({
        where: eq(transactions.id, transactionId),
    })

    if (!txRecord) throw new Error(`Transaction ${transactionId} not found`)

    // 2. Identify the target account
    const accountId = txRecord.type === 'ACHAT' ? txRecord.toAccountId : txRecord.fromAccountId
    if (!accountId) return // No account associated, might be a special ledger entry

    const amountNative = new Decimal(txRecord.amountNative)
    const amountDzd = new Decimal(txRecord.amountDzd)

    // 3. Define balance shifts
    // ACHAT (Buy from client): Office gets Native (+), Office pays DZD (-)
    // VENTE (Sell to client): Office gives Native (-), Office gets DZD (+)

    let nativeShift = new Decimal(0)
    let dzdShift = new Decimal(0)

    if (status === 'COMPLETED') {
        if (txRecord.type === 'ACHAT') {
            nativeShift = amountNative
            dzdShift = amountDzd.negated()
        } else if (txRecord.type === 'VENTE') {
            nativeShift = amountNative.negated()
            dzdShift = amountDzd
        }
    } else if (status === 'PARTIAL' && amountPaid !== undefined) {
        // Only DZD is affected in PARTIAL (initial receipt of cash)
        // For VENTE, we get DZD
        if (txRecord.type === 'VENTE') {
            dzdShift = new Decimal(amountPaid)
        }
        // Note: Asset is usually not transferred until COMPLETED
    } else if (status === 'REJECTED') {
        // Usually no shift, unless we need to REVERSE a previous PARTIAL
        // (Future improvement: handle reversals if needed)
        return
    }

    // 4. Apply updates
    if (!nativeShift.isZero() || !dzdShift.isZero()) {
        await db.update(accounts)
            .set({
                balanceDzd: sql`${accounts.balanceDzd} + ${dzdShift.toString()}`,
                balanceNative: sql`${accounts.balanceNative} + ${nativeShift.toString()}`,
                updatedAt: new Date()
            })
            .where(eq(accounts.id, accountId))
    }
}
