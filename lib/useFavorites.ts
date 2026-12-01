'use client';

// lib/useFavorites.ts — cours favoris enregistrés dans le navigateur (localStorage).
// Partage par CourseExplorer et RecentlyAddedCourses : un coeur cliqué à un endroit est
// mis à jour partout sur la page et dans les autres onglets. Par navigateur
import { useCallback, useMemo, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'ignite:favorites';
const CHANGE_EVENT = 'favoritesChange';

// Copie en memoire si le stockage est indisponible
let memoryValue = '[]';

function readRaw(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '[]';
  } catch {
    return memoryValue;
  }
}

function parseIds(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveIds(ids: string[]) {
  const raw = JSON.stringify(ids);
  memoryValue = raw;
  try {
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Stockage refuse : les favoris restent valables jusqu'au rechargement de la page
  }
  // Previent les autres composants de la page
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// Côté serveur : aucun favori
const getServerSnapshot = () => '[]';

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, readRaw, getServerSnapshot);
  const favoriteIds = useMemo(() => new Set(parseIds(raw)), [raw]);

  const isFavorite = useCallback((id: string) => favoriteIds.has(id), [favoriteIds]);

  const toggleFavorite = useCallback((id: string) => {
    const ids = new Set(parseIds(readRaw()));
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    saveIds([...ids]);
  }, []);

  return { favoriteIds, isFavorite, toggleFavorite };
}
