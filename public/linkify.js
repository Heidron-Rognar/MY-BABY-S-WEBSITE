// Turn pasted web addresses into clickable links, without touching anything else.
// Shared by the web UI (notes) and the Telegram worker (reminder messages).

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;

function escapeText(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
function escapeAttr(s) {
  return String(s ?? "").replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c]);
}

// A pasted sentence rarely ends where the address does: "see https://ex.com/a." —
// drop sentence punctuation and closing brackets that are not balanced inside the URL.
function trimUrl(raw) {
  let end = raw.length;
  while (end > 0) {
    const ch = raw[end - 1];
    if (".,;:!?".includes(ch)) { end--; continue; }
    if (ch === ")" || ch === "]" || ch === "}") {
      const open = ch === ")" ? "(" : ch === "]" ? "[" : "{";
      const slice = raw.slice(0, end);
      if (slice.split(ch).length - 1 > slice.split(open).length - 1) { end--; continue; }
    }
    break;
  }
  return raw.slice(0, end);
}

/** All links in a piece of text, as { text (as written), href (clickable) } — in order, duplicates kept. */
export function findLinks(text) {
  const links = [];
  for (const match of String(text ?? "").matchAll(URL_PATTERN)) {
    const display = trimUrl(match[1]);
    if (display.length <= ("www.").length && !/^https?:\/\//i.test(display)) continue;
    if (/^https?:\/\/$/i.test(display)) continue;
    links.push({ text: display, href: /^www\./i.test(display) ? `https://${display}` : display });
  }
  return links;
}

/** HTML-escaped text with every detected address wrapped in a real link. `esc` overrides the text escaper. */
export function linkifyHtml(text, esc = escapeText) {
  const source = String(text ?? "");
  let html = "";
  let last = 0;
  for (const match of source.matchAll(URL_PATTERN)) {
    const display = trimUrl(match[1]);
    if (!display || /^https?:\/\/$/i.test(display)) continue;
    const href = /^www\./i.test(display) ? `https://${display}` : display;
    html += esc(source.slice(last, match.index));
    html += `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${esc(display)}</a>`;
    last = match.index + display.length;
  }
  html += esc(source.slice(last));
  return html;
}
