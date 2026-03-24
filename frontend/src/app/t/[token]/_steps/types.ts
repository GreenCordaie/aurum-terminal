export type Operation    = 'ACHAT' | 'VENTE'
export type WalletType   = 'ESPECE_USD' | 'ESPECE_EUR' | 'ESPECE_CAD' | 'EUR_VIREMENT' | 'REDOTPAY' | 'BINANCE'
export type TransferMethod = 'INTERNAL' | 'BEP20' | 'TRC20'
export type OrderStatus  = 'PENDING' | 'PROCESSING' | 'COMPLETED'

export type WizardStep =
  | 'OPERATION' | 'WALLET' | 'METHOD'
  | 'MONTANT'   | 'COMPTE' | 'COORDONNEES'
  | 'RECAP'     | 'CONFIRMATION'

export interface ClientForm {
  nom:           string
  prenom:        string
  telephone:     string
  iban:          string
  adresseWallet: string
}

// Taux par devise reçus du serveur au moment du lock
export type RatesMap = Record<string, { buy: number; sell: number }>

// Taux personnalisé inséré par le caissier pour ce token
export interface CustomRate {
  currency: string
  buy:      number
  sell:     number
}

export interface WizardState {
  operation:   Operation | null
  wallet:      WalletType | null
  method:      TransferMethod | null
  montant:     string
  client:      ClientForm
  // Taux — customRate prioritaire sur rates[currency]
  rates:       RatesMap | null
  customRate:  CustomRate | null
  // Résultat
  queueNumber: string | null
  orderRef:    string | null
  orderStatus: OrderStatus | null
}

/**
 * Retourne le taux applicable pour une devise et une opération.
 * Priorité : customRate (caissier) > rates serveur > MOCK_RATES.
 */
export function getApplicableRate(
  state: Pick<WizardState, 'rates' | 'customRate'>,
  currency: string,
  operation: Operation | null,
): number {
  if (state.customRate && state.customRate.currency === currency) {
    return operation === 'ACHAT' ? state.customRate.sell : state.customRate.buy
  }
  const r = state.rates?.[currency] ?? MOCK_RATES[currency]
  if (!r) return 0
  return operation === 'ACHAT' ? r.sell : r.buy
}

export interface StepProps {
  state:   WizardState
  update:  (partial: Partial<WizardState>) => void
  onNext:  () => void
  onBack:  () => void
  token:   string
}

// ─── Wallet config ──────────────────────────────────────────────────────────
export const WALLET_CFG: Record<WalletType, {
  label: string; currency: string; description: string
  color: string; bg: string; border: string; emoji: string
}> = {
  ESPECE_USD:   { label: 'Cash USD',     currency: 'USD',  description: 'Billets USD en main propre',       color: 'text-success',  bg: 'bg-success/10',  border: 'border-success',  emoji: '🇺🇸' },
  ESPECE_EUR:   { label: 'Cash EUR',     currency: 'EUR',  description: 'Billets EUR en main propre',       color: 'text-gold',     bg: 'bg-gold/10',     border: 'border-gold',     emoji: '🇪🇺' },
  ESPECE_CAD:   { label: 'Cash CAD',     currency: 'CAD',  description: 'Billets CAD en main propre',       color: 'text-gold-dim', bg: 'bg-gold-dim/10', border: 'border-gold-dim', emoji: '🇨🇦' },
  EUR_VIREMENT: { label: 'Virement EUR', currency: 'EUR',  description: 'Compte à compte — IBAN requis',    color: 'text-success',  bg: 'bg-success/10',  border: 'border-success',  emoji: '🏦' },
  REDOTPAY:     { label: 'Redotpay',     currency: 'USD',  description: 'Interne ou réseau TRC20',          color: 'text-gold',     bg: 'bg-gold/10',     border: 'border-gold',     emoji: '💳' },
  BINANCE:      { label: 'Binance',      currency: 'USDT', description: 'Interne ou réseau BEP20',          color: 'text-gold',     bg: 'bg-gold/10',     border: 'border-gold',     emoji: '⬡'  },
}

// ─── Method options ──────────────────────────────────────────────────────────
export function getMethodOptions(wallet: WalletType) {
  if (wallet === 'BINANCE') return [
    { value: 'INTERNAL' as TransferMethod, label: 'Binance → Binance',      sub: 'Transfert direct entre comptes Binance (UID)' },
    { value: 'BEP20'    as TransferMethod, label: 'Binance → Réseau BEP20', sub: 'Envoi vers adresse externe via BSC' },
  ]
  if (wallet === 'REDOTPAY') return [
    { value: 'INTERNAL' as TransferMethod, label: 'Redotpay → Redotpay',    sub: 'Transfert direct entre comptes Redotpay (ID)' },
    { value: 'TRC20'    as TransferMethod, label: 'Redotpay → Réseau TRC20',sub: 'Envoi vers adresse externe via TRON' },
  ]
  return []
}

export function needsMethod(w: WalletType | null): boolean {
  return w === 'BINANCE' || w === 'REDOTPAY'
}

// ─── Mock rates (TODO: fetch /api/rates) ────────────────────────────────────
export const MOCK_RATES: Record<string, { buy: number; sell: number }> = {
  USD:  { buy: 243.50, sell: 245.00 },
  EUR:  { buy: 268.00, sell: 270.00 },
  CAD:  { buy: 177.50, sell: 179.00 },
  USDT: { buy: 244.00, sell: 245.50 },
}
