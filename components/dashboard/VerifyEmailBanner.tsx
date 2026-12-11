'use client';

// Bandeau du dashboard tant que l'adresse email n'est pas vérifiée (le compte reste utilisable).
// Sans lui, un utilisateur inscrit depuis Ignite ne voyait jamais l'état de vérification ni le renvoi.
import { useState, useTransition } from 'react';

import { resendVerificationEmailAction } from '@/actions/user';

export default function VerifyEmailBanner({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  return (
    <div role="status" className="rounded-[var(--radius-btn)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p>
        Please confirm your email address <strong>{email}</strong> using the link we sent you.
        Check your spam folder if you can&apos;t find it.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => setResult(await resendVerificationEmailAction()))}
          className="btn btn-light btn-sm"
        >
          {pending ? 'Sending…' : 'Resend email'}
        </button>
        {result && (
          <span className={result.ok ? 'text-emerald-700' : 'text-red-700'}>{result.message}</span>
        )}
      </div>
    </div>
  );
}
