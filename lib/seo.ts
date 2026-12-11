// Métadonnées SEO communes : nom du site et descriptions des pages (≤ 160 caractères).

export const SITE_NAME = 'Ignite';

/** URL publique canonique (robots.txt, sitemap, aperçus de partage). */
export const SITE_URL = (process.env.SITE_URL || 'https://learn2ignite.com').replace(/\/$/, '');

/** Description de repli : pages sans description propre (pages privées, non indexées). */
export const DEFAULT_DESCRIPTION =
  'Ignite is a learning platform with courses, career tracks and hands-on coding labs to build practical skills.';

export const PAGE_DESCRIPTIONS = {
  home: 'Build in-demand skills with Ignite: online courses, step-by-step career tracks and hands-on coding labs. Learn it, practise it, and track your progress.',
  courses:
    'Browse Ignite courses: filter by topic and level, preview free lessons and learn at your own pace with practical, hands-on exercises.',
  careerTracks:
    'Pick an Ignite career track and follow it step by step: ordered modules, lessons and hands-on labs that take you from beginner to job-ready.',
  labs: 'Practise in Ignite labs: write real code in the browser, run the checks, get hints and track your progress step by step.',
  privacy: 'How Ignite collects, uses and protects your personal data, and how to export or delete your account.',
  terms: 'The terms that apply when you create an Ignite account, buy a course and use the platform.',
  status: 'Live status of the Ignite platform: website, sign-in service and courses API.',
} as const;

const MAX_DESCRIPTION = 160;

/** Description d'une page à partir d'un texte libre : espaces normalisés, coupée sur un mot. */
export function metaDescription(...candidates: (string | null | undefined)[]): string | undefined {
  const text = candidates.map((c) => (c ?? '').replace(/\s+/g, ' ').trim()).find(Boolean);
  if (!text) return undefined;
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

interface CourseSeoInput {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  level?: string | null;
}

interface Totals {
  modules: number;
  lessons: number;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Résumé exploitable : ignore un sous-titre/une description vide ou qui répète le titre. */
function courseSummary({ title, subtitle, description }: CourseSeoInput): string {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return (
    [subtitle, description]
      .map((c) => (c ?? '').replace(/\s+/g, ' ').trim())
      .find((c) => c.length >= 40 && norm(c) !== norm(title)) ?? ''
  );
}

function levelLabel(level?: string | null): string {
  if (!level || level === 'all') return 'all-levels';
  return level.toLowerCase();
}

/** Page /courses/<slug> : résumé du cours, sinon phrase construite à partir de ses données. */
export function courseDescription(course: CourseSeoInput, totals: Totals): string {
  const summary = courseSummary(course);
  if (summary) return metaDescription(summary)!;
  return metaDescription(
    `${course.title}: a ${levelLabel(course.level)} course on ${SITE_NAME} with ${plural(totals.lessons, 'lesson')} ` +
      'and hands-on practice. Preview the curriculum and enrol today.',
  )!;
}

/** Page /career-tracks/<slug> : formulée comme un parcours, distincte de la page du cours. */
export function trackDescription(course: CourseSeoInput, totals: Totals): string {
  const summary = courseSummary(course);
  return metaDescription(
    `Follow the ${course.title} learning path on ${SITE_NAME} step by step: ` +
      `${plural(totals.modules, 'module')}, ${plural(totals.lessons, 'lesson')}.${summary ? ` ${summary}` : ''}`,
  )!;
}

/**
 * Aperçu de partage (Open Graph / Twitter) d'une page de contenu. L'image n'est reprise que si c'est
 * une URL http(s) absolue : sinon l'image par défaut du site (app/opengraph-image.tsx) s'applique.
 */
export function shareMetadata(input: { title: string; description?: string; path: string; image?: string | null }) {
  const image = input.image && /^https?:\/\//.test(input.image) ? input.image : undefined;
  return {
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.path,
      ...(image ? { images: [{ url: image, alt: input.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: input.title,
      description: input.description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
