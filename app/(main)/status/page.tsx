import type { Metadata } from 'next';

import { getPlatformStatus } from '@/lib/status';
import { PAGE_DESCRIPTIONS } from '@/lib/seo';

export const metadata: Metadata = { title: 'System status', description: PAGE_DESCRIPTIONS.status };

// Contrôlé à chaque visite : la page reflète l'état réel des services
export const dynamic = 'force-dynamic';

export default async function StatusPage() {
  const services = await getPlatformStatus();
  const allOperational = services.every((s) => s.operational);
  const checkedAt = new Date().toUTCString();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-28 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">System status</h1>
      <div
        role="status"
        className={`mt-6 flex items-center gap-3 rounded-[var(--radius-btn)] border p-4 font-semibold ${
          allOperational ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <span className={`h-2.5 w-2.5 rounded-full ${allOperational ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden="true" />
        {allOperational ? 'All systems operational' : 'Some services are experiencing problems'}
      </div>

      <ul className="mt-6 divide-y divide-neutral-200 rounded-[var(--radius-btn)] border border-neutral-200 bg-white">
        {services.map((service) => (
          <li key={service.name} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-semibold text-neutral-900">{service.name}</p>
              <p className="text-sm text-neutral-500">{service.description}</p>
            </div>
            <span className={`shrink-0 text-sm font-semibold ${service.operational ? 'text-emerald-700' : 'text-red-700'}`}>
              {service.operational ? 'Operational' : 'Unavailable'}
              {service.latencyMs !== null && <span className="ml-2 font-normal text-neutral-400">{service.latencyMs} ms</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-neutral-500">Checked live at {checkedAt}. Reload the page to check again.</p>
    </main>
  );
}
