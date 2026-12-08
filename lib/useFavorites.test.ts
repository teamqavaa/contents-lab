import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  getMyFavoriteIds: vi.fn<() => Promise<string[] | null>>(),
  setFavoriteAction: vi.fn<(id: string, favorite: boolean) => Promise<{ ok: boolean; needsLogin?: boolean }>>(),
}));
vi.mock('@/actions/favorites', () => api);

import { resetFavoritesCache, useFavorites } from './useFavorites';

describe('useFavorites', () => {
  beforeEach(() => {
    resetFavoritesCache();
    api.getMyFavoriteIds.mockResolvedValue(['c1']);
    api.setFavoriteAction.mockResolvedValue({ ok: true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('charge les favoris enregistrés (ils survivent au rechargement)', async () => {
    const { result } = renderHook(() => useFavorites());
    await waitFor(() => expect(result.current.favoriteIds.has('c1')).toBe(true));
  });

  it("ajoute et retire un favori via l'API, partagé entre les composants", async () => {
    const a = renderHook(() => useFavorites());
    const b = renderHook(() => useFavorites());
    await waitFor(() => expect(a.result.current.favoriteIds.has('c1')).toBe(true));

    await act(() => a.result.current.toggleFavorite('c2'));
    expect(api.setFavoriteAction).toHaveBeenLastCalledWith('c2', true);
    expect(b.result.current.favoriteIds.has('c2')).toBe(true);

    await act(() => b.result.current.toggleFavorite('c1'));
    expect(api.setFavoriteAction).toHaveBeenLastCalledWith('c1', false);
    expect(a.result.current.favoriteIds.has('c1')).toBe(false);
  });

  it("revient en arrière si l'API refuse", async () => {
    api.setFavoriteAction.mockResolvedValue({ ok: false });
    const { result } = renderHook(() => useFavorites());
    await waitFor(() => expect(result.current.favoriteIds.has('c1')).toBe(true));
    await act(() => result.current.toggleFavorite('c2'));
    expect(result.current.favoriteIds.has('c2')).toBe(false);
  });

  it('envoie vers la connexion un visiteur non connecté', async () => {
    api.getMyFavoriteIds.mockResolvedValue(null);
    api.setFavoriteAction.mockResolvedValue({ ok: false, needsLogin: true });
    const location = { pathname: '/courses', search: '', href: '' };
    vi.stubGlobal('location', location);
    const { result } = renderHook(() => useFavorites());
    await act(() => result.current.toggleFavorite('c2'));
    expect(result.current.favoriteIds.has('c2')).toBe(false);
    expect(location.href).toBe('/api/auth/login?mode=login&redirect=%2Fcourses');
  });
});
