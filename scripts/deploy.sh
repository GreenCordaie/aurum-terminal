#!/bin/bash
set -e

echo "🚀 Déploiement Aurum Terminal..."

# Vérifier que .env.prod existe
if [ ! -f .env.prod ]; then
  echo "❌ Fichier .env.prod manquant. Copier .env.prod.example et remplir les valeurs."
  exit 1
fi

# Build des images Docker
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
