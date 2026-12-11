'use client';

// Cœur de la page d'un cours : même état que les cartes de /courses (lib/useFavorites, courses-api),
// donc conservé après un rechargement et sur les autres appareils.
import { Heart } from 'lucide-react';

import { useFavorites } from '@/lib/useFavorites';

export default function FavoriteButton({ courseId }: { courseId: string }) {
  const { favoriteIds, toggleFavorite } = useFavorites();
  const isFavorite = favoriteIds.has(courseId);

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(courseId)}
      aria-pressed={isFavorite}
      className="btn btn-secondary btn-block"
    >
      <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 stroke-red-500' : ''}`} aria-hidden="true" />
      {isFavorite ? 'Saved to favourites' : 'Add to favourites'}
    </button>
  );
}
