FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Generate Drizzle client (if needed, though Drizzle often doesn't need explicit generation like Prisma)
# RUN npm run db:generate

# Compile TypeScript
RUN npm run build

# ─── Final image ─────────────────────────────────────────────────────────

FROM node:22-alpine
WORKDIR /app

# Copy from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
# Copy Drizzle migrations if they exist
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/package.json ./package.json

# Default env variables (overridden by docker-compose)
ENV NODE_ENV=production
ENV API_PORT=3001

EXPOSE 3001

CMD ["node", "dist/server.js"]
