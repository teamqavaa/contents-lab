import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo';

// robots.txt : pages publiques indexables ; espaces personnels et routes techniques exclus
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard', '/course/', '/carts', '/checkout', '/qavaa'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
