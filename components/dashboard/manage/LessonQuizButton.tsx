'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ListChecks, Loader2, X } from 'lucide-react';

import type { CatalogLesson } from '@/actions/catalog';
import { getManagedQuiz, type ManagedQuiz } from '@/actions/manageQuizzes';
import QuizEditor from './QuizEditor';

interface QuizDialogProps {
  lessonId: string;
  lessonTitle: string;
  /** Quiz déjà rattaché à la leçon (chargé à l'ouverture) ; absent = création */
  quizId?: string | null;
  onClose: () => void;
  /** Quiz enregistré (créé ou modifié) */
  onSaved?: (quiz: ManagedQuiz) => void;
}

/**
 * Fenêtre de l'éditeur de quiz d'une leçon. Rendue dans document.body (portail) : elle peut s'ouvrir depuis
 * le formulaire de leçon sans que ses champs fassent partie de ce formulaire.
 */
export function QuizDialog({ lessonId, lessonTitle, quizId, onClose, onSaved }: QuizDialogProps) {
  const [quiz, setQuiz] = useState<ManagedQuiz | null>(null);
  const [loading, setLoading] = useState(Boolean(quizId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!quizId) return;
    let cancelled = false;
    getManagedQuiz(quizId).then((loaded) => {
      if (cancelled) return;
      setLoading(false);
      if (loaded) setQuiz(loaded);
      else setError('This quiz could not be loaded. Close this window and try again.');
    });
    return () => {
      cancelled = true;
    };
  }, [quizId]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Quiz of ${lessonTitle}`}>
      <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4f3fd6]">{quizId || quiz ? 'Edit quiz' : 'Create quiz'}</p>
            <h2 className="text-lg font-bold text-neutral-900">{lessonTitle}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm btn-icon" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        {loading ? (
          <p className="flex items-center gap-2 py-8 text-sm text-neutral-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading the quiz…</p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-600">{error}</p>
        ) : (
          <QuizEditor quiz={quiz} lessonId={lessonId} lessonTitle={lessonTitle} onSaved={(saved) => { setQuiz(saved); onSaved?.(saved); }} onCancel={onClose} />
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Bouton « Create quiz » / « Edit quiz » d'une leçon QUIZ (liste des leçons et formulaire de leçon) :
 * ouvre l'éditeur du quiz rattaché, ou en crée un et le rattache à la leçon.
 */
export default function LessonQuizButton({ lesson }: { lesson: Pick<CatalogLesson, 'id' | 'title' | 'quiz'> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Quiz créé dans cette fenêtre : réutilisé même si la page n'est pas encore rafraîchie (pas de doublon)
  const [createdId, setCreatedId] = useState<string | null>(null);
  const quizId = lesson.quiz ?? createdId;

  const close = () => {
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        // Pas encore de quiz : bouton mis en avant, c'est l'étape suivante
        className={quizId ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
        onClick={() => setOpen(true)}
      >
        <ListChecks className="w-3.5 h-3.5" />
        {quizId ? 'Edit quiz' : 'Create quiz'}
      </button>
      {open && <QuizDialog lessonId={lesson.id} lessonTitle={lesson.title} quizId={quizId} onClose={close} onSaved={(saved) => setCreatedId(saved.id)} />}
    </>
  );
}
