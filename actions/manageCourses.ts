'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import type { CatalogCourse } from '@/actions/catalog';
import { apiCall, readErrors } from '@/lib/manageApi';

// ---- Gestion des cours (instructeurs : leurs cours ; administrateurs : tous) ----
// Les droits sont vérifiés par courses-api (core/permissions.py) : le front ne fait que masquer
// les actions non autorisées.

export type CourseStatus = 'draft' | 'review' | 'published';

export interface ManagedCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  status: CourseStatus;
  level: string;
  language: string;
  price: string;
  discount_price: string;
  thumbnail: string | null;
  category_details: { id: string; name: string; slug: string } | null;
  user_id: string;
  user_email: string;
  modules_count: number;
  lessons_count: number;
  /** Ce qui empêche la publication (module visible sans leçon…) ; vide = cours complet */
  publish_issues?: string[];
  total_students: number;
  created_at: string;
  updated_at: string;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  /** Cours enregistré : miniature retenue par l'API (URL du fichier envoyé ou URL saisie) */
  thumbnail?: string | null;
  /** Cours créé : slug du nouveau cours (le formulaire ouvre alors son éditeur) */
  createdSlug?: string;
  /** Leçon enregistrée : son id (une leçon QUIZ ouvre ensuite l'éditeur de quiz) */
  lessonId?: string;
}

const MANAGE_PATH = '/dashboard/manage-courses';

function result(response: { ok: boolean; data: unknown }, success: string): ActionResult {
  return response.ok ? { ok: true, message: success } : { ok: false, ...readErrors(response.data) };
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------

/** GET /api/courses/manage/ : tous les cours (admin) ou ceux de l'instructeur. */
export async function getManagedCourses(filters: { status?: string; search?: string } = {}): Promise<ManagedCourse[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  const query = params.toString();
  const response = await apiCall(`/api/courses/manage/${query ? `?${query}` : ''}`);
  return response.ok ? (response.data as ManagedCourse[]) : [];
}

/** Cours complet (brouillons compris si l'utilisateur en a le droit) pour l'éditeur. */
export async function getEditableCourse(slug: string): Promise<CatalogCourse | null> {
  const response = await apiCall(`/api/courses/${encodeURIComponent(slug)}/`);
  return response.ok ? (response.data as CatalogCourse) : null;
}

// ---------------------------------------------------------------------------
// Cours
// ---------------------------------------------------------------------------

const COURSE_FIELDS = [
  'title', 'subtitle', 'description', 'category', 'level', 'language', 'price', 'discount_price',
  'promo_video_url', 'status', 'prerequisites', 'target_audience',
] as const;

/** Champs texte obligatoires (le prix est vérifié à part : absent pour un cours gratuit) */
const REQUIRED_COURSE_FIELDS = [
  'title', 'subtitle', 'description', 'category', 'level', 'language', 'promo_video_url', 'status',
  'prerequisites', 'target_audience',
] as const;
const REQUIRED_MESSAGE = 'This field is required.';

/**
 * Création (POST /api/courses/) ou modification (PATCH /api/courses/<slug>/) d'un cours.
 * Miniature : fichier `thumbnail_file` (multipart) sinon URL `thumbnail`.
 * Tous les champs sont obligatoires. Après une création, renvoie le slug : le formulaire ouvre l'éditeur
 * (programme à ajouter) une fois le message de succès affiché.
 */
export async function saveCourseAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const slug = String(formData.get('slug') || '');
  const file = formData.get('thumbnail_file');
  const hasFile = file instanceof File && file.size > 0;

  const values: Record<string, string> = {};
  for (const field of COURSE_FIELDS) {
    const value = formData.get(field);
    if (value !== null) values[field] = String(value).trim();
  }
  // Cours gratuit : prix et remise à 0 (les champs de prix ne sont pas affichés)
  if (formData.get('pricing') === 'free') {
    values.price = '0';
    values.discount_price = '0';
  }
  if (!values.discount_price) values.discount_price = '0';
  if (!values.status) delete values.status;
  const thumbnailUrl = String(formData.get('thumbnail') || '').trim();

  // Tous les champs du formulaire sont obligatoires, sauf la miniature d'un cours existant
  // (même règle que CourseForm, revérifiée ici)
  const missing: Record<string, string> = {};
  for (const field of REQUIRED_COURSE_FIELDS) {
    if (!values[field]) missing[field] = REQUIRED_MESSAGE;
  }
  if (formData.get('pricing') !== 'free' && !(Number(values.price) > 0)) missing.price = 'Enter a price above 0.';
  if (!slug && !hasFile && !thumbnailUrl) missing.thumbnail = 'Add a thumbnail: enter an image URL or upload a file.';
  if (Object.keys(missing).length) {
    return { ok: false, message: 'Please fill in all the required fields.', errors: missing };
  }

  let body: BodyInit;
  if (hasFile) {
    const multipart = new FormData();
    Object.entries(values).forEach(([key, value]) => multipart.append(key, value));
    multipart.append('thumbnail', file);
    body = multipart;
  } else {
    body = JSON.stringify({ ...values, thumbnail: thumbnailUrl || null, promo_video_url: values.promo_video_url || null });
  }

  const response = await apiCall(slug ? `/api/courses/${encodeURIComponent(slug)}/` : '/api/courses/', {
    method: slug ? 'PATCH' : 'POST',
    body,
  });
  if (!response.ok) return { ok: false, ...readErrors(response.data) };

  revalidatePath(MANAGE_PATH, 'layout');
  const saved = response.data as { slug: string; thumbnail?: string | null };
  // Création : réponse immédiate (message de succès), le navigateur ouvre ensuite l'éditeur.
  // Un redirect() ici ferait attendre le rendu complet de l'éditeur avant tout retour visible.
  if (!slug) return { ok: true, message: 'Course created.', createdSlug: saved.slug };
  if (saved.slug !== slug) redirect(`${MANAGE_PATH}/${saved.slug}`);
  return { ok: true, message: 'Course saved.', thumbnail: saved.thumbnail ?? null };
}

export async function deleteCourseAction(slug: string): Promise<ActionResult> {
  const response = await apiCall(`/api/courses/${encodeURIComponent(slug)}/`, { method: 'DELETE' });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Course deleted.');
}

/** Instructeur : draft <-> review (soumission). Administrateur : publier / remettre en brouillon. */
export async function setCourseStatusAction(slug: string, status: CourseStatus): Promise<ActionResult> {
  const response = await apiCall(`/api/courses/${encodeURIComponent(slug)}/status/`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  });
  revalidatePath(MANAGE_PATH, 'layout');
  const labels: Record<CourseStatus, string> = {
    draft: 'Course moved back to draft.',
    review: 'Course submitted for review.',
    published: 'Course published.',
  };
  return result(response, labels[status]);
}

// ---------------------------------------------------------------------------
// Programme : modules, leçons et vidéos
// ---------------------------------------------------------------------------

export interface ModuleInput {
  id?: string;
  course: string;
  title: string;
  description: string;
  order: number;
  is_published: boolean;
}

export async function saveModuleAction(input: ModuleInput): Promise<ActionResult> {
  const { id, ...payload } = input;
  const response = await apiCall(id ? `/api/modules/${id}/` : '/api/modules/', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(payload),
  });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, id ? 'Module updated.' : 'Module added.');
}

export async function deleteModuleAction(id: string): Promise<ActionResult> {
  const response = await apiCall(`/api/modules/${id}/`, { method: 'DELETE' });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Module deleted.');
}

export interface LessonInput {
  id?: string;
  module: string;
  title: string;
  description: string;
  lesson_type: string;
  duration_in_minutes: number;
  order: number;
  is_preview: boolean;
  is_published: boolean;
  /** URL de la vidéo (YouTube…) ; vide = pas de vidéo. */
  video_url: string;
  video_id?: string | null;
  /** Champs envoyés seulement si le formulaire les affiche (selon le type de leçon) */
  content?: string;
  lab?: string | null;
}

/** Enregistre la leçon puis crée / met à jour / supprime sa vidéo (/api/videos/). */
export async function saveLessonAction(input: LessonInput): Promise<ActionResult> {
  const { id, video_url: videoUrl, video_id: videoId, ...payload } = input;
  const response = await apiCall(id ? `/api/lessons/${id}/` : '/api/lessons/', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(payload),
  });
  if (!response.ok) return { ok: false, ...readErrors(response.data) };

  const lessonId = (response.data as { id: string }).id;
  const url = videoUrl.trim();
  let video = { ok: true, data: null as unknown };
  if (url) {
    const provider = /youtu\.?be/.test(url) ? 'YOUTUBE' : /vimeo\.com/.test(url) ? 'VIMEO' : 'OTHER';
    video = await apiCall(videoId ? `/api/videos/${videoId}/` : '/api/videos/', {
      method: videoId ? 'PATCH' : 'POST',
      body: JSON.stringify({ lesson: lessonId, title: payload.title, provider, video_url: url }),
    });
  } else if (videoId) {
    video = await apiCall(`/api/videos/${videoId}/`, { method: 'DELETE' });
  }

  revalidatePath(MANAGE_PATH, 'layout');
  if (!video.ok) return { ok: false, message: `Lesson saved, but the video was rejected — ${readErrors(video.data).message}` };
  return { ok: true, message: id ? 'Lesson updated.' : 'Lesson added.', lessonId };
}

export async function deleteLessonAction(id: string): Promise<ActionResult> {
  const response = await apiCall(`/api/lessons/${id}/`, { method: 'DELETE' });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Lesson deleted.');
}

// ---------------------------------------------------------------------------
// Leçons LAB : labs pouvant être rattachés (publiés uniquement, règle de courses-api)
// ---------------------------------------------------------------------------

export interface LessonLabOption {
  id: string;
  slug: string;
  title: string;
  language: string;
}

/**
 * Labs publiés proposés dans l'éditeur de leçon : ceux de /api/labs/manage/ (labs de l'instructeur,
 * tous pour un admin) et ceux du catalogue /api/labs/ (labs publiés des autres auteurs).
 */
export async function getLessonLabOptions(): Promise<LessonLabOption[]> {
  const [managed, catalog] = await Promise.all([
    apiCall('/api/labs/manage/?status=published'),
    apiCall('/api/labs/'),
  ]);
  const options = new Map<string, LessonLabOption>();
  for (const response of [managed, catalog]) {
    if (!response.ok || !Array.isArray(response.data)) continue;
    for (const lab of response.data as (LessonLabOption & { status?: string })[]) {
      if (lab.status && lab.status !== 'published') continue;
      options.set(lab.id, { id: lab.id, slug: lab.slug, title: lab.title, language: lab.language });
    }
  }
  return [...options.values()].sort((a, b) => a.title.localeCompare(b.title));
}

// ---------------------------------------------------------------------------
// Ordre des modules et des leçons (flèches de l'éditeur de programme)
// ---------------------------------------------------------------------------

export async function reorderModulesAction(courseSlug: string, ids: string[]): Promise<ActionResult> {
  const response = await apiCall(`/api/courses/${encodeURIComponent(courseSlug)}/reorder-modules/`, {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Module order saved.');
}

export async function reorderLessonsAction(moduleId: string, ids: string[]): Promise<ActionResult> {
  const response = await apiCall(`/api/modules/${encodeURIComponent(moduleId)}/reorder-lessons/`, {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Lesson order saved.');
}

// ---------------------------------------------------------------------------
// Pièces jointes d'une leçon (/api/resources/) : fichier stocké par courses-api ou lien externe
// ---------------------------------------------------------------------------

export async function addLessonResourceAction(formData: FormData): Promise<ActionResult> {
  const lesson = String(formData.get('lesson') || '');
  const title = String(formData.get('title') || '').trim();
  const link = String(formData.get('external_url') || '').trim();
  const file = formData.get('file');
  const hasFile = file instanceof File && file.size > 0;
  if (!lesson) return { ok: false, message: 'Save the lesson before adding attachments.' };
  if (!title) return { ok: false, message: 'Give the attachment a title.', errors: { title: 'This field is required.' } };
  if (!hasFile && !link) return { ok: false, message: 'Choose a file or enter a link.' };

  let body: BodyInit;
  if (hasFile) {
    const multipart = new FormData();
    multipart.append('lesson', lesson);
    multipart.append('title', title);
    multipart.append('is_published', 'true');
    multipart.append('file', file);
    body = multipart;
  } else {
    body = JSON.stringify({ lesson, title, external_url: link, resource_type: 'EXTERNAL_LINK', is_published: true });
  }
  const response = await apiCall('/api/resources/', { method: 'POST', body });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Attachment added.');
}

export async function deleteResourceAction(id: string): Promise<ActionResult> {
  const response = await apiCall(`/api/resources/${encodeURIComponent(id)}/`, { method: 'DELETE' });
  revalidatePath(MANAGE_PATH, 'layout');
  return result(response, 'Attachment deleted.');
}
