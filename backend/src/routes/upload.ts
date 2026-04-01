import { FastifyPluginAsync } from 'fastify'
import { randomUUID } from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { createWriteStream } from 'node:fs'
import { join, extname } from 'node:path'
import { requireAuth } from '../middleware/auth'

const UPLOADS_DIR = join(process.cwd(), 'public', 'uploads')
const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

const uploadRoutes: FastifyPluginAsync = async (server) => {
  server.post(
    '/',
    { preHandler: requireAuth },
    async (request, reply) => {
      const data = await request.file({ limits: { fileSize: MAX_FILE_SIZE } })
      if (!data) return reply.status(400).send({ message: 'Aucun fichier reçu' })

      const ext = extname(data.filename).toLowerCase()
      if (!ALLOWED_EXTS.includes(ext)) {
        return reply.status(400).send({ message: 'Format non autorisé (jpg, png, gif, webp)' })
      }

      const filename = `${randomUUID()}${ext}`
      const filePath = join(UPLOADS_DIR, filename)

      await pipeline(data.file, createWriteStream(filePath))

      const apiPort = process.env.API_PORT ?? 3001
      const url = `/uploads/${filename}`

      return reply.send({ url })
    }
  )
}

export default uploadRoutes
