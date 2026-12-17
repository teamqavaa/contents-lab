import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      // Uploads : photo de profil (settings), miniature de cours (2 MB) et pièces jointes de leçon (10 MB)
      bodySizeLimit: '11mb',
    },
  },
  // URL canonique unique : www.learn2ignite.com → https://learn2ignite.com (308, chemin et query conservés).
  // Le HTTP → HTTPS est fait en amont par le mappage de domaine Cloud Run.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.learn2ignite.com' }],
        destination: 'https://learn2ignite.com/:path*',
        permanent: true,
      },
    ];
  },
  // Production : le navigateur charge en HTTPS toute ressource déclarée en http:// (images d'API,
  // contenu de leçon…) au lieu de la bloquer comme contenu mixte. Pas en dev : la pile locale est en HTTP.
  async headers() {
    if (process.env.NODE_ENV !== 'production') return [];
    return [
      {
        source: '/:path*',
        headers: [{ key: 'Content-Security-Policy', value: 'upgrade-insecure-requests' }],
      },
    ];
  },
  images: {
    // Dev seulement : next/image refuse sinon les miniatures servies par courses-api sur localhost
    dangerouslyAllowLocalIP: process.env.NODE_ENV === 'development',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      // Fichiers envoyés par les instructeurs, stockés par courses-api (GET /api/files/<id>/) sur Cloud Run
      {
        protocol: 'https',
        hostname: '*.a.run.app',
        pathname: '/api/files/**',
      },
      // Pile locale (courses-api sur :8080)
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/api/files/**',
      },
    ],
  },
};

export default nextConfig;
