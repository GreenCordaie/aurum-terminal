import {
    pgTable,
    text,
    timestamp,
    boolean,
    decimal,
    integer,
    jsonb,
    primaryKey,
    unique,
    pgEnum,
    date,
    uuid
} from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// ─── ENUMS ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum('UserRole', ['ADMIN', 'AGENT', 'TRAITEUR'])
export const walletTypeEnum = pgEnum('WalletType', [
    'ESPECE_USD', 'ESPECE_EUR', 'ESPECE_CAD',
    'EUR_VIREMENT', 'REDOTPAY', 'BINANCE'
])
export const transactionTypeEnum = pgEnum('TransactionType', [
    'ACHAT', 'VENTE', 'TRANSFERT_INTERNE', 'TRANSFERT_RESEAU',
    'ESPECE_DEPOT', 'ESPECE_RETRAIT'
])
export const transactionStatusEnum = pgEnum('TransactionStatus', [
    'PENDING', 'PAID_PROCESSING', 'PARTIAL', 'COMPLETED', 'CANCELLED'
])
export const tokenStatusEnum = pgEnum('TokenStatus', [
    'GENERATED', 'LOCKED', 'CONSUMED', 'EXPIRED'
])
export const orderStatusEnum = pgEnum('OrderStatus', [
    'PENDING', 'ASSIGNED', 'PROCESSING', 'PARTIAL', 'A_RECUPERER', 'COMPLETED', 'REJECTED'
])
export const networkTypeEnum = pgEnum('NetworkType', ['INTERNAL', 'BEP20', 'TRC20'])

// ─── TABLES ──────────────────────────────────────────────────────────────────

export const users = pgTable('users', {
    id: text('id').primaryKey().default(sql`cuid()`), // Note: Drizzle doesn't have native cuid, I'll use text for now and manage in code or use uuid
    username: text('username').unique().notNull(),
    email: text('email').unique().notNull(),
    passwordHash: text('password_hash').notNull(),
    role: userRoleEnum('role').default('AGENT').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const refreshTokens = pgTable('refresh_tokens', {
    id: text('id').primaryKey(),
    token: text('token').unique().notNull(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const wallets = pgTable('wallets', {
    id: text('id').primaryKey(),
    type: walletTypeEnum('type').unique().notNull(),
    label: text('label').notNull(),
    currency: text('currency').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const accounts = pgTable('accounts', {
    id: text('id').primaryKey(),
    walletId: text('wallet_id').notNull().references(() => wallets.id),
    label: text('label').notNull(),
    holderName: text('holder_name'),
    identifier: text('identifier'),
    qrCodeUrl: text('qr_code_url'),
    balanceDzd: decimal('balance_dzd', { precision: 20, scale: 8 }).default('0').notNull(),
    balanceNative: decimal('balance_native', { precision: 20, scale: 8 }).default('0').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const exchangeRates = pgTable('exchange_rates', {
    id: text('id').primaryKey(),
    currency: text('currency').notNull(),
    buyRate: decimal('buy_rate', { precision: 20, scale: 8 }).notNull(),
    sellRate: decimal('sell_rate', { precision: 20, scale: 8 }).notNull(),
    validDate: date('valid_date').notNull(),
    setById: text('set_by_id').notNull().references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
    unq: unique().on(t.currency, t.validDate)
}))

export const clientRates = pgTable('client_rates', {
    id: text('id').primaryKey(),
    clientId: text('client_id').notNull().references(() => clients.id),
    currency: text('currency').notNull(),
    buyRate: decimal('buy_rate', { precision: 20, scale: 8 }),
    sellRate: decimal('sell_rate', { precision: 20, scale: 8 }),
    note: text('note'),
    setById: text('set_by_id').notNull().references(() => users.id),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const clients = pgTable('clients', {
    id: text('id').primaryKey(),
    fullName: text('full_name').notNull(),
    phone: text('phone').unique(),
    email: text('email').unique(),
    idNumber: text('id_number'),
    idType: text('id_type'),
    address: text('address'),
    iban: text('iban'),
    binanceId: text('binance_id'),
    redotPayId: text('redotpay_id'),
    qrCodeUrl: text('qr_code_url'),
    idCardUrl: text('id_card_url'),
    notes: text('notes'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const clientBalances = pgTable('client_balances', {
    id: text('id').primaryKey(),
    clientId: text('client_id').notNull().references(() => clients.id),
    currency: text('currency').notNull(),
    balance: decimal('balance', { precision: 20, scale: 8 }).default('0').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
    unq: unique().on(t.clientId, t.currency)
}))

export const transactions = pgTable('transactions', {
    id: text('id').primaryKey(),
    reference: text('reference').unique().notNull(),
    type: transactionTypeEnum('type').notNull(),
    status: transactionStatusEnum('status').default('PENDING').notNull(),
    clientId: text('client_id').references(() => clients.id),
    fromAccountId: text('from_account_id').references(() => accounts.id),
    toAccountId: text('to_account_id').references(() => accounts.id),
    createdById: text('created_by_id').notNull().references(() => users.id),
    amountNative: decimal('amount_native', { precision: 20, scale: 8 }).notNull(),
    currency: text('currency').notNull(),
    rateApplied: decimal('rate_applied', { precision: 20, scale: 8 }).notNull(),
    amountDzd: decimal('amount_dzd', { precision: 20, scale: 8 }).notNull(),
    feeDzd: decimal('fee_dzd', { precision: 20, scale: 8 }).default('0').notNull(),
    amountPaid: decimal('amount_paid', { precision: 20, scale: 8 }).default('0').notNull(),
    amountRemaining: decimal('amount_remaining', { precision: 20, scale: 8 }).notNull(),
    network: networkTypeEnum('network'),
    recipientAddress: text('recipient_address'),
    proofImageUrl: text('proof_image_url'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const transactionPayments = pgTable('transaction_payments', {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id').notNull().references(() => transactions.id),
    amountDzd: decimal('amount_dzd', { precision: 20, scale: 8 }).notNull(),
    method: text('method').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const transactionTokens = pgTable('transaction_tokens', {
    id: text('id').primaryKey(),
    token: text('token').unique().notNull(),
    transactionId: text('transaction_id').unique().references(() => transactions.id),
    status: tokenStatusEnum('status').default('GENERATED').notNull(),
    customRate: jsonb('custom_rate'),
    createdById: text('created_by_id').references(() => users.id),
    deviceFingerprint: text('device_fingerprint'),
    ipAddress: text('ip_address'),
    sessionId: text('session_id'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const orders = pgTable('orders', {
    id: text('id').primaryKey(),
    reference: text('reference').unique().notNull(),
    transactionId: text('transaction_id').unique().notNull().references(() => transactions.id),
    clientId: text('client_id').references(() => clients.id),
    status: orderStatusEnum('status').default('PENDING').notNull(),
    createdById: text('created_by_id').notNull().references(() => users.id),
    assignedToId: text('assigned_to_id').references(() => users.id),
    telegramMessageId: text('telegram_message_id'),
    telegramChatId: text('telegram_chat_id'),
    rejectionReason: text('rejection_reason'),
    validationCode: text('validation_code'),
    assignedAt: timestamp('assigned_at', { withTimezone: true }),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const auditLogs = pgTable('audit_logs', {
    id: text('id').primaryKey(),
    action: text('action').notNull(),
    userId: text('user_id').references(() => users.id),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    payload: jsonb('payload'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ─── RELATIONS ───────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
    refreshTokens: many(refreshTokens),
    auditLogs: many(auditLogs),
    transactionsCreated: many(transactions),
    ordersCreated: many(orders, { relationName: 'OrderCreatedBy' }),
    ordersAssigned: many(orders, { relationName: 'AssignedTo' }),
    exchangeRatesSet: many(exchangeRates),
    tokensGenerated: many(transactionTokens),
    ratesCustom: many(clientRates),
}))

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
    user: one(users, {
        fields: [refreshTokens.userId],
        references: [users.id],
    }),
}))

export const walletsRelations = relations(wallets, ({ many }) => ({
    accounts: many(accounts),
}))

export const accountsRelations = relations(accounts, ({ one, many }) => ({
    wallet: one(wallets, {
        fields: [accounts.walletId],
        references: [wallets.id],
    }),
    transactionsFrom: many(transactions, { relationName: 'FromAccount' }),
    transactionsTo: many(transactions, { relationName: 'ToAccount' }),
}))

export const exchangeRatesRelations = relations(exchangeRates, ({ one }) => ({
    setBy: one(users, {
        fields: [exchangeRates.setById],
        references: [users.id],
    }),
}))

export const clientRatesRelations = relations(clientRates, ({ one }) => ({
    client: one(clients, {
        fields: [clientRates.clientId],
        references: [clients.id],
    }),
    setBy: one(users, {
        fields: [clientRates.setById],
        references: [users.id],
    }),
}))

export const clientsRelations = relations(clients, ({ many }) => ({
    transactions: many(transactions),
    balances: many(clientBalances),
    customRates: many(clientRates),
    orders: many(orders),
}))

export const clientBalancesRelations = relations(clientBalances, ({ one }) => ({
    client: one(clients, {
        fields: [clientBalances.clientId],
        references: [clients.id],
    }),
}))

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
    client: one(clients, {
        fields: [transactions.clientId],
        references: [clients.id],
    }),
    fromAccount: one(accounts, {
        fields: [transactions.fromAccountId],
        references: [accounts.id],
        relationName: 'FromAccount',
    }),
    toAccount: one(accounts, {
        fields: [transactions.toAccountId],
        references: [accounts.id],
        relationName: 'ToAccount',
    }),
    createdBy: one(users, {
        fields: [transactions.createdById],
        references: [users.id],
    }),
    payments: many(transactionPayments),
    token: one(transactionTokens),
    order: one(orders),
}))

export const transactionPaymentsRelations = relations(transactionPayments, ({ one }) => ({
    transaction: one(transactions, {
        fields: [transactionPayments.transactionId],
        references: [transactions.id],
    }),
}))

export const transactionTokensRelations = relations(transactionTokens, ({ one }) => ({
    transaction: one(transactions, {
        fields: [transactionTokens.transactionId],
        references: [transactions.id],
    }),
    createdBy: one(users, {
        fields: [transactionTokens.createdById],
        references: [users.id],
    }),
}))

export const ordersRelations = relations(orders, ({ one }) => ({
    transaction: one(transactions, {
        fields: [orders.transactionId],
        references: [transactions.id],
    }),
    client: one(clients, {
        fields: [orders.clientId],
        references: [clients.id],
    }),
    createdBy: one(users, {
        fields: [orders.createdById],
        references: [users.id],
        relationName: 'OrderCreatedBy',
    }),
    assignedTo: one(users, {
        fields: [orders.assignedToId],
        references: [users.id],
        relationName: 'AssignedTo',
    }),
}))

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
    user: one(users, {
        fields: [auditLogs.userId],
        references: [users.id],
    }),
}))
