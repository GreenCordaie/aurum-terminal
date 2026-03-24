import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Pas d'exposition d'infos sur le serveur
  poweredByHeader: false,
  // Strict mode React
  reactStrictMode: true,
  // Variables d'environnement exposées au client
  env: {
    NEXT_PUBLIC_API_URL: process.env.API_URL ?? 'http://localhost:3001',
  },
}

export default nextConfig
