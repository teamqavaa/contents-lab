import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      // Upload de la photo de profil depuis /dashboard/settings
      bodySizeLimit: '5mb',
    },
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
