import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      // Upload de la photo de profil depuis /dashboard/settings
      bodySizeLimit: '5mb',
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
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
