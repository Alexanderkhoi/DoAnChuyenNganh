import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'carrent_favorites';
const CHANGE_EVENT = 'carrent:favorites-changed';

function readFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeFavorites(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: ids }));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

/**
 * Shared client-side favorite vehicles hook backed by localStorage.
 */
export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState(readFavorites);

  useEffect(() => {
    const sync = () => setFavoriteIds(readFavorites());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isFavorite = useCallback(
    (id) => favoriteIds.includes(String(id)),
    [favoriteIds],
  );

  const toggleFavorite = useCallback((id) => {
    const key = String(id);
    const current = readFavorites();
    const next = current.includes(key)
      ? current.filter((item) => item !== key)
      : [...current, key];
    writeFavorites(next);
    setFavoriteIds(next);
  }, []);

  return { favoriteIds, isFavorite, toggleFavorite };
}
