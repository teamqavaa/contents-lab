// Métadonnées SEO communes : nom du site et descriptions des pages (≤ 160 caractères).

export const SITE_NAME = 'Ignite';

/** Description de repli : pages sans description propre (pages privées, non indexées). */
export const DEFAULT_DESCRIPTION =
  'Ignite is a learning platform with courses, career tracks and hands-on coding labs to build practical skills.';

export const PAGE_DESCRIPTIONS = {
  home: 'Build in-demand skills with Ignite: online courses, step-by-step career tracks and hands-on coding labs. Learn it, practise it, and track your progress.',
  courses:
    'Browse Ignite courses: filter by topic and level, preview free lessons and learn at your own pace with practical, hands-on exercises.',
  careerTracks:
    'Pick an Ignite career track and follow it step by step: ordered modules, lessons and hands-on labs that take you from beginner to job-ready.',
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
