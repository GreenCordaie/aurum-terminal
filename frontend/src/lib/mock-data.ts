// ─── Données fictives centralisées ────────────────────────────────────────────
// Source unique de vérité pour tous les mocks frontend
// Sera remplacé par TanStack Query + API Fastify

export interface Account {
  id:            string
  walletType:    string
  label:         string
  identifier:    string   // IBAN, UID, email, tag caisse…
  balanceNative: string
  currency:      string
  isActive:      boolean
  note?:         string
}

export const MOCK_ACCOUNTS: Record<string, Account[]> = {

  // ── Espèces USD ───────────────────────────────────────────────────────────
  ESPECE_USD: [
    {
      id: 'usd-1',
      walletType: 'ESPECE_USD',
      label: 'Caisse Principale',
      identifier: 'Caisse 01 · Comptoir',
      balanceNative: '14 580.00',
      currency: 'USD',
      isActive: true,
      note: 'Caisse du comptoir principal, accès agent',
    },
    {
      id: 'usd-2',
      walletType: 'ESPECE_USD',
      label: 'Caisse Secondaire',
      identifier: 'Caisse 02 · Arrière',
      balanceNative: '8 250.00',
      currency: 'USD',
      isActive: true,
      note: 'Arrière-boutique, usage superviseur uniquement',
    },
    {
      id: 'usd-3',
      walletType: 'ESPECE_USD',
      label: 'Coffre Nuit',
      identifier: 'Coffre · Sécurisé',
      balanceNative: '1 750.00',
      currency: 'USD',
      isActive: false,
      note: 'Verrouillé en dehors des heures d\'ouverture',
    },
  ],

  // ── Espèces EUR ───────────────────────────────────────────────────────────
  ESPECE_EUR: [
    {
      id: 'eur-cash-1',
      walletType: 'ESPECE_EUR',
      label: 'Caisse Principale',
      identifier: 'Caisse 01 · Comptoir',
      balanceNative: '10 200.00',
      currency: 'EUR',
      isActive: true,
      note: 'Caisse principale euros physiques',
    },
    {
      id: 'eur-cash-2',
      walletType: 'ESPECE_EUR',
      label: 'Caisse Secondaire',
      identifier: 'Caisse 02 · Réserve',
      balanceNative: '6 100.00',
      currency: 'EUR',
      isActive: true,
    },
    {
      id: 'eur-cash-3',
      walletType: 'ESPECE_EUR',
      label: 'Petite Monnaie',
      identifier: 'Caisse 03 · Appoint',
      balanceNative: '1 900.00',
      currency: 'EUR',
      isActive: true,
      note: 'Monnaie d\'appoint et billets petites coupures',
    },
  ],

  // ── Espèces CAD ───────────────────────────────────────────────────────────
  ESPECE_CAD: [
    {
      id: 'cad-1',
      walletType: 'ESPECE_CAD',
      label: 'Caisse CAD',
      identifier: 'Caisse 01 · Comptoir',
      balanceNative: '9 750.00',
      currency: 'CAD',
      isActive: true,
      note: 'Unique caisse dollars canadiens',
    },
  ],

  // ── EUR Virement ──────────────────────────────────────────────────────────
  EUR_VIREMENT: [
    {
      id: 'eur-vir-1',
      walletType: 'EUR_VIREMENT',
      label: 'Wise Business',
      identifier: 'FR76 3000 2034 1234 5678 9012',
      balanceNative: '22 000.00',
      currency: 'EUR',
      isActive: true,
      note: 'Compte principal virements entrants clients',
    },
    {
      id: 'eur-vir-2',
      walletType: 'EUR_VIREMENT',
      label: 'Revolut Business',
      identifier: 'GB29 NWBK 6016 1331 9268 19',
      balanceNative: '14 500.00',
      currency: 'EUR',
      isActive: true,
      note: 'Compte secondaire, transferts rapides Europe',
    },
    {
      id: 'eur-vir-3',
      walletType: 'EUR_VIREMENT',
      label: 'SG Pro',
      identifier: 'FR76 3000 6000 0112 3456 7890',
      balanceNative: '8 500.00',
      currency: 'EUR',
      isActive: true,
      note: 'Société Générale — virements banque locale',
    },
  ],

  // ── Redotpay ──────────────────────────────────────────────────────────────
  REDOTPAY: [
    {
      id: 'rdp-1',
      walletType: 'REDOTPAY',
      label: 'Redotpay Principal',
      identifier: 'RDP-AUR-001',
      balanceNative: '8 340.00',
      currency: 'USDT',
      isActive: true,
      note: 'Compte principal — Réseau BEP20',
    },
    {
      id: 'rdp-2',
      walletType: 'REDOTPAY',
      label: 'Redotpay Réserve',
      identifier: 'RDP-AUR-002',
      balanceNative: '4 000.00',
      currency: 'USDT',
      isActive: true,
      note: 'Compte de réserve pour gros volumes',
    },
  ],

  // ── Binance ───────────────────────────────────────────────────────────────
  BINANCE: [
    {
      id: 'bnb-1',
      walletType: 'BINANCE',
      label: 'Binance Principal',
      identifier: 'UID · 458 210 93',
      balanceNative: '52 200.00',
      currency: 'USDT',
      isActive: true,
      note: 'Compte trading principal — achat/vente',
    },
    {
      id: 'bnb-2',
      walletType: 'BINANCE',
      label: 'Binance Réserve',
      identifier: 'UID · 458 210 94',
      balanceNative: '24 450.00',
      currency: 'USDT',
      isActive: true,
      note: 'Réserve stratégique, mouvements limités',
    },
    {
      id: 'bnb-3',
      walletType: 'BINANCE',
      label: 'Binance Spot 3',
      identifier: 'UID · 458 210 95',
      balanceNative: '12 000.00',
      currency: 'USDT',
      isActive: false,
      note: 'En attente de vérification KYC',
    },
  ],
}

// ─── Totaux par wallet ────────────────────────────────────────────────────────
export function walletTotal(walletType: string): string {
  const accounts = MOCK_ACCOUNTS[walletType] ?? []
  const total = accounts
    .filter(a => a.isActive)
    .reduce((sum, a) => sum + parseFloat(a.balanceNative.replace(/\s/g, '')), 0)
  return total.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function walletAccountCount(walletType: string): number {
  return (MOCK_ACCOUNTS[walletType] ?? []).filter(a => a.isActive).length
}
