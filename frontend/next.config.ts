import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Standalone output for Docker deployment
  output: 'standalone',
  // Pas d'exposition d'infos sur le serveur
  poweredByHeader: false,
  // Strict mode React
  reactStrictMode: true,
}

export default nextConfig
