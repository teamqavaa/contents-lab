// Mise en page commune des pages légales (/privacy, /terms, /refund-policy)
export const LEGAL_UPDATED = 'December 11, 2026';

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-28 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-neutral-500">Last updated: {LEGAL_UPDATED}</p>
      <p className="mt-4 text-neutral-600">{intro}</p>
      <div className="mt-8 flex flex-col gap-8 text-sm leading-relaxed text-neutral-700">{children}</div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold text-neutral-900">{title}</h2>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}
