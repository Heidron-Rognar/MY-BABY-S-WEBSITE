// Favorite daily verses, saved on this device (like the theme and the verse seed).
// Pure helpers over a Storage-like object so the daily card stays testable.

export const FAVORITES_KEY = "cs-favorite-verses-v1";
export const MAX_FAVORITE_VERSES = 100;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function favoriteKey(verse) {
  if (!verse || typeof verse !== "object") return "";
  return `${str(verse.reference, 200)}\n${str(verse.text, 2000).replace(/\s+/g, " ")}`;
}

export function cleanFavorite(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const reference = str(value.reference, 200);
  const text = str(value.text, 2000);
  if (!reference || !text) return null;
  return { reference, text, date: DATE_RE.test(value.date) ? value.date : "" };
}

export function cleanFavorites(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    const favorite = cleanFavorite(item);
    if (!favorite) continue;
    const key = favoriteKey(favorite);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(favorite);
    if (out.length >= MAX_FAVORITE_VERSES) break;
  }
  return out;
}

export function readFavorites(storage) {
  try {
    if (!storage || typeof storage.getItem !== "function") return [];
    return cleanFavorites(JSON.parse(storage.getItem(FAVORITES_KEY) || "[]"));
  } catch { return []; }
}

export function writeFavorites(storage, favorites) {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    storage.setItem(FAVORITES_KEY, JSON.stringify(cleanFavorites(favorites)));
    return true;
  } catch { return false; }
}

export function isFavorite(favorites, verse) {
  const key = favoriteKey(verse);
  return Boolean(key) && cleanFavorites(favorites).some((f) => favoriteKey(f) === key);
}

/** Returns a new list with the verse added (newest first) or removed when already present. */
export function toggleFavorite(favorites, verse) {
  const list = cleanFavorites(favorites);
  const clean = cleanFavorite(verse);
  if (!clean) return list;
  const key = favoriteKey(clean);
  if (list.some((f) => favoriteKey(f) === key)) return list.filter((f) => favoriteKey(f) !== key);
  return [clean, ...list].slice(0, MAX_FAVORITE_VERSES);
}
