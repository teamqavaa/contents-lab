import type { MetadataRoute } from 'next';

import { getPublishedCourses } from '@/actions/catalog';
import { SITE_URL } from '@/lib/seo';

// Généré à chaque demande (les cours sont lus sans cache) : nouveaux cours publiés inclus aussitôt
export const dynamic = 'force-dynamic';

// Labs exclus : /labs et /labs/<slug> demandent une connexion
const STATIC_PAGES = ['', '/courses', '/career-tracks', '/refund-policy', '/privacy', '/terms', '/status'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Une API injoignable ne doit pas casser le sitemap : on garde au moins les pages fixes
  const courses = await getPublishedCourses(5000).catch(() => []);

  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'weekly',
    priority: path === '' ? 1 : 0.7,
  }));

  for (const course of courses) {
    const lastModified = course.updated_at ? new Date(course.updated_at) : undefined;
    pages.push(
      { url: `${SITE_URL}/courses/${course.slug}`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
      { url: `${SITE_URL}/career-tracks/${course.slug}`, lastModified, changeFrequency: 'weekly', priority: 0.6 },
    );
  }
  return pages;
}
