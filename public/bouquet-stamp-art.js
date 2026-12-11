// One-of-a-kind bouquet gift stamp. Original, self-contained vector artwork.
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

export function bouquetStampSvg(style = {}) {
  const color = esc(style.color || "#d94b91");
  let holes = "";
  for (let x = 16; x < 180; x += 16) holes += `<circle cx="${x}" cy="6" r="4"/><circle cx="${x}" cy="204" r="4"/>`;
  for (let y = 20; y < 204; y += 16) holes += `<circle cx="6" cy="${y}" r="4"/><circle cx="174" cy="${y}" r="4"/>`;
  const flower = (x, y, size, petal, center) => {
    const petals = [0, 60, 120, 180, 240, 300].map((angle) =>
      `<ellipse cx="0" cy="-${(size * .58).toFixed(1)}" rx="${(size * .34).toFixed(1)}" ry="${(size * .62).toFixed(1)}" transform="rotate(${angle})" fill="${petal}" stroke="#75446f" stroke-width=".65"/>`
    ).join("");
    return `<g transform="translate(${x} ${y})">${petals}<circle r="${(size * .3).toFixed(1)}" fill="${center}" stroke="#a66c42" stroke-width=".7"/><circle cx="-.8" cy="-1" r="${(size * .08).toFixed(1)}" fill="#fff6c8"/></g>`;
  };
  const blooms = [
    flower(60, 88, 6.2, "#ff82bd", "#ffe78a"),
    flower(74, 71, 7.2, "#ffca70", "#fff3b0"),
    flower(90, 62, 8.5, "#ff68aa", "#ffe48b"),
    flower(106, 71, 7.2, "#b797ff", "#fff0a1"),
    flower(120, 88, 6.2, "#ff987a", "#fff0a1"),
    flower(78, 91, 5.7, "#e58dff", "#fff1aa"),
    flower(102, 91, 5.7, "#ff80a8", "#ffeb99"),
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 210"><defs>
    <mask id="bouquet-paper"><rect x="6" y="6" width="168" height="198" fill="white"/><g fill="black">${holes}</g></mask>
    <radialGradient id="bouquet-sky" cx="50%" cy="40%" r="75%"><stop stop-color="#563560"/><stop offset=".7" stop-color="#302044"/><stop offset="1" stop-color="#211934"/></radialGradient>
    <linearGradient id="bouquet-wrap" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe0a2"/><stop offset=".48" stop-color="#f6c1da"/><stop offset="1" stop-color="#c7a6ff"/></linearGradient>
    <linearGradient id="bouquet-foil" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0a5"/><stop offset=".5" stop-color="#f4a4dc"/><stop offset="1" stop-color="#a8a1ff"/></linearGradient>
    <clipPath id="bouquet-scene"><rect x="21" y="38" width="138" height="112" rx="3"/></clipPath>
  </defs><g mask="url(#bouquet-paper)">
    <rect x="6" y="6" width="168" height="198" fill="#231a36"/>
    <rect x="14" y="14" width="152" height="182" fill="none" stroke="url(#bouquet-foil)" stroke-width="2"/>
    <rect x="21" y="38" width="138" height="112" rx="3" fill="url(#bouquet-sky)" stroke="#e9c982" stroke-opacity=".75"/>
    <g clip-path="url(#bouquet-scene)">
      <circle cx="90" cy="99" r="48" fill="#f5afd9" opacity=".08"/>
      <path d="M21 132q69-18 138 0v18H21z" fill="#516e65" opacity=".62"/>
      <g fill="none" stroke="#6eaf86" stroke-width="2" stroke-linecap="round">
        <path d="M60 91q5 27 29 57M74 76q0 39 16 72M90 68q-2 39 0 80M106 76q0 39-16 64M120 91q-7 29-29 57M78 96q3 26 12 44M102 96q-3 26-12 44"/>
      </g>
      <g stroke="#3f755b" stroke-width=".8" stroke-linejoin="round">
        <path d="M68 116q-14-13-20-6 2 13 19 14 4-3 1-8z" fill="#85d39a"/>
        <path d="M79 126q-15-9-19 0 5 11 21 8 3-4-2-8z" fill="#66bd83"/>
        <path d="M111 116q14-13 20-6-2 13-19 14-4-3-1-8z" fill="#85d39a"/>
        <path d="M101 128q15-10 20-1-5 12-21 9-3-4 1-8z" fill="#66bd83"/>
      </g>
      ${blooms}
      <g fill="#ffe6a1" opacity=".95"><path d="M43 64l1.4 4 4 1.4-4 1.5-1.4 4-1.5-4-4-1.5 4-1.4z"/><path d="M138 72l1 2.8 2.8 1-2.8 1.1-1 2.8-1.1-2.8-2.8-1.1 2.8-1z"/><circle cx="45" cy="105" r="1.3"/><circle cx="138" cy="111" r="1.4"/></g>
      <path d="M48 108q42 14 84 0l-22 43q-20 12-40 0z" fill="url(#bouquet-wrap)" stroke="#fff0c5" stroke-width="1.2"/>
      <path d="M56 113q22 19 34 43m34-43q-22 19-34 43M90 119v39" fill="none" stroke="#fff9e7" stroke-opacity=".75" stroke-width="1.1"/>
      <path d="M90 145c-12-11-19 1-8 6l8 4 8-4c11-5 4-17-8-6z" fill="#d84f93" stroke="#fff0c5" stroke-width="1.2"/>
      <path d="M85 153q-1 10-9 14 10 1 16-8m3-6q1 10 9 14-10 1-16-8" fill="#e873ad" stroke="#fff0c5" stroke-width="1" stroke-linejoin="round"/>
    </g>
    <text x="90" y="29" text-anchor="middle" font-family="Georgia,serif" font-size="9" letter-spacing="2" fill="url(#bouquet-foil)">JUST BECAUSE</text>
    <text x="90" y="168" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="10" letter-spacing=".8" fill="#fff0c5">A BOUQUET FOR YOU</text>
    <text x="90" y="183" text-anchor="middle" font-family="Georgia,serif" font-size="8" letter-spacing="1.3" fill="url(#bouquet-foil)">ONE OF A KIND · RARE</text>
    <text x="90" y="196" text-anchor="middle" font-family="Georgia,serif" font-size="6" letter-spacing="1.4" fill="#f5c9e8">WITH LOVE, ALWAYS</text>
  </g></svg>`;
}
