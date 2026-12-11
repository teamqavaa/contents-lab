'use client';

import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { Loader2, Save } from 'lucide-react';

import type { CatalogCourse } from '@/actions/catalog';
import { saveCourseAction } from '@/actions/manageCourses';
import { IMAGE_ACCEPT, INVALID_VIDEO_URL, LIMITS, checkImageFile, isSupportedVideoUrl } from '@/lib/courseRules';
import { safeImageUrl } from '@/lib/media';
import { useUnsavedChanges } from '@/lib/useUnsavedChanges';
import { LimitedInput, LimitedTextarea } from './LimitedField';

export interface CategoryOption {
  id: string;
  label: string;
}

interface CourseFormProps {
  course?: CatalogCourse | null;
  categories: CategoryOption[];
  isAdmin: boolean;
}

export const inputClass =
  'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none focus:border-[#6d5deb] focus:ring-2 focus:ring-[#6d5deb]/15';

function Field({ label, name, error, children, hint }: {
  label: string; name: string; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <label htmlFor={name} className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal text-neutral-400">{hint}</span>}
      {error && <span className="text-xs font-normal text-red-600">{error}</span>}
    </label>
  );
}

/** Formulaire de création / modification d'un cours (POST ou PATCH /api/courses/ via saveCourseAction). */
export default function CourseForm({ course, categories, isAdmin }: CourseFormProps) {
  const [state, formAction, pending] = useActionState(saveCourseAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const { dirty, markClean } = useUnsavedChanges(formRef);
  // Erreurs vérifiées dans le navigateur avant l'envoi (l'API revérifie tout)
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const errors = { ...(state?.errors ?? {}), ...clientErrors };
  const isFreeCourse = course ? Number(course.price) === 0 : false;
  const [pricing, setPricing] = useState<'free' | 'paid'>(isFreeCourse ? 'free' : 'paid');
  const [preview, setPreview] = useState<string | null>(safeImageUrl(course?.thumbnail));

  // Enregistrement réussi : plus de modifications en attente
  // et le champ URL reprend la miniature enregistrée (sinon un nouvel enregistrement la remplacerait)
  useEffect(() => {
    if (!state?.ok) return;
    markClean();
    const form = formRef.current;
    if (!form) return;
    const file = form.elements.namedItem('thumbnail_file');
    if (file instanceof HTMLInputElement) file.value = '';
    const url = form.elements.namedItem('thumbnail');
    if (url instanceof HTMLInputElement && state.thumbnail !== undefined) url.value = state.thumbnail ?? '';
  }, [state, markClean]);

  const onThumbnailFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    const error = file ? checkImageFile(file) : null;
    setClientErrors(({ thumbnail_file: _, ...rest }) => (error ? { ...rest, thumbnail_file: error } : rest));
    if (error) {
      event.currentTarget.value = '';
      return;
    }
    if (file) setPreview(URL.createObjectURL(file));
  };

  // Vérifications avant l'envoi (lien vidéo YouTube / Vimeo, fichier déjà contrôlé), puis envoi sans passer par
  // `action` : React viderait sinon le formulaire après l'envoi, même en cas d'erreur (saisie perdue).
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const promo = String(formData.get('promo_video_url') || '').trim();
    const next: Record<string, string> = {};
    if (promo && !isSupportedVideoUrl(promo)) next.promo_video_url = INVALID_VIDEO_URL;
    if (clientErrors.thumbnail_file) next.thumbnail_file = clientErrors.thumbnail_file;
    setClientErrors(next);
    if (Object.keys(next).length) return;
    startTransition(() => formAction(formData));
  };
  const statusOptions = isAdmin
    ? [['draft', 'Draft'], ['review', 'Pending review'], ['published', 'Published']]
    : [['draft', 'Draft'], ['review', 'Submit for review']];

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-5 rounded-2xl bg-white p-5 md:p-6">
      {course && <input type="hidden" name="slug" value={course.slug} />}

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Title *" name="title" error={errors.title}>
          <LimitedInput id="title" name="title" required maxLength={LIMITS.courseTitle} defaultValue={course?.title} className={inputClass} />
        </Field>
        <Field label="Subtitle" name="subtitle" error={errors.subtitle}>
          <LimitedInput id="subtitle" name="subtitle" maxLength={LIMITS.courseSubtitle} defaultValue={course?.subtitle} className={inputClass} />
        </Field>
      </div>

      <Field label="Description *" name="description" error={errors.description}>
        <LimitedTextarea id="description" name="description" required rows={5} maxLength={LIMITS.courseDescription} defaultValue={course?.description} className={inputClass} />
      </Field>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Prerequisites" name="prerequisites" error={errors.prerequisites} hint="Shown on the course page">
          <LimitedTextarea id="prerequisites" name="prerequisites" rows={3} maxLength={LIMITS.courseLongText} defaultValue={course?.prerequisites} placeholder="Basics of HTML and CSS" className={inputClass} />
        </Field>
        <Field label="Who is this course for?" name="target_audience" error={errors.target_audience} hint="Shown on the course page">
          <LimitedTextarea id="target_audience" name="target_audience" rows={3} maxLength={LIMITS.courseLongText} defaultValue={course?.target_audience} placeholder="Motivated beginners who want to…" className={inputClass} />
        </Field>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Field label="Category *" name="category" error={errors.category}>
          <select id="category" name="category" required defaultValue={course?.category_details?.id ?? ''} className={inputClass}>
            <option value="" disabled>Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Level" name="level" error={errors.level}>
          <select id="level" name="level" defaultValue={course?.level ?? 'beginner'} className={inputClass}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="all">All levels</option>
          </select>
        </Field>
        <Field label="Language" name="language" error={errors.language}>
          <select id="language" name="language" defaultValue={course?.language ?? 'english'} className={inputClass}>
            <option value="english">English</option>
            <option value="french">French</option>
          </select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-neutral-700">Pricing *</legend>
        <div className="flex flex-wrap gap-3">
          {(['paid', 'free'] as const).map((option) => (
            <label key={option} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${pricing === option ? 'border-[#6d5deb] bg-[#ece9fd] text-[#4f3fd6]' : 'border-neutral-200 text-neutral-700'}`}>
              <input type="radio" name="pricing" value={option} checked={pricing === option} onChange={() => setPricing(option)} />
              {option === 'paid' ? 'Paid course' : 'Free course'}
            </label>
          ))}
        </div>
        <span className="text-xs text-neutral-400">
          {pricing === 'free' ? 'Learners enrol in one click, without payment.' : 'Learners buy the course before accessing it (prices in USD).'}
        </span>
      </fieldset>

      <div className="grid gap-5 md:grid-cols-3">
        {pricing === 'paid' ? (
          <>
            <Field label="Price (USD) *" name="price" error={errors.price}>
              <input id="price" name="price" type="number" min="0.01" step="0.01" required defaultValue={isFreeCourse ? '' : course?.price ?? ''} className={inputClass} />
            </Field>
            <Field label="Discounted price (USD)" name="discount_price" error={errors.discount_price} hint="0 = no discount">
              <input id="discount_price" name="discount_price" type="number" min="0" step="0.01" defaultValue={course?.discount_price ?? '0'} className={inputClass} />
            </Field>
          </>
        ) : (
          <div className="flex items-center rounded-xl bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 md:col-span-2">
            Free · $0.00 USD
          </div>
        )}
        <Field label="Status" name="status" error={errors.status}>
          <select id="status" name="status" defaultValue={course?.status ?? 'draft'} className={inputClass}>
            {statusOptions.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
            {!isAdmin && course?.status === 'published' && <option value="published" disabled>Published</option>}
          </select>
        </Field>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Thumbnail URL" name="thumbnail" error={errors.thumbnail} hint="Or upload an image">
          <input id="thumbnail" name="thumbnail" type="url" maxLength={500} defaultValue={course?.thumbnail ?? ''} placeholder="https://…" className={inputClass} />
        </Field>
        <Field label="Upload a thumbnail" name="thumbnail_file" error={errors.thumbnail_file} hint="JPG, PNG, WebP or GIF · 2 MB max">
          <input id="thumbnail_file" name="thumbnail_file" type="file" accept={IMAGE_ACCEPT} onChange={onThumbnailFile} className={`${inputClass} file:mr-3 file:rounded-[var(--radius-btn)] file:border-0 file:bg-[#ece9fd] file:px-3 file:py-1 file:text-[#4f3fd6]`} />
        </Field>
      </div>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:) ou miniature enregistrée
        <img src={preview} alt="Thumbnail preview" className="h-28 w-48 rounded-xl border border-neutral-200 object-cover" />
      )}

      <Field label="Promo video (YouTube or Vimeo link)" name="promo_video_url" error={errors.promo_video_url}>
        <input id="promo_video_url" name="promo_video_url" type="url" maxLength={500} defaultValue={course?.promo_video_url ?? ''} placeholder="https://www.youtube.com/watch?v=…" className={inputClass} />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
        >
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {course ? 'Save changes' : 'Create course'}
        </button>
        {state && (!state.ok || !dirty) && (
          <p role="status" className={`text-sm ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</p>
        )}
        {dirty && !pending && <p className="text-sm text-amber-700">Unsaved changes</p>}
      </div>
    </form>
  );
}
