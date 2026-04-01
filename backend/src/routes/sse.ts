import { FastifyPluginAsync } from 'fastify'
import { requireAuth } from '../middleware/auth'

const sseRoutes: FastifyPluginAsync = async (server) => {
    // Accept token from query param for EventSource (no custom headers support)
    server.addHook('preHandler', async (request) => {
        const tokenFromQuery = (request.query as any).token
        if (tokenFromQuery && !request.headers.authorization) {
            request.headers.authorization = `Bearer ${tokenFromQuery}`
        }
    })

    server.get(
        '/',
        { preHandler: requireAuth },
        async (request, reply) => {
            const userId = request.user!.sub

            // SSE headers
            reply.raw.writeHead(200, {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': process.env.FRONTEND_URL ?? 'http://localhost:3000',
                'Access-Control-Allow-Credentials': 'true',
            })

            // Initial connection message
            reply.raw.write(`event: connected\ndata: ${JSON.stringify({ userId })}\n\n`)

            // Register client
            server.sse.addClient({ userId, reply })

            // Heartbeat every 30s
            const heartbeat = setInterval(() => {
                try {
                    reply.raw.write(`: heartbeat\n\n`)
                } catch {
                    clearInterval(heartbeat)
                }
            }, 30000)

            // Cleanup on disconnect
            request.raw.on('close', () => {
                clearInterval(heartbeat)
                server.sse.removeClient(userId)
            })

            // Keep connection open
            await new Promise(() => { })
        }
    )
}

export default sseRoutes
