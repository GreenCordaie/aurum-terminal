import 'dotenv/config'
import Fastify from 'fastify'
import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyJwt from '@fastify/jwt'
import fastifyCookie from '@fastify/cookie'
import fastifyRateLimit from '@fastify/rate-limit'

import prismaPlugin from './plugins/prisma'
import authRoutes     from './routes/auth'
import tokenRoutes    from './routes/tokens'
import ratesRoutes    from './routes/rates'
import clientRoutes   from './routes/clients'
import ordersRoutes   from './routes/orders'
import walletsRoutes  from './routes/wallets'
import usersRoutes    from './routes/users'
import analyticsRoutes from './routes/analytics'
import workflowRoutes  from './routes/workflow'

const server = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'development' ? 'info' : 'warn',
    transport: process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
  trustProxy: true,
})

async function bootstrap() {
  // ─── Sécurité ──────────────────────────────────────────────────────────────
  await server.register(fastifyHelmet, {
    contentSecurityPolicy: false, // géré par Next.js côté front
  })

  await server.register(fastifyCors, {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })

  await server.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({ message: 'Trop de requêtes, réessayez dans une minute' }),
  })

  // ─── Auth ──────────────────────────────────────────────────────────────────
  await server.register(fastifyCookie)

  await server.register(fastifyJwt, {
    secret: process.env.JWT_ACCESS_SECRET ?? 'dev_secret_change_me_in_production',
    cookie: { cookieName: 'refresh_token', signed: false },
  })

  // ─── Base de données ───────────────────────────────────────────────────────
  await server.register(prismaPlugin)

  // ─── Routes ────────────────────────────────────────────────────────────────
  server.register(authRoutes,      { prefix: '/api/auth'      })
  server.register(tokenRoutes,     { prefix: '/api/tokens'    })
  server.register(ratesRoutes,     { prefix: '/api/rates'     })
  server.register(clientRoutes,    { prefix: '/api/clients'   })
  server.register(ordersRoutes,    { prefix: '/api/orders'    })
  server.register(walletsRoutes,   { prefix: '/api/wallets'   })
  server.register(usersRoutes,     { prefix: '/api/users'     })
  server.register(analyticsRoutes, { prefix: '/api/analytics' })
  server.register(workflowRoutes,  { prefix: '/api/workflow'  })

  // Route de santé
  server.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))

  // Toute route inconnue → 404 générique (pas d'infos)
  server.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ message: 'Not found' })
  })

  // ─── Démarrage ─────────────────────────────────────────────────────────────
  const port = Number(process.env.API_PORT ?? 3001)
  await server.listen({ port, host: '0.0.0.0' })
  server.log.info(`Aurum Terminal API démarré sur le port ${port}`)
}

bootstrap().catch((err) => {
  console.error('Erreur démarrage serveur:', err)
  process.exit(1)
})
