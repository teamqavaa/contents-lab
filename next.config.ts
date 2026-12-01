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
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // URL canonique : www.learn2ignite.com → https://learn2ignite.com (même chemin et paramètres)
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
};

export default nextConfig;
