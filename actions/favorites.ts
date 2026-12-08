'use server';

// Favoris de l'utilisateur connecté, enregistrés par courses-api (GET/POST /api/favorites/,
// DELETE /api/favorites/<course_id>/) : ils survivent au rechargement de la page.
import { cookies } from 'next/headers';

import { COURSES_API_URL } from '@/lib/coursesApi';

export type FavoriteResult = { ok: true } | { ok: false; needsLogin?: boolean };

async function bearer(): Promise<string | null> {
  return (await cookies()).get('access_token')?.value ?? null;
}

/** Ids des cours en favori ; null si l'utilisateur n'est pas connecté (ou API indisponible). */
export async function getMyFavoriteIds(): Promise<string[] | null> {
  const token = await bearer();
  if (!token) return null;
  try {
    const res = await fetch(`${COURSES_API_URL}/api/favorites/`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data: { course_id: string }[] = await res.json();
    return data.map((favorite) => favorite.course_id);
  } catch {
    return null;
  }
}

/** Ajoute (favorite = true) ou retire un cours des favoris. */
export async function setFavoriteAction(courseId: string, favorite: boolean): Promise<FavoriteResult> {
  const token = await bearer();
  if (!token) return { ok: false, needsLogin: true };
  try {
    const res = favorite
      ? await fetch(`${COURSES_API_URL}/api/favorites/`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ course_id: courseId }),
          cache: 'no-store',
        })
      : await fetch(`${COURSES_API_URL}/api/favorites/${encodeURIComponent(courseId)}/`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
    if (res.status === 401 || res.status === 403) return { ok: false, needsLogin: true };
    return res.ok ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}
