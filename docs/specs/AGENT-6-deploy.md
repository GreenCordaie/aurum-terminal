# AGENT 6 — Phase 5 : Déploiement VPS (Docker Compose Production)

## Contexte
Projet : Aurum Terminal
Repo : `C:\Users\PC\Documents\aurum-terminal`

## Tâche 1 : Dockerfile Backend

**Créer :** `backend/Dockerfile`

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

# Copier le code source
COPY . .

# Générer le client Prisma
RUN npx prisma generate

# Compiler TypeScript
RUN npm run build

# ─── Image finale ─────────────────────────────────────────────────────────

FROM node:22-alpine
WORKDIR /app

# Copier depuis le builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

# Variables d'environnement par défaut (overridées par docker-compose)
ENV NODE_ENV=production
ENV API_PORT=3001

EXPOSE 3001

CMD ["node", "dist/server.js"]
```

## Tâche 2 : Dockerfile Frontend

**Créer :** `frontend/Dockerfile`

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Copier le code source
COPY . .

# Build Next.js en mode standalone
RUN npm run build

# ─── Image finale ─────────────────────────────────────────────────────────

FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Next.js standalone output
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["node", "server.js"]
```

## Tâche 3 : Activer Next.js standalone output

**Modifier :** `frontend/next.config.js` (ou `next.config.ts`)

Lire d'abord le fichier. Ajouter `output: 'standalone'` dans la config :
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // ... reste de la config existante
}

module.exports = nextConfig
```

## Tâche 4 : docker-compose.prod.yml

**Créer :** `docker-compose.prod.yml` à la racine du repo

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: aurum_terminal
      POSTGRES_USER: aurum
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U aurum -d aurum_terminal"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - aurum_internal

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    env_file: .env.prod
    environment:
      NODE_ENV: production
    depends_on:
      postgres:
        condition: service_healthy
    # Migration auto + démarrage
    command: sh -c "npx prisma migrate deploy && node dist/server.js"
    expose:
      - "3001"
    networks:
      - aurum_internal

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: unless-stopped
    env_file: .env.prod
    environment:
      NODE_ENV: production
    depends_on:
      - backend
    expose:
      - "3000"
    networks:
      - aurum_internal

  nginx:
    image: nginx:1.25-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
      - nginx_cache:/var/cache/nginx
    depends_on:
      - backend
      - frontend
    networks:
      - aurum_internal

volumes:
  postgres_data:
  nginx_cache:

networks:
  aurum_internal:
    driver: bridge
```

## Tâche 5 : Configuration Nginx

**Créer :** `nginx/nginx.conf`

```nginx
events {
    worker_connections 1024;
}

http {
    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=30r/m;

    # Upstream
    upstream backend {
        server backend:3001;
    }

    upstream frontend {
        server frontend:3000;
    }

    # Redirection HTTP → HTTPS
    server {
        listen 80;
        server_name _;
        return 301 https://$host$request_uri;
    }

    # HTTPS — Application principale
    server {
        listen 443 ssl http2;
        server_name votre-domaine.com;  # À remplacer

        ssl_certificate     /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        # Sécurité
        add_header X-Frame-Options DENY;
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";

        # Frontend Next.js
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # API Backend
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # SSE — désactiver le buffering
        location /api/sse {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header Connection '';
            proxy_http_version 1.1;
            proxy_buffering off;
            proxy_cache off;
            proxy_read_timeout 86400s;
            chunked_transfer_encoding on;
        }

        # Assets statiques Next.js
        location /_next/static/ {
            proxy_pass http://frontend;
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

## Tâche 6 : .env.prod.example

**Créer :** `.env.prod.example`

```bash
# Base de données
DATABASE_URL=postgresql://aurum:CHANGE_ME@postgres:5432/aurum_terminal
POSTGRES_PASSWORD=CHANGE_ME_STRONG_PASSWORD

# JWT (générer avec: openssl rand -hex 32)
JWT_ACCESS_SECRET=CHANGE_ME_32_CHARS_MIN
JWT_REFRESH_SECRET=CHANGE_ME_32_CHARS_MIN_DIFFERENT
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# Application
NODE_ENV=production
API_PORT=3001
FRONTEND_URL=https://votre-domaine.com
NEXT_PUBLIC_API_URL=https://votre-domaine.com

# Telegram
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_GROUP_CHAT_ID=-100your_group_id

# QR Token
QR_TOKEN_TTL_MINUTES=10
```

## Tâche 7 : Script de déploiement

**Créer :** `scripts/deploy.sh`

```bash
#!/bin/bash
set -e

echo "🚀 Déploiement Aurum Terminal..."

# Vérifier que .env.prod existe
if [ ! -f .env.prod ]; then
  echo "❌ Fichier .env.prod manquant. Copier .env.prod.example et remplir les valeurs."
  exit 1
fi

# Pull dernières images
echo "📦 Build des images Docker..."
docker-compose -f docker-compose.prod.yml build --no-cache

# Arrêter l'ancienne version
echo "⏹️  Arrêt de l'ancienne version..."
docker-compose -f docker-compose.prod.yml down

# Démarrer la nouvelle version
echo "▶️  Démarrage..."
docker-compose -f docker-compose.prod.yml up -d

# Attendre que le backend soit prêt
echo "⏳ Attente démarrage backend..."
sleep 10

# Vérifier la santé
echo "🔍 Vérification santé..."
curl -f http://localhost/api/health || echo "⚠️ Health check échoué"

echo "✅ Déploiement terminé!"
```

## Tâche 8 : .dockerignore

**Créer :** `backend/.dockerignore`
```
node_modules
dist
.env
.env.*
*.log
```

**Créer :** `frontend/.dockerignore`
```
node_modules
.next
.env
.env.*
*.log
```

## Notes importantes
- Le dossier `nginx/ssl/` doit contenir `cert.pem` et `key.pem` — générés avec Let's Encrypt ou un certificat auto-signé pour dev
- Pour SSL auto-signé (dev) : `openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem`
- En production, utiliser Certbot avec Let's Encrypt
- Le `docker-compose.yml` existant reste pour le développement local
