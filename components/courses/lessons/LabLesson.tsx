'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, FlaskConical, Loader2, SkipForward } from 'lucide-react';

import LabWorkspace from '@/components/lab/lab-workspace';
import { getLab } from '@/actions/lab-sessions';
import { LANGUAGE_CONFIG, type Language } from '@/lib/lab/languages';
import type { Lab } from '@/lib/lab/types';

export interface LessonLab {
  id: string;
  slug: string;
  title: string;
  language: string;
}

interface LabLessonProps {
  lab: LessonLab | null;
  completed: boolean;
  onNext?: () => void;
  /** Appelé à la fermeture du lab : le lecteur relit la progression (lab réussi = leçon terminée). */
  onClose?: () => void;
}

export const COMPLETED_CLOSE_DELAY_MS = 1500;

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; lab: Lab }
  | { status: 'error'; message: string };

/**
 * Leçon LAB : le lab s'ouvre en plein écran par-dessus le lecteur, sans quitter le cours.
 * Réussir le lab termine la leçon côté courses-api (signal activity_completed) : la progression
 * est relue à la fermeture.
 */
export default function LabLesson({ lab, completed, onNext, onClose }: LabLessonProps) {
  const language = lab ? LANGUAGE_CONFIG[lab.language as Language]?.label ?? lab.language : null;
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const openLab = async () => {
    if (!lab) return;
    setOpen(true);
    if (state.status === 'ready') return;
    setState({ status: 'loading' });
    const result = await getLab(lab.slug);
    setState(result.ok ? { status: 'ready', lab: result.lab } : { status: 'error', message: 'Unable to load this lab.' });
  };

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeLab = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    setOpen(false);
    onClose?.();
  };

  // Lab réussi : retour automatique au lecteur, après un court instant pour voir la réussite
  const handleCompleted = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(closeLab, COMPLETED_CLOSE_DELAY_MS);
  };

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  // Plein écran : la page sous le lab ne défile pas
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className="w-full bg-neutral-950 border-b border-neutral-800 shrink-0 flex justify-center">
      <div className="w-full max-w-3xl px-8 py-12 flex flex-col items-start gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400">
          <FlaskConical className="w-4 h-4" />
          <span>Practice lab{language ? ` · ${language}` : ''}</span>
        </div>
        {lab ? (
          <>
            <h2 className="text-2xl font-bold text-white">{lab.title}</h2>
            <p className="text-sm text-neutral-300 max-w-xl">
              Put this lesson into practice in the lab. Complete every step to finish this lesson automatically.
            </p>
            {completed && (
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> Lab completed
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={openLab} className="btn btn-primary">
                {completed ? 'Open the lab again' : 'Open the lab'}
              </button>
              {completed && onNext && (
                <button type="button" onClick={onNext} className="btn btn-secondary">
                  Next lesson <SkipForward className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-neutral-400">This lab is not available yet.</p>
        )}
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label={lab?.title ?? 'Practice lab'} className="fixed inset-0 z-[100] bg-background text-foreground">
          {state.status === 'ready' ? (
            <LabWorkspace lab={state.lab} onCompleted={handleCompleted} />
          ) : (
            <div className="flex h-dvh flex-col items-center justify-center gap-3 text-sm text-neutral-500">
              {state.status === 'error' ? (
                <p>{state.message}</p>
              ) : (
                <Loader2 className="w-6 h-6 animate-spin" aria-label="Loading the lab" />
              )}
            </div>
          )}
          <button type="button" onClick={closeLab} className="btn btn-dark btn-sm fixed bottom-4 left-4 z-[110] shadow-lg">
            <ArrowLeft className="h-4 w-4" /> Back to lesson
          </button>
        </div>
      )}
    </div>
  );
}
