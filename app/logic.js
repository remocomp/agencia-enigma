// Pure game logic: no DOM. Shared by the app and by the tests (node --test).
//
// Rules in short:
// - Up to DAILY_NEW new cases are closed per day (Lisbon time). Replays are unlimited.
// - A case is "closed" when its solution is revealed; that earns its album sticker.
// - The next case is picked from the unseen ones, mixing categories, leaning toward the
//   categories he enjoys and toward his current level, with an occasional harder one.
// - A case reported as "the answer makes no sense" leaves normal selection until restored.

export const PROFILE_VERSION = 1;
export const DAILY_NEW = 5;
export const CATS = ['lateral', 'mystery', 'logic', 'detail', 'visual'];
export const START_LEVEL = 3;

// Cases closed needed for each detective rank.
export const RANKS = [0, 5, 15, 30, 50, 80, 120];

export function lisbonDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(d);
}

export function newProfile() {
  return {
    v: PROFILE_VERSION,
    settings: { read: 'pt', listen: 'pt', nikud: true, speed: 0.75, autoRead: true },
    level: START_LEVEL,
    catWeight: Object.fromEntries(CATS.map((c) => [c, 1])),
    seen: {}, // id -> { closed: date, hints, outcome, joy, fav, told, skips, skipDate }
    excluded: {}, // id -> date reported
    daily: { date: null, closed: [] },
    current: null, // { id, hints, revealed }
    recent: [], // categories of the last cases opened, newest last
    opened: 0 // new cases opened, for the occasional harder one
  };
}

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function migrate(p) {
  if (!isObj(p)) return newProfile();
  const base = newProfile();
  const out = {
    ...base,
    ...p,
    v: PROFILE_VERSION,
    settings: { ...base.settings, ...(isObj(p.settings) ? p.settings : {}) },
    catWeight: { ...base.catWeight, ...(isObj(p.catWeight) ? p.catWeight : {}) },
    seen: isObj(p.seen) ? p.seen : {},
    excluded: isObj(p.excluded) ? p.excluded : {},
    daily: isObj(p.daily) && Array.isArray(p.daily.closed) ? p.daily : base.daily,
    current: isObj(p.current) && typeof p.current.id === 'string' ? p.current : null,
    recent: Array.isArray(p.recent) ? p.recent.slice(-6) : [],
    opened: Number.isFinite(p.opened) ? p.opened : 0
  };
  out.level = Number.isFinite(out.level) ? clamp(out.level, 1, 5) : START_LEVEL;
  if (![0.6, 0.75, 1].includes(out.settings.speed)) out.settings.speed = 0.75;
  if (!['pt', 'he'].includes(out.settings.read)) out.settings.read = 'pt';
  if (!['pt', 'he'].includes(out.settings.listen)) out.settings.listen = 'pt';
  return out;
}

export function resetProgress(p) {
  const fresh = newProfile();
  fresh.settings = { ...p.settings };
  return fresh;
}

const st = (p, id) => p.seen[id] || (p.seen[id] = {});
export const isClosed = (p, id) => !!p.seen[id]?.closed;

export function closedToday(p, date) {
  return p.daily.date === date ? p.daily.closed.length : 0;
}

export function dailyLeft(p, date) {
  return Math.max(0, DAILY_NEW - closedToday(p, date));
}

// Unseen cases still available for normal play.
export function remaining(p, riddles) {
  return riddles.filter((r) => !isClosed(p, r.id) && !p.excluded[r.id]);
}

function levelFit(level, target) {
  const d = level - target;
  return Math.exp(-(d * d) / 1.4);
}

// The case to open next, or null when today's new cases are used up or none are left.
// rand is injectable for tests.
export function pickNext(p, riddles, date, rand = Math.random) {
  if (p.current && riddles.some((r) => r.id === p.current.id) && !p.current.revealed) return p.current.id;
  if (dailyLeft(p, date) <= 0) return null;
  let pool = remaining(p, riddles);
  if (!pool.length) return null;
  // A case skipped today stays away today, unless nothing else is left.
  const fresh = pool.filter((r) => p.seen[r.id]?.skipDate !== date);
  if (fresh.length) pool = fresh;

  // Every sixth new case aims one level higher.
  const stretch = p.opened > 0 && p.opened % 6 === 5 ? 1 : 0;
  const target = clamp(p.level + stretch, 1, 5);
  const last = p.recent.slice(-2);

  const scored = pool.map((r) => {
    const s = p.seen[r.id] || {};
    let w = (p.catWeight[r.cat] ?? 1) * levelFit(r.level, target);
    if (last.length === 2 && last[0] === r.cat && last[1] === r.cat) w *= 0.15; // not three in a row
    else if (last[1] === r.cat) w *= 0.6;
    if (s.skips && s.skipDate !== date) w *= 0.35 ** Math.min(s.skips, 3);
    return { r, w: Math.max(w, 1e-6) };
  });
  const total = scored.reduce((a, x) => a + x.w, 0);
  let x = rand() * total;
  for (const s of scored) {
    x -= s.w;
    if (x <= 0) return s.r.id;
  }
  return scored[scored.length - 1].r.id;
}

export function startCase(p, riddle) {
  if (p.current?.id === riddle.id) return p.current;
  p.current = { id: riddle.id, hints: 0, revealed: false };
  p.opened += 1;
  p.recent = [...p.recent, riddle.cat].slice(-6);
  return p.current;
}

export function showHint(state) {
  state.hints = Math.min(2, (state.hints || 0) + 1);
  return state.hints;
}

export function rankIndex(count) {
  let i = 0;
  RANKS.forEach((need, k) => { if (count >= need) i = k; });
  return i;
}

export function closedCount(p) {
  return Object.values(p.seen).filter((s) => s.closed).length;
}

// Reveal the solution of the current case. Closing a case the first time earns its sticker
// and uses one of today's new cases. Returns what changed, for the celebration.
export function revealCurrent(p, date) {
  const cur = p.current;
  if (!cur) return { sticker: false, rankUp: null };
  cur.revealed = true;
  const s = st(p, cur.id);
  if (s.closed) return { sticker: false, rankUp: null };
  const before = rankIndex(closedCount(p));
  s.closed = date;
  s.hints = cur.hints;
  if (p.daily.date !== date) p.daily = { date, closed: [] };
  if (!p.daily.closed.includes(cur.id)) p.daily.closed.push(cur.id);
  const after = rankIndex(closedCount(p));
  return { sticker: true, rankUp: after > before ? after : null };
}

// Leaving a revealed case clears it, so the next one can be picked.
export function finishCurrent(p) {
  if (p.current?.revealed) p.current = null;
}

export function skipCurrent(p, date) {
  const cur = p.current;
  if (!cur || cur.revealed) return;
  const s = st(p, cur.id);
  s.skips = (s.skips || 0) + 1;
  s.skipDate = date;
  p.current = null;
}

// How a self-report moves the level. A case he did not solve is not a bad sign by itself:
// it only lowers the level a little, and not at all if he loved it.
const OUTCOME_DELTA = { solved: 0.3, hint: 0.05, not: -0.15 };
const JOY_WEIGHT = { amazing: 0.3, good: 0.1, boring: -0.25, confused: -0.1 };
const JOY_LEVEL = { confused: -0.25 };

function levelDelta(s) {
  let d = OUTCOME_DELTA[s.outcome] || 0;
  if (s.outcome === 'not' && s.joy === 'amazing') d = 0;
  return d + (JOY_LEVEL[s.joy] || 0);
}

export function setOutcome(p, id, outcome) {
  const s = st(p, id);
  const before = levelDelta(s);
  s.outcome = s.outcome === outcome ? undefined : outcome;
  p.level = clamp(p.level - before + levelDelta(s), 1, 5);
}

export function setJoy(p, riddle, joy) {
  const s = st(p, riddle.id);
  const beforeLevel = levelDelta(s);
  const old = s.joy;
  s.joy = old === joy ? undefined : joy;
  const w = (p.catWeight[riddle.cat] ?? 1) - (JOY_WEIGHT[old] || 0) + (JOY_WEIGHT[s.joy] || 0);
  p.catWeight[riddle.cat] = clamp(w, 0.4, 2.5);
  p.level = clamp(p.level - beforeLevel + levelDelta(s), 1, 5);
}

export function toggleFav(p, id) {
  const s = st(p, id);
  s.fav = !s.fav;
  return s.fav;
}

export function markTold(p, id) {
  const s = st(p, id);
  s.told = (s.told || 0) + 1;
}

export function reportProblem(p, id, date) {
  p.excluded[id] = date;
}

export function restoreExcluded(p) {
  const n = Object.keys(p.excluded).length;
  p.excluded = {};
  return n;
}

export function album(p, riddles) {
  return riddles.filter((r) => isClosed(p, r.id));
}

export function totals(p) {
  const vals = Object.values(p.seen);
  return {
    closed: vals.filter((s) => s.closed).length,
    told: vals.reduce((a, s) => a + (s.told || 0), 0),
    favs: vals.filter((s) => s.fav).length
  };
}

// Backup: a small JSON file the parent or child can save and load again.
export function exportData(p) {
  return JSON.stringify({ app: 'agencia-enigma', v: PROFILE_VERSION, saved: new Date().toISOString(), profile: p });
}

export function importData(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!isObj(data) || data.app !== 'agencia-enigma' || !isObj(data.profile)) return null;
  return migrate(data.profile);
}

export function schemaCompatible(b, supported) {
  return isObj(b) && b.schema === supported && Array.isArray(b.riddles) && b.riddles.length > 0;
}

// Hebrew without vowel points, for the "no nikud" setting.
export function stripNikud(s) {
  return String(s ?? '').replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '');
}
