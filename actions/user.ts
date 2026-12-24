'use server';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { SSO_API_URL } from '@/lib/sso';

export interface ConnectedUser {
  id: string;
  email: string;
  phone: string;
  name: string;
  roles: string[];
  auth_provider: string;
  is_active: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
  /** Adresse confirmée par le lien envoyé à l'inscription (SSO). */
  email_verified?: boolean;
}

export async function getConnectedUser(): Promise<ConnectedUser | null> {
  // Hors du try : Next.js lève ici une erreur interne pour rendre la page dynamique
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  if (!accessToken) {
    return null;
  }
  return fetchConnectedUser(accessToken);
}

/**
 * Profil SSO mis en cache le temps d'une requête (React `cache`) : le layout du dashboard et la page
 * l'appellent tous les deux, un seul appel au SSO suffit. Délai maximal de 10 s : un SSO lent ne bloque pas la page.
 */
const fetchConnectedUser = cache(async (accessToken: string): Promise<ConnectedUser | null> => {
  try {
    const response = await fetch(`${SSO_API_URL}/api/users/me/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error('Profil SSO indisponible :', response.status);
      return null;
    }

    return (await response.json()) as ConnectedUser;
  } catch (error) {
    console.error('Erreur lors de la récupération du profil SSO :', error);
    return null;
  }
});

/**
 * Renvoie l'email de vérification de l'adresse du compte
 * (SSO `POST /api/auth/email/verify/resend/`, au plus un envoi par minute).
 */
export async function resendVerificationEmailAction(): Promise<{ ok: boolean; message: string }> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;
  if (!accessToken) return { ok: false, message: 'Session expired: please sign in again.' };

  try {
    const response = await fetch(`${SSO_API_URL}/api/auth/email/verify/resend/`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      return {
        ok: true,
        message: data.email_verified ? 'Email address already verified.' : 'Email sent: check your inbox.',
      };
    }
    return { ok: false, message: data.detail || 'Unable to send the email right now.' };
  } catch {
    return { ok: false, message: 'Unable to reach the authentication server.' };
  }
}
