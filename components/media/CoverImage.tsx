'use client';

// Miniature de carte (cours, career track…) : si l'image ne se charge pas (photo supprimée, 404,
// domaine bloqué…), elle disparaît et laisse voir le fond dégradé du conteneur parent au lieu
// de l'icône d'image cassée du navigateur. Le parent porte le fond et les dimensions.
import Image from 'next/image';
import { useCallback, useState } from 'react';

interface CoverImageProps {
  /** URL déjà nettoyée (safeImageUrl) ; rien n'est rendu si elle est vide. */
  src: string | null | undefined;
  alt?: string;
  className?: string;
  /** Passe par next/image (fill + optimisation) : domaines déclarés dans next.config.ts ou image locale. */
  optimized?: boolean;
  sizes?: string;
}

export default function CoverImage({ src, alt = '', className = '', optimized = false, sizes }: CoverImageProps) {
  // Mémorise l'URL en échec : une nouvelle URL est retentée.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const markFailed = useCallback(() => setFailedSrc(src ?? null), [src]);

  // Image rendue côté serveur : son erreur peut survenir avant l'hydratation (onError perdu).
  // Au montage, une image « complète » sans largeur est une image en échec.
  const checkAlreadyFailed = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth === 0) markFailed();
    },
    [markFailed],
  );

  if (!src || failedSrc === src) return null;

  if (optimized) {
    // next/image relance lui-même l'erreur survenue avant l'hydratation.
    return <Image src={src} alt={alt} fill sizes={sizes} className={className} onError={markFailed} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatures servies par courses-api (domaines variables)
    <img ref={checkAlreadyFailed} src={src} alt={alt} className={className} onError={markFailed} />
  );
}
