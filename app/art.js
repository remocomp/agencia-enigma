// Original SVG art: Lupa the detective owl, rank badges, and the picture puzzles.
// Picture templates never draw the answer unless they are the answer picture.

const INK = '#1F2340';

export function lupa(mood = 'curious', { size = 120, cls = '' } = {}) {
  const eyes = {
    curious: `<circle cx="78" cy="98" r="9" fill="${INK}"/><circle cx="122" cy="98" r="9" fill="${INK}"/>
      <circle cx="81" cy="95" r="3" fill="#fff"/><circle cx="125" cy="95" r="3" fill="#fff"/>`,
    think: `<circle cx="82" cy="92" r="9" fill="${INK}"/><circle cx="126" cy="92" r="9" fill="${INK}"/>
      <circle cx="85" cy="89" r="3" fill="#fff"/><circle cx="129" cy="89" r="3" fill="#fff"/>`,
    happy: `<path d="M68 100q10-12 20 0M112 100q10-12 20 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    wow: `<circle cx="78" cy="98" r="12" fill="${INK}"/><circle cx="122" cy="98" r="12" fill="${INK}"/>
      <circle cx="82" cy="93" r="4" fill="#fff"/><circle cx="126" cy="93" r="4" fill="#fff"/>`
  }[mood] || '';
  const beak = mood === 'wow'
    ? `<ellipse cx="100" cy="122" rx="7" ry="9" fill="#E8604C"/>`
    : `<path d="M92 114l8 12 8-12z" fill="#F2B33D"/>`;
  const wing = mood === 'think'
    ? `<path d="M138 150q18-6 12-30q-14 6-16 24z" fill="#9B5B2E"/>`
    : `<path d="M150 128q14 14 6 36q-14-6-16-26z" fill="#9B5B2E"/>`;
  return `<svg class="lupa ${cls}" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="188" rx="52" ry="7" fill="${INK}" opacity=".12"/>
    <path d="M50 128q-2-62 50-66q52 4 50 66q0 54-50 56q-50-2-50-56z" fill="#C97B3F"/>
    <path d="M70 140q30-20 60 0q4 36-30 40q-34-4-30-40z" fill="#F3D9B1"/>
    <path d="M82 150l6 6 6-6M106 150l6 6 6-6M94 164l6 6 6-6" fill="none" stroke="#C97B3F" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 128q-14 14-6 36q14-6 16-26z" fill="#9B5B2E"/>
    ${wing}
    <circle cx="78" cy="98" r="22" fill="#FFF8EC"/><circle cx="122" cy="98" r="22" fill="#FFF8EC"/>
    ${eyes}
    ${beak}
    <circle cx="122" cy="98" r="26" fill="none" stroke="#F2B33D" stroke-width="6"/>
    <path d="M141 117l18 20" stroke="#6B4423" stroke-width="9" stroke-linecap="round"/>
    <path d="M52 70q48-40 96 0q-6 6-48 6q-42 0-48-6z" fill="#7A5236"/>
    <path d="M64 66q36-34 72 0" fill="#8E6343"/>
    <path d="M72 60l56 0M80 50l40 0" stroke="#6B4423" stroke-width="3"/>
    <path d="M96 40q4-8 8 0" fill="none" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

// Rank badges: a star that gains points and colour as the rank grows.
const RANK_COLORS = ['#B9A58E', '#8FB3D9', '#57A773', '#F2B33D', '#E8604C', '#8E5BD6', '#1F2340'];
export function rankBadge(i, size = 44) {
  const c = RANK_COLORS[i] || RANK_COLORS[0];
  const stars = Math.min(i + 1, 7);
  let dots = '';
  for (let k = 0; k < stars; k++) {
    const a = (Math.PI * 2 * k) / stars - Math.PI / 2;
    dots += `<circle cx="${32 + 22 * Math.cos(a)}" cy="${32 + 22 * Math.sin(a)}" r="3" fill="#FFF8EC"/>`;
  }
  return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="${c}"/>${dots}
    <path d="M32 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#FFF8EC"/></svg>`;
}

// ---------- picture puzzles ----------

const box = (w, h, body) => `<svg class="pic" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;

function grid3() {
  let s = '';
  for (let i = 0; i <= 3; i++) {
    s += `<line x1="${40 + i * 80}" y1="20" x2="${40 + i * 80}" y2="260" />`;
    s += `<line x1="40" y1="${20 + i * 80}" x2="280" y2="${20 + i * 80}" />`;
  }
  return box(320, 280, `<g stroke="${INK}" stroke-width="5" stroke-linecap="round">${s}</g>`);
}

function triangles3() {
  // Big triangle split into 9 small ones (3 rows).
  const A = [160, 20], B = [20, 262], C = [300, 262];
  const P = (i, j) => { // i from top row 0..3, j along the row 0..i
    const t = i / 3;
    const L = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    const R = [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t];
    const u = i === 0 ? 0 : j / i;
    return [L[0] + (R[0] - L[0]) * u, L[1] + (R[1] - L[1]) * u];
  };
  let s = '';
  for (let i = 1; i <= 3; i++) {
    const a = P(i, 0), b = P(i, i);
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  }
  for (let k = 0; k <= 3; k++) {
    const a = P(k, 0), b = P(3, 3 - k);
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
    const c = P(k, k), d = P(3, k);
    s += `<line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}"/>`;
  }
  return box(320, 280, `<g stroke="${INK}" stroke-width="5" stroke-linecap="round">${s}</g>`);
}

function gearPath(cx, cy, r, teeth) {
  const pts = [];
  const n = teeth * 4;
  for (let k = 0; k < n; k++) {
    const a = (Math.PI * 2 * k) / n;
    const rr = k % 4 < 2 ? r + 9 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.28}" fill="#FFF8EC"/>`;
}

const cwArrow = (cx, cy, r) =>
  `<path d="M${cx - r * 0.6} ${cy - r * 0.8} A ${r} ${r} 0 0 1 ${cx + r * 0.95} ${cy + r * 0.2}" fill="none" stroke="#E8604C" stroke-width="7" stroke-linecap="round"/>
   <path d="M${cx + r * 0.95 - 11} ${cy + r * 0.2 - 9} L${cx + r * 0.95} ${cy + r * 0.2 + 4} L${cx + r * 0.95 + 11} ${cy + r * 0.2 - 9}" fill="none" stroke="#E8604C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;

function gearsRow5() {
  let s = '';
  const colors = ['#F2B33D', '#57A773', '#8FB3D9', '#E8604C', '#8E5BD6'];
  for (let i = 0; i < 5; i++) {
    s += `<g fill="${colors[i]}" stroke="${INK}" stroke-width="3">${gearPath(46 + i * 67, 90, 25, 8)}</g>`;
    s += `<text x="${46 + i * 67}" y="160" text-anchor="middle" class="pic-t">${i + 1}</text>`;
  }
  return box(380, 180, s + cwArrow(46, 90, 48));
}

function gearsRing3() {
  const g = [[110, 80], [210, 80], [160, 166]];
  const colors = ['#F2B33D', '#57A773', '#8FB3D9'];
  let s = '';
  g.forEach(([x, y], i) => { s += `<g fill="${colors[i]}" stroke="${INK}" stroke-width="3">${gearPath(x, y, 42, 10)}</g>`; });
  return box(320, 240, s);
}

function mirrorClock() {
  let ticks = '';
  for (let k = 0; k < 12; k++) {
    const a = (Math.PI * 2 * k) / 12;
    const r1 = k % 3 === 0 ? 70 : 78;
    ticks += `<line x1="${160 + r1 * Math.sin(a)}" y1="${130 - r1 * Math.cos(a)}" x2="${160 + 86 * Math.sin(a)}" y2="${130 - 86 * Math.cos(a)}"/>`;
  }
  return box(320, 260, `
    <rect x="30" y="8" width="260" height="244" rx="28" fill="#DCEBF5" stroke="#7A5236" stroke-width="10"/>
    <path d="M60 40l40-24M64 70l70-46M230 230l40-24" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/>
    <circle cx="160" cy="130" r="96" fill="#FFF8EC" stroke="${INK}" stroke-width="6"/>
    <g stroke="${INK}" stroke-width="6" stroke-linecap="round">${ticks}</g>
    <line x1="160" y1="130" x2="160" y2="58" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <line x1="160" y1="130" x2="214" y2="130" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="160" cy="130" r="8" fill="#E8604C"/>`);
}

function mullerLyer() {
  const y1 = 70, y2 = 190, x1 = 90, x2 = 250;
  return box(340, 260, `<g stroke="${INK}" stroke-width="7" stroke-linecap="round" fill="none">
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}"/>
    <path d="M${x1 + 34} ${y1 - 30}L${x1} ${y1}L${x1 + 34} ${y1 + 30}M${x2 - 34} ${y1 - 30}L${x2} ${y1}L${x2 - 34} ${y1 + 30}"/>
    <line x1="${x1}" y1="${y2}" x2="${x2}" y2="${y2}"/>
    <path d="M${x1 - 34} ${y2 - 30}L${x1} ${y2}L${x1 - 34} ${y2 + 30}M${x2 + 34} ${y2 - 30}L${x2} ${y2}L${x2 + 34} ${y2 + 30}"/></g>
    <text x="20" y="${y1 + 10}" class="pic-t">A</text><text x="20" y="${y2 + 10}" class="pic-t" dx="-6">B</text>`);
}

function ebbinghaus() {
  let s = `<circle cx="100" cy="130" r="22" fill="#E8604C"/>`;
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI * 2 * k) / 6;
    s += `<circle cx="${100 + 74 * Math.cos(a)}" cy="${130 + 74 * Math.sin(a)}" r="38" fill="#8FB3D9"/>`;
  }
  s += `<circle cx="262" cy="130" r="22" fill="#E8604C"/>`;
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * 2 * k) / 8;
    s += `<circle cx="${262 + 36 * Math.cos(a)}" cy="${130 + 36 * Math.sin(a)}" r="9" fill="#8FB3D9"/>`;
  }
  return box(320, 260, s + `<text x="100" y="250" text-anchor="middle" class="pic-t">A</text><text x="262" y="250" text-anchor="middle" class="pic-t">B</text>`);
}

const DOT = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="${INK}"/>`;
const NINE = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [90 + j * 70, 70 + i * 70]));

function nineDots() {
  return box(320, 280, NINE.map(([x, y]) => DOT(x, y)).join(''));
}

function nineDotsSolution() {
  // dot grid x: 90,160,230 ; y: 70,140,210. Path (0,0)->(3,0)->(0,3)->(0,0)->(2,2) in grid units
  // with y going up from the bottom-left dot.
  const X = (u) => 90 + u * 70, Y = (v) => 210 - v * 70;
  const pts = [[0, 0], [3, 0], [0, 3], [0, 0], [2, 2]].map(([u, v]) => `${X(u)},${Y(v)}`).join(' ');
  return box(320, 280, `<polyline points="${pts}" fill="none" stroke="#E8604C" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>`
    + NINE.map(([x, y]) => DOT(x, y)).join(''));
}

function glass(x, full, label) {
  return `<path d="M${x - 20} 60 L${x - 15} 170 L${x + 15} 170 L${x + 20} 60 Z" fill="#EAF4FB" stroke="${INK}" stroke-width="4"/>
    ${full ? `<path d="M${x - 18.5} 85 L${x - 15} 168 L${x + 15} 168 L${x + 18.5} 85 Z" fill="#E8604C" opacity=".85"/>` : ''}
    <text x="${x}" y="200" text-anchor="middle" class="pic-t">${label}</text>`;
}

function sixGlasses(fullSet = [1, 1, 1, 0, 0, 0], extra = '') {
  return box(360, 220, fullSet.map((f, i) => glass(40 + i * 56, f, i + 1)).join('') + extra);
}

function eightHalf(solution = false) {
  const eight = `<text x="160" y="232" text-anchor="middle" font-size="260" font-weight="800" fill="${INK}" font-family="Rubik, sans-serif">8</text>`;
  if (!solution) return box(320, 260, eight);
  return box(320, 260, `${eight}<line x1="40" y1="138" x2="280" y2="138" stroke="#E8604C" stroke-width="7" stroke-dasharray="14 10"/>`);
}

function dieTop() {
  // Isometric die: top shows 2, front shows 1... chosen consistent with opposite faces adding to 7.
  const top = 'M160 30 L260 80 L160 130 L60 80 Z';
  const left = 'M60 80 L160 130 L160 240 L60 190 Z';
  const right = 'M160 130 L260 80 L260 190 L160 240 Z';
  const pip = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="7" fill="${INK}"/>`;
  const pipV = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="11" fill="${INK}"/>`;
  return box(320, 260, `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round">
    <path d="${top}" fill="#FFF8EC"/><path d="${left}" fill="#F1E6D3"/><path d="${right}" fill="#E6D7BE"/></g>
    ${pip(125, 80)}${pip(195, 80)}
    ${pipV(110, 160)}
    ${pipV(190, 150)}${pipV(210, 170)}${pipV(230, 190)}`);
}

function coinRoll() {
  return box(320, 260, `<circle cx="160" cy="150" r="56" fill="#F2B33D" stroke="${INK}" stroke-width="5"/>
    <circle cx="160" cy="38" r="56" fill="#FFD983" stroke="${INK}" stroke-width="5" opacity=".95"/>
    <path d="M160 18 l0 -14" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="160" cy="150" r="120" fill="none" stroke="#E8604C" stroke-width="5" stroke-dasharray="12 10"/>
    <path d="M272 120 l8 16 l10 -14" fill="none" stroke="#E8604C" stroke-width="5" stroke-linecap="round"/>`);
}

function sameGrey() {
  return box(320, 220, `<defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#2B2B2B"/><stop offset="1" stop-color="#EEEEEE"/></linearGradient></defs>
    <rect x="10" y="20" width="300" height="160" fill="url(#gg)"/>
    <rect x="50" y="70" width="60" height="60" fill="#8A8A8A"/><rect x="210" y="70" width="60" height="60" fill="#8A8A8A"/>
    <text x="80" y="210" text-anchor="middle" class="pic-t">A</text><text x="240" y="210" text-anchor="middle" class="pic-t">B</text>`);
}

const REPEATED = {
  pt: ['LISBOA NA', 'NA PRIMAVERA'],
  he: ['יום הולדת', 'הולדת שמח']
};
function repeatedWord(lang, v) {
  const [a, b] = v?.text?.[lang] || REPEATED[lang] || REPEATED.pt;
  return box(320, 260, `<path d="M160 20 L300 240 L20 240 Z" fill="#FFF3C9" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <text x="160" y="150" text-anchor="middle" class="pic-w">${a}</text>
    <text x="160" y="196" text-anchor="middle" class="pic-w">${b}</text>`);
}

export const TEMPLATES = {
  'squares-3x3': grid3,
  'triangles-3': triangles3,
  'gears-row-5': gearsRow5,
  'gears-ring-3': gearsRing3,
  'mirror-clock': mirrorClock,
  'muller-lyer': mullerLyer,
  ebbinghaus,
  'nine-dots': nineDots,
  'nine-dots-solution': nineDotsSolution,
  'six-glasses': () => sixGlasses(),
  'six-glasses-solution': () => sixGlasses([1, 0, 1, 0, 1, 0],
    '<path d="M96 40 Q180 -10 264 40" fill="none" stroke="#57A773" stroke-width="5" stroke-dasharray="10 8"/><path d="M256 30 l10 12 l-15 4" fill="none" stroke="#57A773" stroke-width="5" stroke-linecap="round"/>'),
  'eight-half': () => eightHalf(false),
  'eight-half-solution': () => eightHalf(true),
  'die-top': dieTop,
  'coin-roll': coinRoll,
  'same-grey': sameGrey,
  'repeated-word': repeatedWord
};

export function renderVisual(v, lang) {
  const f = v && TEMPLATES[v.t];
  return f ? `<figure class="visual">${f(lang, v)}</figure>` : '';
}
