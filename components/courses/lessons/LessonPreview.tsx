'use client';

// Aperçu d'une leçon dans une fenêtre modale : vidéo, texte, lab ou quiz, comme l'apprenant la verra.
// Utilisé par l'éditeur de programme (instructeur / admin) et par la page publique d'un cours
// (leçons marquées « Preview », visibles sans inscription).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Eye, FileText, FlaskConical, HelpCircle, Paperclip, PlayCircle, X } from 'lucide-react';

import type { CatalogLesson } from '@/actions/catalog';
import { formatMinutes } from '@/lib/format';
import { toVideoSource } from '@/lib/video';

const TYPE_LABELS: Record<string, string> = {
  VIDEO: 'Video', ARTICLE: 'Article', DOCUMENT: 'Document', QUIZ: 'Quiz', LAB: 'Practice lab',
};

interface LessonPreviewProps {
  lesson: CatalogLesson;
  /** manager : éditeur (lien vers le lab, pièces jointes) ; public : page du cours (contenu de la leçon seulement) */
  audience?: 'manager' | 'public';
  className?: string;
  /** Libellé visible du bouton (sinon « Preview ») */
  label?: string;
}

function LessonBody({ lesson, audience }: { lesson: CatalogLesson; audience: 'manager' | 'public' }) {
  const type = lesson.lesson_type;

  if (type === 'ARTICLE' || type === 'DOCUMENT') {
    return lesson.content?.trim() ? (
      <article className="max-h-[60vh] overflow-y-auto rounded-xl bg-neutral-50 p-5 text-sm leading-7 text-neutral-800 whitespace-pre-wrap">
        {lesson.content}
      </article>
    ) : (
      <Empty icon={<FileText className="w-6 h-6" />} text="This lesson has no text yet." />
    );
  }

  if (type === 'LAB') {
    const lab = lesson.lab_details;
    if (!lab) return <Empty icon={<FlaskConical className="w-6 h-6" />} text="No practice lab is attached to this lesson yet." />;
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl bg-[#ece9fd] p-5 text-sm text-[#2e2386]">
        <p className="flex items-center gap-2 font-semibold"><FlaskConical className="w-5 h-5" /> {lab.title}</p>
        <p>Hands-on lab{lab.language ? ` in ${lab.language}` : ''}: learners write and run code in the browser to complete it.</p>
        {audience === 'manager' && (
          <Link href={`/labs/${encodeURIComponent(lab.slug)}`} target="_blank" className="btn btn-primary btn-sm">
            Open the lab
          </Link>
        )}
      </div>
    );
  }

  if (type === 'QUIZ') {
    return (
      <Empty
        icon={<HelpCircle className="w-6 h-6" />}
        text={lesson.quiz
          ? 'This lesson is a quiz: learners answer its questions in the course player.'
          : 'No quiz is attached to this lesson yet.'}
      />
    );
  }

  // Vidéo (et tout autre type) : lecteur YouTube / Vimeo ou fichier
  const source = toVideoSource(lesson.video?.video_url);
  if (!source) return <Empty icon={<PlayCircle className="w-6 h-6" />} text="No video has been added to this lesson yet." />;
  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      {source.kind === 'iframe' ? (
        <iframe
          src={source.src}
          title={lesson.title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <video src={source.src} controls className="h-full w-full" />
      )}
    </div>
  );
}

function Empty({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-neutral-50 px-5 py-10 text-center text-sm text-neutral-500">
      <span className="text-neutral-400">{icon}</span>
      {text}
    </div>
  );
}

/** Bouton « Preview » qui ouvre la leçon dans une fenêtre (Échap ou clic à l'extérieur pour fermer). */
export default function LessonPreview({ lesson, audience = 'manager', className = 'btn btn-secondary btn-sm', label }: LessonPreviewProps) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    const trigger = triggerRef.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      trigger?.focus();
    };
  }, [open]);

  const attachments = audience === 'manager' ? lesson.resources ?? [] : [];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        onClick={(event) => {
          // Dans un <summary>, le clic ne doit pas replier le module
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Preview lesson "${lesson.title}"`}
      >
        <Eye className="w-3.5 h-3.5" aria-hidden="true" /> {label ?? 'Preview'}
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 md:items-center"
          onClick={(event) => event.target === event.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby={`lesson-preview-${lesson.id}`} className="flex w-full max-w-3xl flex-col gap-4 rounded-2xl bg-white p-5 shadow-xl md:p-6">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4f3fd6]">
                  Preview · {TYPE_LABELS[lesson.lesson_type] ?? lesson.lesson_type}
                  {lesson.duration_in_minutes > 0 && ` · ${formatMinutes(lesson.duration_in_minutes)}`}
                </p>
                <h2 id={`lesson-preview-${lesson.id}`} className="mt-1 text-lg font-bold text-neutral-900">{lesson.title}</h2>
                {audience === 'manager' && !lesson.is_published && (
                  <p className="mt-1 text-xs text-amber-700">Hidden: learners don&apos;t see this lesson yet.</p>
                )}
              </div>
              <button ref={closeRef} type="button" className="btn btn-ghost btn-icon" aria-label="Close preview" onClick={() => setOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <LessonBody lesson={lesson} audience={audience} />

            {lesson.description?.trim() && (
              <p className="text-sm text-neutral-600 whitespace-pre-line">{lesson.description}</p>
            )}

            {attachments.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Attachments</h3>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {attachments.map((resource) => {
                    const href = resource.file || resource.external_url;
                    return (
                      <li key={resource.id} className="flex items-center gap-2 text-sm text-neutral-700">
                        <Paperclip className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                        {href ? (
                          <a href={href} target="_blank" rel="noreferrer" className="text-[#4f3fd6] hover:underline">{resource.title}</a>
                        ) : (
                          resource.title
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
