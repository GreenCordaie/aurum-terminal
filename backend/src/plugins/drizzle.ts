import fp from 'fastify-plugin'
import { FastifyPluginAsync } from 'fastify'
import { db } from '../db'
import * as schema from '../db/schema'

declare module 'fastify' {
    interface FastifyInstance {
        db: typeof db
        schema: typeof schema
    }
}

const drizzlePlugin: FastifyPluginAsync = fp(async (server) => {
    server.decorate('db', db)
    server.decorate('schema', schema)

    // Optionally perform health check or migrations on startup
})

export default drizzlePlugin
