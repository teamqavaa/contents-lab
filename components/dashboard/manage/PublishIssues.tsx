import { AlertTriangle } from 'lucide-react';
import type { CourseStatus } from '@/actions/manageCourses';

/**
 * Avertissement d'un cours incomplet (courses-api `publish_issues`) : un module visible sans leçon, ou aucun module.
 * Cours publié : il est masqué aux apprenants ; sinon : il ne peut pas encore être soumis ni publié.
 */
export default function PublishIssues({ status, issues }: { status: CourseStatus; issues?: string[] }) {
  if (!issues?.length) return null;
  return (
    <p role="note" className="mt-1 flex items-start gap-1.5 text-xs text-amber-700">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        <strong>{status === 'published' ? 'Hidden from learners: ' : 'Not ready to publish: '}</strong>
        {issues.join(' ')}
      </span>
    </p>
  );
}
