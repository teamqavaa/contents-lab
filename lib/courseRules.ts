// lib/courseRules.ts — règles de saisie des cours, identiques à celles de courses-api
// (longueurs, liens vidéo, fichiers) : le formulaire prévient avant l'envoi, l'API revérifie tout.

export const LIMITS = {
  courseTitle: 120,
  courseSubtitle: 200,
  courseDescription: 5000,
  courseLongText: 2000,
  moduleTitle: 120,
  moduleDescription: 2000,
  lessonTitle: 120,
  lessonDescription: 1000,
  lessonContent: 50000,
  resourceTitle: 120,
} as const;

const MB = 1024 * 1024;
export const IMAGE_MAX_BYTES = 2 * MB;
export const DOCUMENT_MAX_BYTES = 10 * MB;
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';
const IMAGE_TYPES = IMAGE_ACCEPT.split(',');
export const DOCUMENT_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'pptx', 'zip', 'txt', 'md', 'csv'];
export const DOCUMENT_ACCEPT = DOCUMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

export const INVALID_VIDEO_URL =
  'Enter a valid YouTube or Vimeo video link, for example https://www.youtube.com/watch?v=… or https://vimeo.com/123456789.';

const YOUTUBE_HOSTS = new Set([
  'youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com',
]);
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);
const YOUTUBE_ID = /^[\w-]{11}$/;

/** Lien YouTube ou Vimeo reconnu (même règle que core/video_urls.py de courses-api). */
export function isSupportedVideoUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') return YOUTUBE_ID.test(parts[0] ?? '');
  if (YOUTUBE_HOSTS.has(host)) {
    if (parts[0] === 'watch') return YOUTUBE_ID.test(url.searchParams.get('v') ?? '');
    return parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0]) && YOUTUBE_ID.test(parts[1]);
  }
  if (VIMEO_HOSTS.has(host)) return parts.some((part) => /^\d+$/.test(part));
  return false;
}

const formatMb = (bytes: number) => `${Math.round(bytes / MB)} MB`;

/** Message d'erreur pour une image refusée, ou null si elle est acceptée. */
export function checkImageFile(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Unsupported image type. Upload a JPG, PNG, WebP or GIF image.';
  if (file.size > IMAGE_MAX_BYTES) return `The image is too large: the maximum size is ${formatMb(IMAGE_MAX_BYTES)}.`;
  if (file.size === 0) return 'The image is empty.';
  return null;
}

/** Message d'erreur pour un document refusé, ou null s'il est accepté. */
export function checkDocumentFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!DOCUMENT_EXTENSIONS.includes(extension)) {
    return `Unsupported file type. Allowed types: ${DOCUMENT_EXTENSIONS.map((ext) => ext.toUpperCase()).join(', ')}.`;
  }
  if (file.size > DOCUMENT_MAX_BYTES) return `The file is too large: the maximum size is ${formatMb(DOCUMENT_MAX_BYTES)}.`;
  if (file.size === 0) return 'The file is empty.';
  return null;
}
