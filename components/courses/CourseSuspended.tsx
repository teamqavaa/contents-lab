import Link from 'next/link';
import { PauseCircle } from 'lucide-react';

/**
 * Page d'un apprenant inscrit dont le cours n'est plus disponible (cours incomplet ou repassé en brouillon)
 */
export default function CourseSuspended() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <PauseCircle className="h-12 w-12 text-amber-600" aria-hidden="true" />
      <h1 className="text-xl font-bold text-neutral-900">Course temporarily suspended</h1>
      <p className="text-neutral-600">Please check back later.</p>
      <Link href="/dashboard" className="btn btn-primary">Back to my dashboard</Link>
    </main>
  );
}
