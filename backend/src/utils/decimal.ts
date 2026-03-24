import Decimal from 'decimal.js'

// Configuration globale — précision maximale pour le financier
Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP })

/**
 * Convertit n'importe quelle valeur DB (Prisma retourne Decimal ou string)
 * en instance Decimal.js sûre
 */
export function toDecimal(value: unknown): Decimal {
  if (value instanceof Decimal) return value
  return new Decimal(String(value))
}

/**
 * Calcule le montant DZD depuis un montant natif et un taux
 * amountDzd = amountNative * rate
 * JAMAIS de float — tout en Decimal
 */
export function calcAmountDzd(amountNative: string | Decimal, rate: string | Decimal): Decimal {
  return toDecimal(amountNative).mul(toDecimal(rate))
}

/**
 * Calcule le montant restant à payer
 */
export function calcRemaining(totalDzd: string | Decimal, paidDzd: string | Decimal): Decimal {
  const remaining = toDecimal(totalDzd).minus(toDecimal(paidDzd))
  return remaining.isNegative() ? new Decimal(0) : remaining
}

/**
 * Formate un Decimal en string pour la DB (Prisma attend string ou Decimal)
 */
export function decimalToString(value: Decimal): string {
  return value.toFixed(8)
}
