// Contrôles de la page /status : chaque service est interrogé côté serveur, sans cache.
// Délai de 12 s : le SSO peut mettre ~8 s à démarrer à froid (Cloud Run sans instance minimale).
import { COURSES_API_URL } from '@/lib/coursesApi';
import { SSO_API_URL } from '@/lib/sso';

export interface ServiceStatus {
  name: string;
  description: string;
  operational: boolean;
  latencyMs: number | null;
}

const CHECKS = [
  { name: 'Sign-in (Qavaa SSO)', description: 'Account creation, sign-in and password reset', url: `${SSO_API_URL}/o/.well-known/openid-configuration` },
  { name: 'Courses API', description: 'Catalogue, cart, payments, enrolments and progress', url: `${COURSES_API_URL}/api/categories/` },
];

async function check(url: string): Promise<{ ok: boolean; latencyMs: number | null }> {
  const started = Date.now();
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    return { ok: response.ok, latencyMs: Date.now() - started };
  } catch {
    return { ok: false, latencyMs: null };
  }
}

export async function getPlatformStatus(): Promise<ServiceStatus[]> {
  const results = await Promise.all(CHECKS.map((c) => check(c.url)));
  return [
    // La page est servie par le site : s'il répond, le site est opérationnel
    { name: 'Website', description: 'learn2ignite.com pages', operational: true, latencyMs: null },
    ...CHECKS.map((c, i) => ({ name: c.name, description: c.description, operational: results[i].ok, latencyMs: results[i].latencyMs })),
  ];
}
