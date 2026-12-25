import { FALLBACK_SEED, getDailyVerse, getVerseSeed, localDateKey, millisecondsUntilMidnight } from "./daily-verses.js";
import { isFavorite, readFavorites, toggleFavorite, writeFavorites } from "./favorite-verses.js";

const GREETINGS = {
  auto: { label: "A MOMENT OF GRACE", title: "A little light for your day.", ornament: "✧" },
  rose: { label: "A MOMENT OF GRACE", title: "A little light for your day.", ornament: "✧" },
  "rose-dark": { label: "A QUIET MOMENT", title: "Rest in a little grace.", ornament: "☾" },
  matcha: { label: "A SIP OF STILLNESS", title: "Pause, breathe, be still.", ornament: "❦" },
  bookish: { label: "THE DAILY READING", title: "A little light for this chapter.", ornament: "❧" },
  cyber: { label: "DAILY SIGNAL / 01", title: "Faith in the noise.", ornament: "+" },
  beach: { label: "A MOMENT BY THE SEA", title: "Let your soul catch its breath.", ornament: "🐚" },
  christmas: { label: "THE HOLIDAY STUDIO", title: "A little merry, a little grace.", ornament: "✧" },
  dreamer: { label: "LONG STORY SHORT", title: "do a little, do it daily", ornament: "✿" },
  "her-era": { label: "THE HER ERA RULES", title: "Walk in like you own it.", ornament: "♡" },
  memoir: { label: "TO HER, WITH LOVE", title: "A memoir, written by her.", ornament: "✧" },
};

export function greetingForTheme(theme) {
  return GREETINGS[theme] || GREETINGS.auto;
}

export function salutation(date) {
  const hour = date.getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

const escHtml = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// getTheme is read on each refresh: switching looks never changes today's verse.
// Dependencies are injectable so midnight/resume behavior can be tested without a browser.
export function initDailyInspiration(getTheme, { root = document, host = window, now = () => new Date() } = {}) {
  const card = root.querySelector("#daily-inspiration");
  if (!card) return { refresh() {}, destroy() {} };
  const find = (id) => root.querySelector(`#${id}`);
  let seed = FALLBACK_SEED;
  try { seed = getVerseSeed(host.localStorage); } catch { /* Storage may be disabled entirely. */ }
  let favorites = [];
  try { favorites = readFavorites(host.localStorage); } catch { favorites = []; }
  let currentVerse = null;
  const favBtn = find("daily-fav-btn");
  const favsToggle = find("daily-favs-toggle");
  const favsPanel = find("daily-favorites");
  const favsList = find("daily-favs-list");
  let timer;
  let stopped = false;

  const setText = (el, value) => { if (el) el.textContent = value; };
  const setAttr = (el, key, value) => { el?.setAttribute?.(key, value); };

  function saveFavorites() {
    try { writeFavorites(host.localStorage, favorites); } catch { /* In-memory favorites still work this visit. */ }
  }

  function renderFavButton() {
    if (!favBtn) return;
    const fav = Boolean(currentVerse) && isFavorite(favorites, currentVerse);
    setAttr(favBtn, "aria-pressed", String(fav));
    setText(favBtn, fav ? "♥ Favorited" : "♡ Favorite");
  }

  function renderFavorites() {
    const n = favorites.length;
    if (favsToggle) {
      favsToggle.hidden = !n;
      setText(favsToggle, n ? `♥ Favorites (${n})` : "");
      setAttr(favsToggle, "aria-expanded", String(Boolean(favsPanel) && !favsPanel.hidden));
    }
    if (favsList) {
      favsList.innerHTML = n
        ? favorites.map((f, i) => `<div class="daily-fav-item"><blockquote><p>${escHtml(f.text)}</p><cite>${escHtml(f.reference)}</cite>${f.date ? `<span class="daily-fav-date"> · ${escHtml(f.date)}</span>` : ""}</blockquote><button type="button" class="daily-fav-remove" data-fav-remove="${i}" aria-label="Remove favorite verse">×</button></div>`).join("")
        : `<p class="daily-favs-empty">No favorite verses yet — tap ♡ Favorite on a verse you love.</p>`;
    }
    renderFavButton();
  }

  function onFavClick() {
    if (stopped || !currentVerse) return;
    favorites = toggleFavorite(favorites, currentVerse);
    saveFavorites();
    renderFavorites();
  }

  function onFavsToggle() {
    if (stopped || !favsPanel) return;
    favsPanel.hidden = !favsPanel.hidden;
    setAttr(favsToggle, "aria-expanded", String(!favsPanel.hidden));
    if (!favsPanel.hidden) renderFavorites();
  }

  function onPanelClick(e) {
    if (stopped) return;
    const btn = e.target?.closest?.("[data-fav-remove]");
    if (!btn) return;
    const i = Number(btn.dataset?.favRemove ?? btn.getAttribute?.("data-fav-remove"));
    if (!Number.isInteger(i) || !favorites[i]) return;
    favorites = favorites.filter((_, j) => j !== i);
    saveFavorites();
    renderFavorites();
  }

  favBtn?.addEventListener?.("click", onFavClick);
  favsToggle?.addEventListener?.("click", onFavsToggle);
  favsPanel?.addEventListener?.("click", onPanelClick);

  function refresh() {
    if (stopped) return;
    const date = now();
    const greeting = greetingForTheme(getTheme());
    const verse = getDailyVerse(date, seed);
    currentVerse = { reference: verse.reference, text: verse.text, date: localDateKey(date) };
    find("daily-salutation").textContent = salutation(date);
    find("daily-label").textContent = greeting.label;
    find("daily-title").textContent = greeting.title;
    find("daily-ornament").textContent = greeting.ornament;
    const time = find("daily-date");
    time.dateTime = localDateKey(date);
    time.textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(date);
    find("daily-verse-text").textContent = verse.text;
    find("daily-verse-reference").textContent = verse.reference;
    card.hidden = false;
    renderFavorites();
    host.clearTimeout(timer);
    timer = host.setTimeout(refresh, millisecondsUntilMidnight(date));
  }

  function onVisible() {
    if (!root.hidden) refresh();
  }
  root.addEventListener("visibilitychange", onVisible);
  host.addEventListener("focus", refresh);
  host.addEventListener("pageshow", refresh);
  refresh();
  return {
    refresh,
    destroy() {
      stopped = true;
      favBtn?.removeEventListener?.("click", onFavClick);
      favsToggle?.removeEventListener?.("click", onFavsToggle);
      favsPanel?.removeEventListener?.("click", onPanelClick);
      host.clearTimeout(timer);
      root.removeEventListener("visibilitychange", onVisible);
      host.removeEventListener("focus", refresh);
      host.removeEventListener("pageshow", refresh);
    },
  };
}
