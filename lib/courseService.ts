import { COURSES_API_URL } from './coursesApi';

// NEXT_PUBLIC_API_URL conservée pour compatibilité ; sinon la même URL que les autres appels à courses-api
const API_URL = (process.env.NEXT_PUBLIC_API_URL || COURSES_API_URL).replace(/\/$/, '');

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
