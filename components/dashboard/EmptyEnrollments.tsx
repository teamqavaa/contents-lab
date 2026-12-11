import Link from 'next/link';

/**
 * Aucune inscription : un apprenant est invité à parcourir le catalogue ; un instructeur ou un administrateur
 * (qui gère des cours sans forcément en suivre) est aussi orienté vers la gestion des cours.
 */
export default function EmptyEnrollments({ canManage, filtered = false }: { canManage: boolean; filtered?: boolean }) {
  if (filtered) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center">
        <p className="text-sm text-neutral-500">No course matches your search.</p>
        <Link href="/dashboard/courses" className="mt-3 inline-block text-sm font-semibold text-[#6d5deb] hover:underline">
          Show all my courses
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl bg-white p-8 text-center">
      <p className="text-base font-bold text-neutral-900">
        {canManage ? 'You are not following any course as a learner' : 'You are not enrolled in any course yet'}
      </p>
      <p className="max-w-md text-sm text-neutral-500">
        {canManage
          ? 'Courses you create or review are in Manage courses. Enrol in a course to track your own progress here.'
          : 'Browse the catalogue and enrol in a course: your progress will appear here.'}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {canManage && (
          <Link href="/dashboard/manage-courses" className="btn btn-primary btn-sm">Manage courses</Link>
        )}
        <Link href="/courses" className={`btn btn-sm ${canManage ? 'btn-secondary' : 'btn-primary'}`}>Browse courses</Link>
      </div>
    </div>
  );
}
