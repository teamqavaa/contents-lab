// lib/manageApi.ts — appels authentifiés à courses-api, côté serveur uniquement.
// Volontairement hors d'un fichier 'use server' : une fonction exportée d'un tel fichier devient une
// server action appelable depuis le navigateur, ce qu'apiCall (chemin libre) ne doit pas être.
import { cookies } from 'next/headers';

import { COURSES_API_URL } from '@/lib/coursesApi';

export interface ApiError {
  message: string;
  errors?: Record<string, string>;
}

export async function token(): Promise<string | undefined> {
  return (await cookies()).get('access_token')?.value;
}

/** Transforme une réponse d'erreur DRF ({detail} ou {champ: [messages]}) en message lisible. */
export function readErrors(data: unknown): ApiError {
  if (!data || typeof data !== 'object') return { message: 'The request failed, please try again.' };
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') return { message: record.detail };

  const errors: Record<string, string> = {};
  for (const [field, value] of Object.entries(record)) {
    const text = firstMessage(value);
    if (text) errors[field] = text;
  }
  const first = Object.entries(errors)[0];
  if (!first) return { message: 'Invalid data.', errors };
  // Message lisible : « Title: … » plutôt que le nom technique du champ (« title: … », « non_field_errors: … »)
  const [field, text] = first;
  return { message: field === 'non_field_errors' ? text : `${fieldLabel(field)}: ${text}`, errors };
}

/** Premier message d'une erreur DRF, même imbriquée (liste d'objets pour les étapes, etc.). */
function firstMessage(value: unknown): string {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  const items = Array.isArray(value) ? value : Object.values(value as Record<string, unknown>);
  for (const item of items) {
    const text = firstMessage(item);
    if (text) return text;
  }
  return '';
}

function fieldLabel(field: string): string {
  const words = field.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Au-delà, l'appel est abandonné (envoi d'un fichier de 10 MB compris). */
const API_TIMEOUT_MS = 30_000;

export async function apiCall(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: unknown }> {
  const access = await token();
  if (!access) return { ok: false, status: 401, data: { detail: 'Your session has expired, please sign in again.' } };

  const headers: Record<string, string> = { Authorization: `Bearer ${access}` };
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  try {
    // Délai maximal : une API qui ne répond plus renvoie une erreur lisible au lieu de bloquer le formulaire
    const res = await fetch(`${COURSES_API_URL}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: init.signal ?? AbortSignal.timeout(API_TIMEOUT_MS),
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    console.error(`courses-api ${path} injoignable :`, error);
    if (error instanceof Error && error.name === 'TimeoutError') {
      return { ok: false, status: 504, data: { detail: 'The courses service took too long to respond, please try again.' } };
    }
    return { ok: false, status: 503, data: { detail: 'The courses service is unreachable.' } };
  }
}

