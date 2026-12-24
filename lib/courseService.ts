import { COURSES_API_URL } from './coursesApi';

// NEXT_PUBLIC_API_URL conservée pour compatibilité ; sinon la même URL que les autres appels à courses-api
const API_URL = (process.env.NEXT_PUBLIC_API_URL || COURSES_API_URL).replace(/\/$/, '');

/** Statut HTTP du cours vu par un apprenant : 404 = plus disponible, 0 = courses-api injoignable */
export async function getCourseStatusCode(slug: string): Promise<number> {
  try {
    const res = await fetch(`${API_URL}/api/courses/${encodeURIComponent(slug)}/`, { cache: 'no-store' });
    return res.status;
  } catch {
    return 0;
  }
}

export async function getCourseBySlug(slug: string) {
  try {
    const res = await fetch(`${API_URL}/api/courses/${slug}/`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error("Erreur lors de la récupération du cours :", error);
    return null;
  }
}
