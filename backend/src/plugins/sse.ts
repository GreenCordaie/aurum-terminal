import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'

interface SSEClient {
    userId: string
    reply: any // FastifyReply
}

declare module 'fastify' {
    interface FastifyInstance {
        sse: {
            broadcast: (event: string, data: unknown) => void
            send: (userId: string, event: string, data: unknown) => void
            addClient: (client: SSEClient) => void
            removeClient: (userId: string) => void
        }
    }
}

const ssePlugin: FastifyPluginAsync = async (server) => {
    const clients = new Map<string, SSEClient>()

    const broadcast = (event: string, data: unknown) => {
        const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
        clients.forEach(client => {
            try { client.reply.raw.write(message) } catch { }
        })
    }

    const send = (userId: string, event: string, data: unknown) => {
        const client = clients.get(userId)
        if (client) {
            const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
            try { client.reply.raw.write(message) } catch { }
        }
    }

    const addClient = (client: SSEClient) => {
        clients.set(client.userId, client)
    }

    const removeClient = (userId: string) => {
        clients.delete(userId)
    }

    server.decorate('sse', { broadcast, send, addClient, removeClient })
}

export default fp(ssePlugin)
