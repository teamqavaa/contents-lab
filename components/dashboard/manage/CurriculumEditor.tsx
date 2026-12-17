'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ListChecks, Loader2, Pencil, PlayCircle, Plus, Trash2 } from 'lucide-react';

import type { CatalogLesson, CatalogModule } from '@/actions/catalog';
import LessonPreview from '@/components/courses/lessons/LessonPreview';
import {
  deleteLessonAction,
  deleteModuleAction,
  reorderLessonsAction,
  reorderModulesAction,
  saveLessonAction,
  saveModuleAction,
  type ActionResult,
} from '@/actions/manageCourses';
import { INVALID_VIDEO_URL, LIMITS, isSupportedVideoUrl } from '@/lib/courseRules';
import { formatMinutes, plural } from '@/lib/format';
import { UNSAVED_MESSAGE, useUnsavedChanges } from '@/lib/useUnsavedChanges';
import { inputClass } from './CourseForm';
import LessonAttachments from './LessonAttachments';
import LessonQuizButton, { QuizDialog } from './LessonQuizButton';
import LessonTypeFields from './LessonTypeFields';
import { LimitedInput, LimitedTextarea } from './LimitedField';

const smallButton = 'btn btn-secondary btn-sm';
const primaryButton = 'btn btn-primary btn-sm';

type Editing =
  | { kind: 'module'; id?: string }
  | { kind: 'lesson'; moduleId: string; id?: string; type?: string }
  | null;

/** Leçon QUIZ qui vient d'être enregistrée sans quiz : son éditeur de quiz s'ouvre aussitôt */
type QuizTarget = { id: string; title: string } | null;

type Run = (action: () => Promise<ActionResult>) => void;

function nextOrder(items: { order: number }[]) {
  return items.reduce((max, item) => Math.max(max, item.order), 0) + 1;
}

/** Ids dans le nouvel ordre après avoir déplacé l'élément `index` d'un cran (`direction` = -1 ou 1). */
export function moveId(ids: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Ferme un formulaire : confirmation si des modifications n'ont pas été enregistrées. */
function confirmCancel(dirty: boolean, close: () => void) {
  if (!dirty || window.confirm(UNSAVED_MESSAGE)) close();
}

/** Flèches ↑ ↓ d'un élément de liste (module ou leçon). */
function MoveButtons({ label, index, count, disabled, onMove }: {
  label: string; index: number; count: number; disabled: boolean; onMove: (direction: -1 | 1) => void;
}) {
  return (
    <span className="flex shrink-0 gap-1">
      <button type="button" className={`${smallButton} btn-icon`} disabled={disabled || index === 0}
        aria-label={`Move ${label} up`} onClick={(e) => { e.preventDefault(); onMove(-1); }}>
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
      <button type="button" className={`${smallButton} btn-icon`} disabled={disabled || index === count - 1}
        aria-label={`Move ${label} down`} onClick={(e) => { e.preventDefault(); onMove(1); }}>
        <ArrowDown className="w-3.5 h-3.5" />
      </button>
    </span>
  );
}

function ModuleForm({ courseId, module, order, pending, run, onClose }: {
  courseId: string; module?: CatalogModule; order: number; pending: boolean; run: Run; onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { dirty, markClean } = useUnsavedChanges(formRef);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    run(async () => {
      const saved = await saveModuleAction({
        id: module?.id,
        course: courseId,
        title: String(formData.get('title') || '').trim(),
        description: String(formData.get('description') || '').trim(),
        order: module?.order ?? order,
        is_published: formData.get('is_published') === 'on',
      });
      if (saved.ok) markClean();
      return saved;
    });
  };

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-2 rounded-xl border border-[#d9d3fb] bg-[#faf9ff] p-4">
      <LimitedInput name="title" required maxLength={LIMITS.moduleTitle} placeholder="Module title" defaultValue={module?.title} aria-label="Module title" className={inputClass} />
      <LimitedTextarea name="description" rows={2} maxLength={LIMITS.moduleDescription} placeholder="What will learners achieve in this module?" defaultValue={module?.description} aria-label="Module description" className={inputClass} />
      <label className="flex items-center gap-2 text-sm text-neutral-700">
        <input type="checkbox" name="is_published" defaultChecked={module?.is_published ?? true} /> Visible to learners
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {module ? 'Save module' : 'Add module'}
        </button>
        <button type="button" onClick={() => confirmCancel(dirty, () => { markClean(); onClose(); })} className={smallButton}>Cancel</button>
      </div>
    </form>
  );
}

function LessonForm({ module, lesson, defaultType, pending, run, onClose, onQuizNeeded }: {
  module: CatalogModule; lesson?: CatalogLesson; defaultType?: string; pending: boolean; run: Run; onClose: () => void;
  onQuizNeeded?: (target: NonNullable<QuizTarget>) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { dirty, markClean } = useUnsavedChanges(formRef);
  const [error, setError] = useState<{ field: string; message: string } | null>(null);

  // onSubmit plutôt que `action` : React viderait le formulaire après l'envoi, même en cas d'erreur
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const type = String(formData.get('lesson_type') || 'VIDEO');
    const videoUrl = String(formData.get('video_url') || '').trim();
    const content = formData.has('content') ? String(formData.get('content') || '') : undefined;
    // Champs obligatoires selon le type, vérifiés avant l'envoi (courses-api revérifie)
    if (type === 'VIDEO' && !videoUrl) return setError({ field: 'video_url', message: 'A video lesson needs a YouTube or Vimeo link.' });
    if (videoUrl && !isSupportedVideoUrl(videoUrl)) return setError({ field: 'video_url', message: INVALID_VIDEO_URL });
    if ((type === 'ARTICLE' || type === 'DOCUMENT') && !content?.trim()) {
      return setError({ field: 'content', message: 'The lesson content is required for an article or document lesson.' });
    }
    setError(null);
    run(async () => {
      const saved = await saveLessonAction({
        id: lesson?.id,
        module: module.id,
        title: String(formData.get('title') || '').trim(),
        description: String(formData.get('description') || '').trim(),
        lesson_type: type,
        duration_in_minutes: Number(formData.get('duration_in_minutes') || 0),
        order: lesson?.order ?? nextOrder(module.lessons || []),
        // Case « Free preview » retirée du formulaire (bouton Preview à la place) : valeur existante conservée
        is_preview: lesson?.is_preview ?? false,
        is_published: formData.get('is_published') === 'on',
        video_url: videoUrl,
        video_id: lesson?.video?.id ?? null,
        // Champs de LessonTypeFields : envoyés seulement s'ils sont affichés (et le lab seulement s'il change)
        content,
        lab: formData.has('lab') && String(formData.get('lab') || '') !== (lesson?.lab ?? '')
          ? String(formData.get('lab') || '') || null
          : undefined,
      });
      if (saved.ok) {
        markClean();
        // Leçon QUIZ sans quiz : l'éditeur de quiz s'ouvre directement (questions et réponses)
        if (type === 'QUIZ' && !lesson?.quiz && saved.lessonId) {
          onQuizNeeded?.({ id: saved.lessonId, title: String(formData.get('title') || '').trim() });
        }
      }
      return saved;
    });
  };

  const fieldError = (field: string) =>
    error?.field === field ? <span role="alert" className="text-xs text-red-600">{error.message}</span> : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#d9d3fb] bg-[#faf9ff] p-4">
      <form ref={formRef} onSubmit={submit} className="flex flex-col gap-2">
        <div className="grid gap-3 md:grid-cols-[1fr_160px_130px]">
          <div className="flex flex-col gap-1">
            <LimitedInput name="title" required maxLength={LIMITS.lessonTitle} placeholder="Lesson title" defaultValue={lesson?.title} aria-label="Lesson title" className={inputClass} />
          </div>
          <select name="lesson_type" defaultValue={lesson?.lesson_type ?? defaultType ?? 'VIDEO'} aria-label="Lesson type" className={`${inputClass} self-start`}>
            <option value="VIDEO">Video</option>
            <option value="ARTICLE">Article</option>
            <option value="DOCUMENT">Document</option>
            {/* Un quiz se crée avec « Create quiz » sur une leçon : l'option ne reste que pour une leçon déjà quiz
                (sinon son type repasserait à Video à l'enregistrement) ou ouverte par « Add quiz » */}
            {(lesson?.lesson_type ?? defaultType) === 'QUIZ' && <option value="QUIZ">Quiz</option>}
            <option value="LAB">Lab</option>
          </select>
          <input name="duration_in_minutes" type="number" min="0" max="1440" placeholder="Minutes" defaultValue={lesson?.duration_in_minutes ?? ''} aria-label="Duration in minutes" className={`${inputClass} self-start`} />
        </div>
        <LessonTypeFields lesson={lesson} defaultType={defaultType} />
        {fieldError('content')}
        <input name="video_url" type="url" maxLength={500} placeholder="Video link (YouTube or Vimeo)" defaultValue={lesson?.video?.video_url ?? ''} aria-label="Video URL" className={inputClass} />
        {fieldError('video_url')}
        <LimitedTextarea name="description" rows={2} maxLength={LIMITS.lessonDescription} placeholder="Short summary" defaultValue={lesson?.description} aria-label="Lesson summary" className={inputClass} />
        <div className="flex flex-wrap gap-4 text-sm text-neutral-700">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="is_published" defaultChecked={lesson?.is_published ?? true} /> Visible to learners
          </label>
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {lesson ? 'Save lesson' : 'Add lesson'}
          </button>
          <button type="button" onClick={() => confirmCancel(dirty, () => { markClean(); onClose(); })} className={smallButton}>Cancel</button>
          {dirty && !pending && <span className="text-xs text-amber-700">Unsaved changes</span>}
        </div>
      </form>
      {lesson ? (
        <LessonAttachments lessonId={lesson.id} resources={lesson.resources ?? []} />
      ) : (
        <p className="text-xs text-neutral-500">Add the lesson first, then attach documents or links to it.</p>
      )}
    </div>
  );
}

/** Programme du cours : modules et leçons (vidéo, texte, lab, quiz, pièces jointes), dans l'ordre affiché aux apprenants. */
export default function CurriculumEditor({ courseId, courseSlug, modules }: { courseId: string; courseSlug?: string; modules: CatalogModule[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Editing>(null);
  const [quizFor, setQuizFor] = useState<QuizTarget>(null);
  const [message, setMessage] = useState<ActionResult | null>(null);
  const sorted = [...modules].sort((a, b) => a.order - b.order);

  const run: Run = (action) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result);
      if (result.ok) {
        setEditing(null);
        router.refresh();
      }
    });

  const reorder = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result);
      if (result.ok) router.refresh();
    });

  /**
   * « Create quiz » d'une leçon : crée une leçon QUIZ placée juste après elle (même module), puis ouvre l'éditeur
   * de quiz. La leçon est d'abord ajoutée en fin de module, puis l'ordre est recalculé (reorder-lessons).
   */
  const createQuizAfter = (module: CatalogModule, lessons: CatalogLesson[], lesson: CatalogLesson) =>
    startTransition(async () => {
      const title = `Quiz: ${lesson.title}`.slice(0, LIMITS.lessonTitle);
      const saved = await saveLessonAction({
        module: module.id,
        title,
        description: '',
        lesson_type: 'QUIZ',
        duration_in_minutes: 0,
        order: nextOrder(lessons),
        is_preview: false,
        is_published: lesson.is_published,
        video_url: '',
      });
      if (!saved.ok || !saved.lessonId) {
        setMessage(saved);
        return;
      }
      const ids = lessons.map((item) => item.id);
      ids.splice(ids.indexOf(lesson.id) + 1, 0, saved.lessonId);
      const ordered = await reorderLessonsAction(module.id, ids);
      setMessage(ordered.ok
        ? { ok: true, message: `Quiz added after "${lesson.title}". Write its questions now.` }
        : { ok: false, message: `Quiz added at the end of the module (it could not be moved after "${lesson.title}").` });
      setQuizFor({ id: saved.lessonId, title });
      router.refresh();
    });

  const confirmDelete = (label: string, action: () => Promise<ActionResult>) => {
    if (window.confirm(`Delete ${label}? This cannot be undone.`)) run(action);
  };
  const close = () => setEditing(null);

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 md:p-6" aria-labelledby="curriculum-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="curriculum-title" className="text-lg font-bold text-neutral-900">Curriculum</h2>
          <p className="text-sm text-neutral-500">Modules and lessons are shown in this order to learners. Use the arrows to reorder them.</p>
        </div>
        <button type="button" onClick={() => setEditing({ kind: 'module' })} className={primaryButton}>
          <Plus className="w-3.5 h-3.5" /> Add module
        </button>
      </div>

      {message && (
        <p role="status" className={`text-sm ${message.ok ? 'text-emerald-700' : 'text-red-600'}`}>{message.message}</p>
      )}
      {editing?.kind === 'module' && !editing.id && (
        <ModuleForm courseId={courseId} order={nextOrder(sorted)} pending={pending} run={run} onClose={close} />
      )}

      {sorted.length === 0 && editing?.kind !== 'module' && (
        <p className="rounded-xl bg-neutral-50 p-6 text-center text-sm text-neutral-500">
          No module yet. Add a first module, then its lessons.
        </p>
      )}

      <ol className="flex flex-col gap-3">
        {sorted.map((module, index) => {
          const lessons = [...(module.lessons || [])].sort((a, b) => a.order - b.order);
          return (
            <li key={module.id} className="rounded-xl border border-neutral-200">
              {editing?.kind === 'module' && editing.id === module.id ? (
                <div className="p-3">
                  <ModuleForm courseId={courseId} module={module} order={module.order} pending={pending} run={run} onClose={close} />
                </div>
              ) : (
                <details open className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ece9fd] text-sm font-bold text-[#4f3fd6]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-neutral-900">
                        {module.title}
                        {!module.is_published && <span className="ml-2 text-xs font-medium text-neutral-400">(hidden)</span>}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {plural(lessons.length, 'lesson')} · {formatMinutes(lessons.reduce((t, l) => t + (l.duration_in_minutes || 0), 0))}
                      </p>
                    </div>
                    {courseSlug && (
                      <MoveButtons
                        label={`module "${module.title}"`}
                        index={index}
                        count={sorted.length}
                        disabled={pending}
                        onMove={(direction) => reorder(() => reorderModulesAction(courseSlug, moveId(sorted.map((m) => m.id), index, direction)))}
                      />
                    )}
                    <button type="button" className={smallButton} onClick={(e) => { e.preventDefault(); setEditing({ kind: 'module', id: module.id }); }}>
                      <Pencil className="w-3.5 h-3.5" /> <span className="sr-only md:not-sr-only">Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className={`${smallButton} !text-red-600`}
                      onClick={(e) => { e.preventDefault(); confirmDelete(`the module "${module.title}" and its lessons`, () => deleteModuleAction(module.id)); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> <span className="sr-only">Delete module</span>
                    </button>
                    <ChevronDown className="w-4 h-4 text-neutral-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>

                  <div className="flex flex-col gap-2 border-t border-neutral-100 p-4">
                    {lessons.map((lesson, lessonIndex) =>
                      editing?.kind === 'lesson' && editing.id === lesson.id ? (
                        <LessonForm key={lesson.id} module={module} lesson={lesson} pending={pending} run={run} onClose={close} onQuizNeeded={setQuizFor} />
                      ) : (
                        <div key={lesson.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-neutral-50">
                          <PlayCircle className={`w-4 h-4 shrink-0 ${lesson.video ? 'text-[#6d5deb]' : 'text-neutral-300'}`} aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate text-sm text-neutral-800">
                            {lessonIndex + 1}. {lesson.title}
                            {!lesson.is_published && <span className="ml-2 text-xs text-neutral-400">(hidden)</span>}
                            {!lesson.video && lesson.lesson_type === 'VIDEO' && <span className="ml-2 text-xs text-amber-700">no video</span>}
                            {lesson.lesson_type === 'LAB' && <span className="ml-2 text-xs text-[#4f3fd6]">lab{lesson.lab_details ? `: ${lesson.lab_details.title}` : ''}</span>}
                            {(lesson.resources?.length ?? 0) > 0 && <span className="ml-2 text-xs text-neutral-500">{plural(lesson.resources!.length, 'attachment')}</span>}
                          </span>
                          <span className="text-xs text-neutral-500">{formatMinutes(lesson.duration_in_minutes)}</span>
                          <LessonPreview lesson={lesson} audience="manager" className={smallButton} />
                          {lesson.lesson_type === 'QUIZ' ? (
                            <LessonQuizButton lesson={lesson} />
                          ) : (
                            <button
                              type="button"
                              disabled={pending}
                              className={smallButton}
                              onClick={() => createQuizAfter(module, lessons, lesson)}
                              aria-label={`Create quiz after lesson "${lesson.title}"`}
                            >
                              <ListChecks className="w-3.5 h-3.5" /> <span className="sr-only md:not-sr-only">Create quiz</span>
                            </button>
                          )}
                          <MoveButtons
                            label={`lesson "${lesson.title}"`}
                            index={lessonIndex}
                            count={lessons.length}
                            disabled={pending}
                            onMove={(direction) => reorder(() => reorderLessonsAction(module.id, moveId(lessons.map((l) => l.id), lessonIndex, direction)))}
                          />
                          <button type="button" className={smallButton} onClick={() => setEditing({ kind: 'lesson', moduleId: module.id, id: lesson.id })}>
                            <Pencil className="w-3.5 h-3.5" /> <span className="sr-only">Edit lesson</span>
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            className={`${smallButton} !text-red-600`}
                            onClick={() => confirmDelete(`the lesson "${lesson.title}"`, () => deleteLessonAction(lesson.id))}
                          >
                            <Trash2 className="w-3.5 h-3.5" /> <span className="sr-only">Delete lesson</span>
                          </button>
                        </div>
                      ),
                    )}
                    {editing?.kind === 'lesson' && editing.moduleId === module.id && !editing.id ? (
                      <LessonForm
                        key={editing.type ?? 'lesson'}
                        module={module}
                        defaultType={editing.type}
                        pending={pending}
                        run={run}
                        onClose={close}
                        onQuizNeeded={setQuizFor}
                      />
                    ) : (
                      <div className="mt-1 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing({ kind: 'lesson', moduleId: module.id })}
                          className="btn btn-ghost btn-sm text-[#4f3fd6]"
                        >
                          <Plus className="w-4 h-4" /> Add lesson
                        </button>
                        {/* Quiz = leçon de type Quiz : son éditeur de questions s'ouvre dès l'ajout */}
                        <button
                          type="button"
                          onClick={() => setEditing({ kind: 'lesson', moduleId: module.id, type: 'QUIZ' })}
                          className="btn btn-ghost btn-sm text-[#4f3fd6]"
                        >
                          <ListChecks className="w-4 h-4" /> Add quiz
                        </button>
                      </div>
                    )}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ol>

      {quizFor && (
        <QuizDialog
          lessonId={quizFor.id}
          lessonTitle={quizFor.title}
          onClose={() => {
            setQuizFor(null);
            router.refresh();
          }}
        />
      )}
    </section>
  );
}
