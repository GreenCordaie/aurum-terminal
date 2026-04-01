import { PrismaClient, OrderStatus, WalletType } from '@prisma/client'
import { faker } from '@faker-js/faker'

const prisma = new PrismaClient()

async function main() {
    console.log('🚀 Starting Data Enrichment...')

    // 1. Get existing data
    const admin = await prisma.user.findFirst({ where: { username: 'admin' } })
    if (!admin) {
        console.error('❌ Admin user not found. Please run seed first.')
        return
    }

    const wallets = await prisma.wallet.findMany()

    // 2. Create 25 Clients
    console.log('👥 Creating 25 Clients...')
    const clients = []
    for (let i = 0; i < 25; i++) {
        const client = await prisma.client.create({
            data: {
                fullName: faker.person.fullName().toUpperCase(),
                phone: faker.phone.number({ style: 'international' }),
                email: faker.internet.email(),
                idType: faker.helpers.arrayElement(['CNI', 'PASSEPORT', 'PERMIS']),
                idNumber: faker.string.alphanumeric(10).toUpperCase(),
                notes: faker.lorem.sentence(),
            }
        })
        clients.push(client)
    }

    // 3. Ensure 2 accounts per wallet
    console.log('🏦 Ensuring 2 accounts per wallet...')
    for (const wallet of wallets) {
        const accounts = await prisma.account.findMany({ where: { walletId: wallet.id } })
        if (accounts.length < 2) {
            await prisma.account.create({
                data: {
                    walletId: wallet.id,
                    label: `Compte Secondaire ${wallet.label}`,
                    identifier: wallet.type === WalletType.BINANCE ? faker.string.numeric(9) :
                        wallet.type === WalletType.REDOTPAY ? faker.internet.email() :
                            wallet.type === WalletType.EUR_VIREMENT ? faker.finance.iban() : null
                }
            })
        }
    }

    const allAccounts = await prisma.account.findMany()

    // 4. Create 60 Orders across last 30 days
    console.log('📦 Creating 60 Orders...')
    const orderStatuses = [OrderStatus.PENDING, OrderStatus.PROCESSING, OrderStatus.COMPLETED, OrderStatus.REJECTED]
    const types = ['ACHAT', 'VENTE']

    for (let i = 0; i < 60; i++) {
        const type = faker.helpers.arrayElement(types)
        const wallet = faker.helpers.arrayElement(wallets)
        const client = faker.helpers.arrayElement(clients)
        const orderStatus = faker.helpers.arrayElement(orderStatuses)
        const amountNative = faker.number.float({ min: 100, max: 5000, fractionDigits: 2 })
        const rateApplied = type === 'ACHAT' ? 245 : 248
        const amountDzd = amountNative * rateApplied

        const date = faker.date.recent({ days: 30 })

        const account = allAccounts.find(a => a.walletId === wallet.id)
        const reference = `ORD-${Math.random().toString(36).substring(7).toUpperCase()}`
        const txnReference = `TXN-${Math.random().toString(36).substring(7).toUpperCase()}`

        // A. Create Transaction
        const transaction = await prisma.transaction.create({
            data: {
                reference: txnReference,
                type: type as any,
                status: orderStatus === OrderStatus.COMPLETED ? 'COMPLETED' :
                    orderStatus === OrderStatus.REJECTED ? 'CANCELLED' : 'PENDING',
                clientId: client.id,
                // walletId is NOT part of Transaction model based on schema provided (checking schema again...)
                // Wait, checking schema: Transaction model does NOT have walletId field, it has fromAccountId and toAccountId.
                fromAccountId: type === 'VENTE' ? account?.id : null,
                toAccountId: type === 'ACHAT' ? account?.id : null,
                createdById: admin.id,
                currency: wallet.currency,
                amountNative,
                rateApplied,
                amountDzd,
                amountRemaining: 0,
                amountPaid: amountDzd,
                createdAt: date,
                updatedAt: date,
            }
        })

        // B. Create Order linked to Transaction
        await prisma.order.create({
            data: {
                reference,
                transactionId: transaction.id,
                clientId: client.id,
                status: orderStatus,
                createdById: admin.id,
                assignedToId: orderStatus !== OrderStatus.PENDING ? admin.id : null,
                assignedAt: orderStatus !== OrderStatus.PENDING ? date : null,
                processedAt: (orderStatus === OrderStatus.COMPLETED || orderStatus === OrderStatus.REJECTED) ? date : null,
                rejectionReason: orderStatus === OrderStatus.REJECTED ? 'Fonds non reçus' : null,
                validationCode: orderStatus === OrderStatus.PROCESSING ? faker.string.alphanumeric(6).toUpperCase() : null,
                createdAt: date,
                updatedAt: date,
            }
        })
    }

    console.log('✅ Data Enrichment Complete!')
}

main()
    .catch(e => { console.error('❌ Script failed:', e); process.exit(1) })
    .finally(() => prisma.$disconnect())
