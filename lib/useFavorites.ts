'use client';

// lib/useFavorites.ts — favoris partagés par toutes les cartes de la page (« Recently added » et
// la grille de /courses) : chargés une fois depuis courses-api, mis à jour de façon optimiste.
import { useCallback, useEffect, useState } from 'react';

import { getMyFavoriteIds, setFavoriteAction } from '@/actions/favorites';
import { LOGIN_URL } from '@/components/header/navigation';

let favorites = new Set<string>();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function load(): Promise<void> {
  loading ??= getMyFavoriteIds()
    .then((ids) => {
      favorites = new Set(ids ?? []);
      emit();
    })
    .catch(() => undefined);
  return loading;
}

function update(id: string, favorite: boolean) {
  favorites = new Set(favorites);
  if (favorite) favorites.add(id);
  else favorites.delete(id);
  emit();
}

/** Connexion requise : passe par le SSO puis revient sur la page courante. */
function goToLogin() {
  const back = `${window.location.pathname}${window.location.search}`;
  // Route handler (/api/auth/login), pas une page : navigation complète voulue, comme les liens « Log in »
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = `${LOGIN_URL}&redirect=${encodeURIComponent(back)}`;
}

/** Réinitialise le cache du module (tests). */
export function resetFavoritesCache() {
  favorites = new Set();
  loading = null;
  listeners.clear();
}

export function useFavorites() {
  const [ids, setIds] = useState<ReadonlySet<string>>(favorites);

  useEffect(() => {
    const listener = () => setIds(favorites);
    listeners.add(listener);
    load().then(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    const favorite = !favorites.has(id);
    update(id, favorite);
    const result = await setFavoriteAction(id, favorite);
    if (result.ok) return;
    update(id, !favorite); // échec : retour à l'état enregistré
    if (result.needsLogin) goToLogin();
  }, []);

  return { favoriteIds: ids, toggleFavorite };
}
