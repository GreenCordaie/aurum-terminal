import Decimal from 'decimal.js'

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP })

/** Formate un montant en DZD avec séparateur de milliers */
export function formatDzd(value: string | number | Decimal): string {
  const d = new Decimal(String(value))
  return new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(d.toNumber()) + ' DZD'
}

/** Formate un montant en devise étrangère */
export function formatCurrency(value: string | number | Decimal, currency: string): string {
  const d = new Decimal(String(value))
  return new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  }).format(d.toNumber()) + ` ${currency}`
}

/** Calcule montant DZD = montant natif × taux — sans float */
export function calcDzd(amount: string, rate: string): Decimal {
  return new Decimal(amount).mul(new Decimal(rate))
}

/** Calcule le restant à payer */
export function calcRemaining(total: string, paid: string): Decimal {
  const r = new Decimal(total).minus(new Decimal(paid))
  return r.isNegative() ? new Decimal(0) : r
}

export { Decimal }
