import { PrismaClient, WalletType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Aurum Terminal...')

  // ─── Admin par défaut ───────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@2025!', 12)
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@aurum.local',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  })
  console.log('✅ Admin créé:', admin.username)

  // ─── Portefeuilles ──────────────────────────────────────────────────────────
  const wallets = [
    { type: WalletType.ESPECE_USD,   label: 'Espèce USD',          currency: 'USD' },
    { type: WalletType.ESPECE_EUR,   label: 'Espèce EUR',          currency: 'EUR' },
    { type: WalletType.ESPECE_CAD,   label: 'Espèce USD Canadien', currency: 'CAD' },
    { type: WalletType.EUR_VIREMENT, label: 'EUR Virement',        currency: 'EUR' },
    { type: WalletType.REDOTPAY,     label: 'Redotpay',            currency: 'USDT' },
    { type: WalletType.BINANCE,      label: 'Binance',             currency: 'USDT' },
  ]

  for (const wallet of wallets) {
    await prisma.wallet.upsert({
      where: { type: wallet.type },
      update: {},
      create: wallet,
    })
    console.log(`✅ Wallet créé: ${wallet.label}`)
  }

  // ─── Taux de change du jour (exemples) ─────────────────────────────────────
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const rates = [
    { currency: 'USD',  buyRate: '245.00', sellRate: '248.00' },
    { currency: 'EUR',  buyRate: '268.00', sellRate: '271.00' },
    { currency: 'CAD',  buyRate: '178.00', sellRate: '181.00' },
    { currency: 'USDT', buyRate: '245.00', sellRate: '248.00' },
  ]

  for (const rate of rates) {
    await prisma.exchangeRate.upsert({
      where: { currency_validDate: { currency: rate.currency, validDate: today } },
      update: {},
      create: {
        currency: rate.currency,
        buyRate: rate.buyRate,
        sellRate: rate.sellRate,
        validDate: today,
        setById: admin.id,
      },
    })
    console.log(`✅ Taux ${rate.currency}: achat ${rate.buyRate} / vente ${rate.sellRate} DZD`)
  }

  console.log('\n🎉 Seed terminé avec succès!')
  console.log('─────────────────────────────────')
  console.log('Login admin : admin / Admin@2025!')
  console.log('─────────────────────────────────')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
