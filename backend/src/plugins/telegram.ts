import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import { Bot, InlineKeyboard } from 'grammy'
import { eq } from 'drizzle-orm'
import Decimal from 'decimal.js'

declare module 'fastify' {
    interface FastifyInstance {
        telegram: {
            notifyNewOrder: (order: any) => Promise<void>
            notifyAssigned: (order: any) => Promise<void>
            sendValidationCode: (telegramUserId: string, code: string, orderRef: string) => Promise<void>
            notifyCompleted: (order: any) => Promise<void>
            notifyRejected: (order: any) => Promise<void>
        }
    }
}

const telegramPlugin: FastifyPluginAsync = async (server) => {
    const { orders, transactions } = server.schema
    const token = process.env.TELEGRAM_BOT_TOKEN
    const groupChatId = process.env.TELEGRAM_GROUP_CHAT_ID

    if (!token || !groupChatId) {
        server.log.warn('Telegram bot non configuré (TELEGRAM_BOT_TOKEN ou TELEGRAM_GROUP_CHAT_ID manquant)')
        server.decorate('telegram', {
            notifyNewOrder: async () => { },
            notifyAssigned: async () => { },
            sendValidationCode: async () => { },
            notifyCompleted: async () => { },
            notifyRejected: async () => { },
        })
        return
    }

    const bot = new Bot(token)

    const fmt = (val: string | number) => new Decimal(val).toFixed(2)
    const fmtNative = (val: string | number, decimals = 6) =>
        parseFloat(new Decimal(val).toFixed(decimals)).toString()

    // ── Notification: new order ─────────────────────────────────────────────────

    const notifyNewOrder = async (order: any) => {
        try {
            const tx = order.transaction
            const client = order.client

            // From the caissier POV: ACHAT = client sells to us, VENTE = client buys from us
            // tx.type is inverted: ACHAT order → tx.type = VENTE, VENTE order → tx.type = ACHAT
            const isAchat = tx.type === 'VENTE'  // caissier did ACHAT → tx recorded as VENTE
            const typeLabel = isAchat ? '📥 ACHAT (client vend)' : '📤 VENTE (client achète)'

            const lines: string[] = [
                `🔔 *Nouvel ordre* \`${order.reference}\``,
                `Type: ${typeLabel}`,
                ``,
                `👤 *Client*`,
                `Nom: ${client?.fullName ?? 'Passage'}`,
                client?.phone ? `Tél: ${client.phone}` : '',
                ``,
                `💰 *Transaction*`,
                `Montant: ${fmtNative(tx.amountNative)} ${tx.currency}`,
                `≈ ${fmt(tx.amountDzd)} DZD`,
                `Taux appliqué: ${fmt(tx.rateApplied)} DZD/${tx.currency}`,
            ]

            // For ACHAT (client sends us money): show our receiving account
            if (isAchat && tx.toAccount) {
                const acc = tx.toAccount
                lines.push(``, `🏦 *Compte à créditer (notre compte)*`)
                if (acc.label)      lines.push(`Compte: ${acc.label}`)
                if (acc.holderName) lines.push(`Titulaire: ${acc.holderName}`)
                if (acc.identifier) lines.push(`IBAN / Adresse: \`${acc.identifier}\``)
            }

            // For VENTE (we send to client): show client's recipient info
            if (!isAchat && tx.recipientAddress) {
                lines.push(``, `📨 *Destinataire (coordonnées client)*`)
                lines.push(`Adresse: \`${tx.recipientAddress}\``)
            }
            if (!isAchat && tx.fromAccount) {
                const acc = tx.fromAccount
                lines.push(``, `🏦 *Compte émetteur (notre compte)*`)
                if (acc.label)      lines.push(`Compte: ${acc.label}`)
                if (acc.identifier) lines.push(`Adresse: \`${acc.identifier}\``)
            }

            const keyboard = new InlineKeyboard()
                .text('✅ Valider', `validate:${order.id}`)
                .text('❌ Rejeter', `reject:${order.id}`)
                .text('⏳ En attente', `pending:${order.id}`)

            await bot.api.sendMessage(
                groupChatId!,
                lines.filter(l => l !== null && l !== undefined).join('\n'),
                { parse_mode: 'Markdown', reply_markup: keyboard }
            )

            // QR code photo:
            // ACHAT → QR de notre compte receveur (le client doit scanner pour envoyer)
            // VENTE → QR du client (on scanne pour envoyer vers lui)
            const qrUrl = isAchat
                ? tx.toAccount?.qrCodeUrl
                : (client?.qrCodeUrl ?? null)

            if (qrUrl) {
                await bot.api.sendPhoto(groupChatId!, qrUrl, {
                    caption: isAchat
                        ? `📥 QR notre compte — ${order.reference}`
                        : `📤 QR client destinataire — ${order.reference}`,
                }).catch(() => { /* skip if URL unreachable */ })
            }
        } catch (err) {
            server.log.error({ err }, 'Erreur notification Telegram')
        }
    }

    // ── Inline button callbacks ─────────────────────────────────────────────────

    bot.on('callback_query:data', async (ctx) => {
        const data = ctx.callbackQuery.data

        // ── Valider ──────────────────────────────────────────────────────────────
        if (data.startsWith('validate:')) {
            const orderId = data.replace('validate:', '')
            const order = await server.db.query.orders.findFirst({
                where: eq(orders.id, orderId),
                with: { transaction: true },
            })
            if (!order) return ctx.answerCallbackQuery('❌ Ordre introuvable')
            if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status)) {
                return ctx.answerCallbackQuery(`Ordre déjà ${order.status}`)
            }

            await server.db.update(orders)
                .set({ status: 'COMPLETED', updatedAt: new Date() })
                .where(eq(orders.id, orderId))

            await server.db.update(transactions)
                .set({ status: 'COMPLETED', updatedAt: new Date() })
                .where(eq(transactions.id, order.transactionId))

            server.sse.broadcast('order:completed', { orderId, reference: order.reference })
            await ctx.answerCallbackQuery('✅ Ordre validé')
            await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() })
            await ctx.reply(`✅ *${order.reference}* — Validé par ${ctx.from?.first_name ?? 'traiteur'}`, { parse_mode: 'Markdown' })
            return
        }

        // ── Rejeter ──────────────────────────────────────────────────────────────
        if (data.startsWith('reject:')) {
            const orderId = data.replace('reject:', '')
            const order = await server.db.query.orders.findFirst({
                where: eq(orders.id, orderId),
            })
            if (!order) return ctx.answerCallbackQuery('❌ Ordre introuvable')
            if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status)) {
                return ctx.answerCallbackQuery(`Ordre déjà ${order.status}`)
            }

            await server.db.update(orders)
                .set({ status: 'REJECTED', rejectionReason: `Rejeté via Telegram par ${ctx.from?.first_name ?? 'traiteur'}`, updatedAt: new Date() })
                .where(eq(orders.id, orderId))

            await server.db.update(transactions)
                .set({ status: 'CANCELLED', updatedAt: new Date() })
                .where(eq(transactions.id, order.transactionId))

            server.sse.broadcast('order:rejected', { orderId, reference: order.reference, reason: 'Rejeté via Telegram' })
            await ctx.answerCallbackQuery('❌ Ordre rejeté')
            await ctx.editMessageReplyMarkup({ reply_markup: new InlineKeyboard() })
            await ctx.reply(`❌ *${order.reference}* — Rejeté par ${ctx.from?.first_name ?? 'traiteur'}`, { parse_mode: 'Markdown' })
            return
        }

        // ── En attente de paiement ────────────────────────────────────────────────
        if (data.startsWith('pending:')) {
            const orderId = data.replace('pending:', '')
            const order = await server.db.query.orders.findFirst({
                where: eq(orders.id, orderId),
            })
            if (!order) return ctx.answerCallbackQuery('❌ Ordre introuvable')
            if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status)) {
                return ctx.answerCallbackQuery(`Ordre déjà ${order.status}`)
            }

            await server.db.update(orders)
                .set({ status: 'A_RECUPERER', updatedAt: new Date() })
                .where(eq(orders.id, orderId))

            server.sse.broadcast('order:status_changed', { orderId, reference: order.reference, status: 'A_RECUPERER' })
            await ctx.answerCallbackQuery('⏳ En attente de paiement')
            // Keep buttons active — traiteur can still validate/reject later
            await ctx.reply(`⏳ *${order.reference}* — En attente de paiement`, { parse_mode: 'Markdown' })
            return
        }
    })

    // ── Legacy commands ─────────────────────────────────────────────────────────

    bot.command('start', ctx => ctx.reply('🏦 Aurum Terminal Bot — Traitement des ordres\n\nUtilisez les boutons sous chaque nouvelle commande pour valider, rejeter ou mettre en attente.'))

    // ── Other notification helpers ──────────────────────────────────────────────

    const notifyAssigned = async (order: any) => {
        try {
            await bot.api.sendMessage(groupChatId!, `👤 Ordre ${order.reference} pris en charge.`)
        } catch { }
    }

    const sendValidationCode = async (telegramUserId: string, code: string, orderRef: string) => {
        try {
            await bot.api.sendMessage(telegramUserId, [
                `🔐 *Code de validation* pour l'ordre ${orderRef}`,
                `Code: \`${code}\``,
            ].join('\n'), { parse_mode: 'Markdown' })
        } catch { }
    }

    const notifyCompleted = async (order: any) => {
        try {
            await bot.api.sendMessage(groupChatId!, `✅ Ordre ${order.reference} complété.`)
        } catch { }
    }

    const notifyRejected = async (order: any) => {
        try {
            await bot.api.sendMessage(groupChatId!, `❌ Ordre ${order.reference} rejeté. Raison: ${order.rejectionReason || 'Non précisée'}`)
        } catch { }
    }

    bot.start().catch(err => server.log.error('Erreur démarrage bot Telegram:', err))

    server.decorate('telegram', { notifyNewOrder, notifyAssigned, sendValidationCode, notifyCompleted, notifyRejected })

    server.addHook('onClose', async () => {
        await bot.stop()
    })
}

export default fp(telegramPlugin)
