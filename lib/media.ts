// lib/media.ts — URL d'image (miniature de cours, avatar) sûre à afficher dans une page HTTPS

const LOCAL_HOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

/**
 * Renvoie une URL d'image affichable sans erreur dans la console, sinon `null` (le composant
 * affiche alors son image ou son fond par défaut) :
 * - `http://…` est passé en `https://` (sinon contenu mixte bloqué sur learn2ignite.com),
 *   sauf `localhost` / `127.0.0.1` (pile locale en HTTP) ;
 * - `//hote/…` devient `https://hote/…` ;
 * - un chemin relatif (`/courses/thumbnails/…`, fichier uploadé dans courses-api) est ignoré :
 *   il serait résolu sur le domaine du front (404) et courses-api ne sert pas ses fichiers en
 *   production (disque éphémère Cloud Run, `/media/` servi seulement en DEBUG) ;
 * - valeur vide ou `"string"` (valeur d'exemple Swagger) → `null`.
 */
export function safeImageUrl(url: string | null | undefined): string | null {
  const value = (url || '').trim();
  if (!value || value === 'string') return null;
  if (value.startsWith('//')) return `https:${value}`;
  if (/^http:\/\//i.test(value)) {
    return LOCAL_HOST.test(value) ? value : value.replace(/^http:/i, 'https:');
  }
  if (/^https:\/\//i.test(value)) return value;
  return null;
}
