import {
  lisbonDate, newProfile, migrate, resetProgress, dailyLeft, closedToday, DAILY_NEW, remaining, pickNext,
  startCase, showHint, revealCurrent, finishCurrent, skipCurrent, setOutcome, setJoy, toggleFav, markTold,
  reportProblem, restoreExcluded, album, totals, rankIndex, RANKS, CATS, exportData, importData,
  schemaCompatible, stripNikud
} from './logic.js';
import { lupa, rankBadge, renderVisual } from './art.js';

const SUPPORTED_SCHEMA = 1;
const LS_PROFILE = 'enigma.profile.v1';
const LS_BUNDLE = 'enigma.lastGoodBundle';
const VOICE_LANG = { he: ['he', 'iw'], pt: ['pt-PT', 'pt'] };
const CAT = {
  lateral: { icon: '💡', color: '#E8604C' },
  mystery: { icon: '🔍', color: '#3D5A99' },
  logic: { icon: '🧩', color: '#2A9D8F' },
  detail: { icon: '👁️', color: '#C77D1A' },
  visual: { icon: '🎨', color: '#8E5BD6' }
};

const ICON = {
  speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.4-2.3.9a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.3-.9-2 3.4L4.6 11a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.4 2.3-.9a7.4 7.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.3.9 2-3.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v13.5" stroke="currentColor" stroke-width="2"/></svg>',
  next: '<svg class="dirflip" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="currentColor"/></svg>',
  lens: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14.5 14.5L20 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
};

let bundle = null;
let riddles = [];
let byId = new Map();
let profile = null;
let view = { name: 'loading' };
let sayReg = {};
let autoKey = null;
let pendingUpdate = null;
let resetArmed = false;
let gesture = false; // true while handling a tap, so narration may start on its own
let toastTimer = null;

const $app = document.getElementById('app');

// ---------- storage ----------

function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* full or blocked */ } }
function save() { store(LS_PROFILE, profile); }

// ---------- text ----------

const R = () => profile.settings.read;
const H = () => profile.settings.listen;
const today = () => lisbonDate();
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Hebrew is written plain; the build adds nikud. Show it unless switched off.
function heb(s) {
  if (!profile.settings.nikud) return stripNikud(s);
  return bundle.nikud?.[s] || s;
}
function loc(obj, lang = R()) {
  const s = obj?.[lang] ?? obj?.pt ?? '';
  return lang === 'he' ? heb(s) : s;
}
function t(key, vars, lang = R()) {
  let s = bundle.ui[key]?.[lang] ?? bundle.ui[key]?.pt ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  return lang === 'he' ? heb(s) : s;
}
const dirOf = (lang) => (lang === 'he' ? 'rtl' : 'ltr');

// ---------- narration ----------
// A "part" is { text: {pt, he}, audio: {pt, he} }. Only parts registered while rendering
// visible content can be spoken, so hidden hints and answers are never read out.

function spk(parts, { big = false, auto = false } = {}) {
  const k = 's' + Object.keys(sayReg).length;
  sayReg[k] = Array.isArray(parts) ? parts : [parts];
  if (auto) autoKey = k;
  return `<button class="spk${big ? ' big' : ''}" data-act="say" data-k="${k}" aria-label="${esc(t('listen'))}">${ICON.speaker}</button>`;
}
const uiPart = (key) => ({ text: bundle.ui[key], audio: bundle.uiAudio?.[key] });
const rPart = (r, field) => {
  const parts = field.split('.');
  let text = r;
  for (const p of parts) text = text?.[p];
  return { text, audio: r.audio?.[field] };
};

const player = new Audio();
player.preload = 'auto';
let queue = [];
let activeBtn = null;
let sessionId = 0;
let paused = false;
let warnedNoVoice = false;

function setBtn(icon) { if (activeBtn) activeBtn.innerHTML = icon; }

function stopAudio() {
  sessionId++;
  queue = [];
  paused = false;
  player.onended = null;
  player.onerror = null;
  try { player.pause(); } catch { /* ignore */ }
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
  if (activeBtn) { activeBtn.classList.remove('playing', 'paused'); activeBtn.innerHTML = ICON.speaker; }
  activeBtn = null;
  document.body.classList.remove('audio-on');
}

function pickVoice(lang) {
  let voices = [];
  try { voices = speechSynthesis.getVoices(); } catch { return null; }
  for (const pref of VOICE_LANG[lang]) {
    const v = voices.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(pref.toLowerCase()));
    if (v) return v;
  }
  return null;
}

function playNext(sid) {
  if (sid !== sessionId) return;
  const part = queue.shift();
  if (!part) { stopAudio(); return; }
  const lang = H();
  const src = part.audio?.[lang];
  const text = stripNikud(part.text?.[lang] || '');
  const fallback = () => {
    if (sid !== sessionId) return;
    const voice = pickVoice(lang);
    if (!voice || !text) {
      // Never read Hebrew with a Portuguese voice or the other way round.
      if (!warnedNoVoice) { warnedNoVoice = true; toast(t('voiceMissing')); }
      playNext(sid);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = profile.settings.speed;
    u.onend = () => playNext(sid);
    u.onerror = () => playNext(sid);
    speechSynthesis.speak(u);
  };
  if (src) {
    player.src = src;
    player.playbackRate = profile.settings.speed;
    player.defaultPlaybackRate = profile.settings.speed;
    try { player.preservesPitch = true; } catch { /* older browsers */ }
    player.onended = () => setTimeout(() => playNext(sid), 350); // a short pause between parts
    player.onerror = fallback;
    player.play().then(() => { player.playbackRate = profile.settings.speed; }).catch(fallback);
  } else {
    fallback();
  }
}

function say(btn, parts) {
  if (btn && btn === activeBtn) { // same button: pause or resume
    if (paused) {
      paused = false;
      if (player.src && !player.ended && player.currentTime > 0) player.play().catch(() => {});
      try { speechSynthesis.resume(); } catch { /* ignore */ }
      btn.classList.remove('paused'); setBtn(ICON.pause);
    } else {
      paused = true;
      try { player.pause(); } catch { /* ignore */ }
      try { speechSynthesis.pause(); } catch { /* ignore */ }
      btn.classList.add('paused'); setBtn(ICON.play);
    }
    return;
  }
  stopAudio();
  activeBtn = btn || null;
  if (btn) { btn.classList.add('playing'); btn.innerHTML = ICON.pause; }
  document.body.classList.add('audio-on');
  queue = [...parts];
  playNext(sessionId);
}

function sayKey(k) {
  const btn = $app.querySelector(`[data-k="${k}"]`);
  if (btn) say(btn, sayReg[k]);
}

// Narration starts by itself only right after a tap that moved somewhere new
// (a new screen, a hint, the solution), never on small re-renders.
let wantAuto = false;
function autoSay() {
  const ok = gesture && wantAuto && autoKey && profile.settings.autoRead;
  wantAuto = false;
  if (ok) sayKey(autoKey);
}

// ---------- small pieces ----------

function toast(msg) {
  document.querySelector('.toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(msg)}</div>`);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => document.querySelector('.toast')?.remove(), 3200);
}

function langPills() {
  const lab = (l) => (l === 'pt' ? 'PT' : 'עב');
  return `<div class="pills">
    <button class="pill" data-act="flipRead" aria-label="${esc(t('readIn'))}: ${esc(t(R() === 'pt' ? 'langPt' : 'langHe'))}">${ICON.book}<b>${lab(R())}</b></button>
    <button class="pill" data-act="flipListen" aria-label="${esc(t('listenIn'))}: ${esc(t(H() === 'pt' ? 'langPt' : 'langHe'))}">${ICON.speaker}<b>${lab(H())}</b></button>
  </div>`.replace(/\n\s*/g, '');
}

function topbar({ left = 'home', center = '' } = {}) {
  const l = left === 'home'
    ? `<button class="ic" data-act="home" aria-label="${esc(t('agency'))}">${ICON.home}</button>`
    : left === 'close'
      ? `<button class="ic" data-act="back" aria-label="${esc(t('close'))}">${ICON.close}</button>`
      : '<span class="ic ghost"></span>';
  return `<header class="top">${l}<div class="mid">${center}</div>${langPills()}
    <button class="ic" data-act="settings" aria-label="${esc(t('settings'))}">${ICON.gear}</button></header>`;
}

function todayDots() {
  const n = closedToday(profile, today());
  let s = '';
  for (let i = 0; i < DAILY_NEW; i++) s += `<i class="${i < n ? 'on' : ''}"></i>`;
  return `<div class="dots" aria-label="${esc(t('today'))}: ${n}/${DAILY_NEW}">${s}</div>`;
}

function lenses(level) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += `<span class="${i <= level ? 'on' : ''}">${ICON.lens}</span>`;
  return `<span class="lenses" aria-label="${esc(t('level', { n: level }))}">${s}</span>`;
}

function sticker(r, { size = '' } = {}) {
  const s = profile.seen[r.id] || {};
  const gold = r.level >= 4 ? ' gold' : '';
  return `<span class="stk${gold} ${size}" style="--cc:${CAT[r.cat].color}">
    <span class="em">${r.sticker}</span><span class="no">${r.n}</span>
    ${s.told ? `<span class="told">${ICON.star}${s.told > 1 ? `<small>${s.told}</small>` : ''}</span>` : ''}
    ${s.fav ? '<span class="heart">♥</span>' : ''}
    ${profile.excluded[r.id] ? '<span class="flagged">!</span>' : ''}
  </span>`.replace(/\n\s*/g, '');
}

function rankCard() {
  const n = totals(profile).closed;
  const i = rankIndex(n);
  const next = RANKS[i + 1];
  const pct = next ? Math.round(((n - RANKS[i]) / (next - RANKS[i])) * 100) : 100;
  return `<div class="rank">${rankBadge(i, 52)}<div class="rank-t"><b>${esc(t('rank.' + i))}</b>
    <div class="meter"><i style="width:${pct}%"></i></div>
    <small>${next ? esc(t('nextRank', { n: next - n, rank: t('rank.' + (i + 1)) })) : esc(t('topRank'))}</small></div></div>`;
}

// ---------- screens ----------

function homeView() {
  const date = today();
  const left = dailyLeft(profile, date);
  const rest = remaining(profile, riddles).length;
  const cur = profile.current && byId.get(profile.current.id) && !profile.current.revealed;
  let hero;
  if (cur) {
    hero = `${bubble('welcomeBack', 'curious')}<button class="go wide" data-act="play">${esc(t('continueCase'))} ${ICON.next}</button>`;
  } else if (!rest) {
    hero = `${bubble('allDone', 'happy')}<button class="alt wide" data-act="album">${ICON.book} ${esc(t('album'))}</button>`;
  } else if (left <= 0) {
    hero = `${bubble('doneToday', 'happy')}<p class="tip">${esc(t('doneTodayTip'))}</p>
      <button class="alt wide" data-act="album">${ICON.book} ${esc(t('album'))}</button>`;
  } else {
    hero = `${bubble('welcome', 'curious')}<button class="go wide" data-act="play">${ICON.lens} ${esc(t('newCase'))}</button>`;
  }
  const tt = totals(profile);
  return `<section class="screen home">
    ${topbar({ left: 'none', center: `<span class="brand">${esc(t('appName'))}</span>` })}
    <div class="home-body">
      <div class="hero">${hero}</div>
      <div class="today-row"><span>${esc(t('today'))}</span>${todayDots()}</div>
      ${rankCard()}
      <button class="album-btn" data-act="album">
        <span class="ab-t">${ICON.book} <b>${esc(t('album'))}</b></span>
        <span class="ab-s">${esc(t('albumCount', { a: tt.closed, b: riddles.length }))}${tt.told ? ` · ⭐ ${tt.told}` : ''}</span>
        <span class="ab-p">${album(profile, riddles).slice(-5).reverse().map((r) => sticker(r, { size: 'sm' })).join('')}</span>
      </button>
    </div></section>`;
}

function bubble(key, mood) {
  return `<div class="bubble-row">${lupa(mood, { size: 112, cls: 'bob' })}
    <div class="bubble">${spk(uiPart(key), { auto: true })}<p>${esc(t(key))}</p></div></div>`;
}

function caseState() {
  return view.replay ? view.rs : profile.current;
}

function caseView(r) {
  const cs = caseState();
  const s = profile.seen[r.id] || {};
  const c = CAT[r.cat];
  const qParts = [rPart(r, 'title'), rPart(r, 'q')];
  let html = `<section class="screen case" style="--cc:${c.color}">
    ${topbar({ center: view.replay ? `<span class="tag">${esc(t('replayNote'))}</span>` : todayDots() })}
    <div class="case-body">
      <div class="meta"><span class="tag">${c.icon} ${esc(t('cat.' + r.cat))}</span>${lenses(r.level)}<span class="num">${esc(t('caseN', { n: r.n }))}</span></div>
      <div class="title-row">${lupa(cs.revealed ? 'happy' : cs.hints ? 'think' : 'curious', { size: 76 })}<h1>${esc(loc(r.title))}</h1></div>
      <div class="qcard"><div class="say-row">${spk(qParts, { big: true, auto: !cs.revealed && !cs.hints })}<p class="q">${esc(loc(r.q))}</p></div>
      ${renderVisual(r.visual, R())}</div>`;

  for (let i = 0; i < cs.hints; i++) {
    html += `<div class="hint pop"><b>💡 ${esc(t('hint', { n: i + 1 }))}</b>
      <div class="say-row">${spk(rPart(r, `hints.${i}`), { auto: !cs.revealed && i === cs.hints - 1 && view.fresh === 'hint' })}<p>${esc(loc(r.hints[i]))}</p></div></div>`;
  }

  if (!cs.revealed) {
    html += `<p class="calm">${esc(t('thinkTime'))}</p></div>
      <nav class="bar">
        ${view.replay ? '<span></span>' : `<button class="ghost-btn" data-act="skip">${esc(t('skip'))} ⏭</button>`}
        ${cs.hints < 2 ? `<button class="alt" data-act="hint">💡 ${esc(t(cs.hints ? 'moreHint' : 'wantHint'))}</button>` : ''}
        <button class="go" data-act="reveal">🔑 ${esc(t('reveal'))}</button>
      </nav></section>`;
    return html;
  }

  // Solution side
  const ansParts = [rPart(r, 'answer'), rPart(r, 'why')];
  if (view.celebrate) {
    html += `<div class="closed pop">${sticker(r, { size: 'xl' })}<div><b>${esc(t('caseClosed'))}</b></div></div>`;
  }
  html += `<div class="answer pop"><b>🔑 ${esc(t('answer'))}</b>
      <div class="say-row">${spk(ansParts, { big: true, auto: view.fresh === 'reveal' })}<p class="a">${esc(loc(r.answer))}</p></div>
      ${renderVisual(r.answerVisual, R())}
      <b class="why-h">${esc(t('why'))}</b>
      <div class="say-row">${spk(rPart(r, 'why'))}<p>${esc(loc(r.why))}</p></div>
      ${(r.alts || []).length ? `<b class="why-h">${esc(t('alts'))}</b>${r.alts.map((a, i) => `<div class="say-row">${spk(rPart(r, `alts.${i}`))}<p>${esc(loc(a))}</p></div>`).join('')}` : ''}
    </div>`;

  const out = s.outcome;
  const joy = s.joy;
  html += `<div class="fb">
      <h3>${esc(t('howWent'))}</h3>
      <div class="chips">${['solved', 'hint', 'not'].map((o) => `<button class="chip${out === o ? ' sel' : ''}" data-act="outcome" data-v="${o}">${esc(t('out.' + o))}</button>`).join('')}</div>
      <h3>${esc(t('liked'))}</h3>
      <div class="chips faces">${[['amazing', '🤩'], ['good', '🙂'], ['boring', '😴'], ['confused', '🤔']].map(([j, e]) => `<button class="chip face${joy === j ? ' sel' : ''}" data-act="joy" data-v="${j}"><span>${e}</span>${esc(t('joy.' + j))}</button>`).join('')}</div>
      ${profile.excluded[r.id]
        ? `<p class="flag-note">${esc(t('flagged'))} <button class="link" data-act="unflag">${esc(t('undo'))}</button></p>`
        : `<button class="link flag" data-act="flag">⚠️ ${esc(t('flag'))}</button>`}
    </div></div>
    <nav class="bar">
      <button class="ic-lg${s.fav ? ' on' : ''}" data-act="fav" aria-pressed="${s.fav ? 'true' : 'false'}" aria-label="${esc(t('fav'))}">${ICON.star}</button>
      <button class="alt" data-act="challenge">🗣️ ${esc(t('challenge'))}</button>
      ${view.replay
        ? `<button class="go" data-act="album">${ICON.book} ${esc(t('album'))}</button>`
        : `<button class="go" data-act="next">${esc(t('nextCase'))} ${ICON.next}</button>`}
    </nav></section>`;
  return html;
}

function challengeView(r) {
  const shown = !!view.shown;
  return `<section class="screen challenge" style="--cc:${CAT[r.cat].color}">
    ${topbar({ left: 'close', center: `<span class="brand">${esc(t('challengeTitle'))}</span>` })}
    <div class="case-body">
      <div class="bubble-row">${lupa('wow', { size: 90 })}<div class="bubble">${spk(uiPart('challengeIntro'))}<p>${esc(t('challengeIntro'))}</p></div></div>
      <div class="qcard big"><div class="say-row">${spk([rPart(r, 'title'), rPart(r, 'q')], { big: true })}<div><h2>${esc(loc(r.title))}</h2><p class="q">${esc(loc(r.q))}</p></div></div>
        ${renderVisual(r.visual, R())}</div>
      ${shown ? `<div class="answer pop"><b>🔑 ${esc(t('answer'))}</b>
          <div class="say-row">${spk([rPart(r, 'answer'), rPart(r, 'why')])}<p class="a">${esc(loc(r.answer))}</p></div>
          ${renderVisual(r.answerVisual, R())}<p>${esc(loc(r.why))}</p></div>
        <h3 class="center">${esc(t('didAdult'))}</h3>
        <div class="two"><button class="go" data-act="told" data-v="1">${esc(t('yes'))}</button><button class="alt" data-act="told" data-v="0">${esc(t('no'))}</button></div>`
        : `<button class="go wide" data-act="showAdult">🔑 ${esc(t('showAnswerAdult'))}</button>`}
    </div></section>`;
}

function albumView() {
  const favOnly = view.tab === 'fav';
  const tt = totals(profile);
  let body = '';
  for (const cat of CATS) {
    const list = riddles.filter((r) => r.cat === cat && (!favOnly || profile.seen[r.id]?.fav));
    if (!list.length) continue;
    const got = list.filter((r) => profile.seen[r.id]?.closed).length;
    if (favOnly && !got) continue;
    body += `<div class="page" style="--cc:${CAT[cat].color}"><h2>${CAT[cat].icon} ${esc(t('cat.' + cat))} <small>${got}/${list.length}</small></h2><div class="slots">`;
    for (const r of list) {
      if (profile.seen[r.id]?.closed) body += `<button class="slot" data-act="open" data-id="${r.id}" aria-label="${esc(loc(r.title))}">${sticker(r)}</button>`;
      else if (!favOnly) body += `<span class="slot empty"><span>?</span><small>${r.n}</small></span>`;
    }
    body += '</div></div>';
  }
  const empty = favOnly ? (tt.favs ? '' : t('favEmpty')) : (tt.closed ? '' : t('albumEmpty'));
  return `<section class="screen albumv">
    ${topbar({ center: `<span class="brand">${esc(t('album'))}</span>` })}
    <div class="album-body">
      ${rankCard()}
      <div class="tabs"><button class="tab${favOnly ? '' : ' on'}" data-act="tab" data-v="all">${esc(t('allTab'))} · ${tt.closed}</button>
        <button class="tab${favOnly ? ' on' : ''}" data-act="tab" data-v="fav">♥ ${esc(t('favTab'))} · ${tt.favs}</button>
        <span class="told-count">⭐ ${tt.told}</span></div>
      ${empty ? `<p class="muted">${esc(empty)}</p>` : ''}
      ${body}
    </div></section>`;
}

function settingsView() {
  const s = profile.settings;
  const seg = (kind, opts) => `<div class="seg">${opts.map(([v, label]) => `<button class="${String(s[kind]) === String(v) ? 'on' : ''}" data-act="set" data-k="${kind}" data-v="${v}">${esc(label)}</button>`).join('')}</div>`;
  const nEx = Object.keys(profile.excluded).length;
  return `<section class="screen settings">
    ${topbar({ left: 'close', center: `<span class="brand">${esc(t('settings'))}</span>` })}
    <div class="set-body">
      <div class="row"><h3>${ICON.book} ${esc(t('readIn'))}</h3>${seg('read', [['pt', 'Português'], ['he', 'עברית']])}</div>
      <div class="row"><h3>${ICON.speaker} ${esc(t('listenIn'))}</h3>${seg('listen', [['pt', 'Português'], ['he', 'עברית']])}</div>
      <div class="row"><h3>${esc(t('nikud'))}</h3>${seg('nikud', [['true', t('on')], ['false', t('off')]])}</div>
      <div class="row"><h3>${esc(t('speed'))}</h3>${seg('speed', [['0.6', t('speed.0.6')], ['0.75', t('speed.0.75')], ['1', t('speed.1')]])}</div>
      <div class="row"><h3>${esc(t('autoRead'))}</h3>${seg('autoRead', [['true', t('on')], ['false', t('off')]])}</div>
      <div class="row"><h3>${esc(t('testVoice'))}</h3><div class="two">
        <button class="alt" data-act="test" data-l="pt">${ICON.speaker} Português</button>
        <button class="alt" data-act="test" data-l="he">${ICON.speaker} עברית</button></div>
        ${view.voiceMsg ? `<p class="small">${esc(view.voiceMsg)}</p>` : ''}</div>
      <div class="row"><h3>${esc(t('excluded'))}: ${nEx}</h3>${nEx ? `<button class="alt" data-act="restore">${esc(t('restoreExcluded'))}</button>` : ''}</div>
      <div class="row"><h3>${esc(t('backup'))}</h3><div class="two">
        <button class="alt" data-act="export">${esc(t('saveBackup'))}</button>
        <label class="alt filebtn">${esc(t('loadBackup'))}<input type="file" accept="application/json,.json" data-act="import" hidden></label></div></div>
      <div class="row"><button class="danger" data-act="reset">${esc(resetArmed ? t('resetConfirm') : t('reset'))}</button></div>
      <p class="ver">${esc(t('version'))}: ${esc(bundle.release)} · ${riddles.length} ${esc(t('cases'))}<br>Nikud: Dicta (dictabert-large-char-menaked), CC BY 4.0 · Fonts: Rubik, Noto Sans Hebrew (OFL)</p>
    </div></section>`;
}

function rankUpView() {
  const i = view.rank;
  return `<div class="overlay"><div class="modal pop">${rankBadge(i, 120)}
    <div class="say-row">${spk(uiPart('rankUp'), { big: true, auto: true })}<h2>${esc(t('rankUp'))}</h2></div>
    <p class="lead">${esc(t('rankNow', { rank: t('rank.' + i) }))}</p>
    <button class="go wide" data-act="dismiss">${ICON.next}</button></div></div>`;
}

function errorView() {
  return `<section class="screen home"><div class="home-body"><div class="hero">${lupa('think', { size: 120 })}
    <p class="lead">${esc(bundle?.ui?.loadError ? t('loadError') : 'Sem ligação / אין חיבור')}</p>
    <button class="go wide" data-act="reload">${esc(bundle?.ui?.retry ? t('retry') : '↻')}</button></div></div></section>`;
}

// ---------- render ----------

function render() {
  sayReg = {};
  autoKey = null;
  document.documentElement.lang = R() === 'he' ? 'he' : 'pt-PT';
  document.documentElement.dir = dirOf(R());
  const r = view.id ? byId.get(view.id) : null;
  let html;
  switch (view.name) {
    case 'case': html = caseView(r); break;
    case 'challenge': html = challengeView(r); break;
    case 'album': html = albumView(); break;
    case 'settings': html = settingsView(); break;
    case 'error': html = errorView(); break;
    default: html = homeView();
  }
  if (view.rank != null) html += rankUpView();
  $app.innerHTML = html;
  if (view.scrollTop !== false) window.scrollTo(0, 0);
  view.scrollTop = undefined;
  autoSay();
}

const inCase = () => view.name === 'case' || view.name === 'challenge';

function go(next) {
  stopAudio();
  wantAuto = true;
  view = next;
  if (!inCase() && pendingUpdate) { applyUpdate(); return; }
  render();
}

// Open the case in progress, or pick a new one. Falls back to the home screen.
function play() {
  const date = today();
  const id = pickNext(profile, riddles, date);
  if (!id) { go({ name: 'home' }); return; }
  startCase(profile, byId.get(id));
  save();
  prefetchCase(byId.get(id));
  go({ name: 'case', id });
}

function prefetchCase(r) {
  if (!r || !navigator.onLine) return;
  const urls = Object.values(r.audio || {}).map((a) => a[H()]).filter(Boolean);
  let i = 0;
  const next = () => { if (i < urls.length) fetch(urls[i++]).catch(() => {}).finally(next); };
  next(); next();
}

function prefetchUi() {
  if (!navigator.onLine) return;
  const urls = Object.values(bundle.uiAudio || {}).map((a) => a[H()]).filter(Boolean);
  let i = 0;
  const next = () => { if (i < urls.length) fetch(urls[i++]).catch(() => {}).finally(next); };
  next(); next();
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------- events ----------

$app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.tagName === 'INPUT') return;
  const act = b.dataset.act;
  const r = view.id ? byId.get(view.id) : null;
  const date = today();
  gesture = true;
  try {
    switch (act) {
      case 'say': say(b, sayReg[b.dataset.k]); break;
      case 'home': finishCurrent(profile); save(); go({ name: 'home' }); break;
      case 'play': play(); break;
      case 'album': finishCurrent(profile); save(); go({ name: 'album', tab: 'all' }); break;
      case 'tab': view.tab = b.dataset.v; view.scrollTop = false; render(); break;
      case 'open': go({ name: 'case', id: b.dataset.id, replay: true, rs: { hints: 0, revealed: false } }); prefetchCase(byId.get(b.dataset.id)); break;
      case 'hint': {
        const cs = caseState();
        showHint(cs);
        if (!view.replay) save();
        stopAudio();
        view.fresh = 'hint'; view.scrollTop = false; wantAuto = true; render(); view.fresh = null;
        $app.querySelector('.hint:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      }
      case 'reveal': {
        stopAudio();
        let res = { sticker: false, rankUp: null };
        if (view.replay) view.rs.revealed = true;
        else { res = revealCurrent(profile, date); save(); }
        view.celebrate = res.sticker;
        view.fresh = 'reveal';
        if (res.rankUp != null) view.rank = res.rankUp;
        view.scrollTop = false;
        wantAuto = true;
        render();
        view.fresh = null;
        if (view.rank == null) $app.querySelector(view.celebrate ? '.closed' : '.answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'dismiss': stopAudio(); view.rank = null; view.scrollTop = false; render(); break;
      case 'next': finishCurrent(profile); save(); play(); break;
      case 'skip': skipCurrent(profile, date); save(); play(); break;
      case 'outcome': setOutcome(profile, r.id, b.dataset.v); save(); view.scrollTop = false; render(); break;
      case 'joy': setJoy(profile, r, b.dataset.v); save(); view.scrollTop = false; render(); break;
      case 'flag': reportProblem(profile, r.id, date); save(); view.scrollTop = false; render(); toast(t('flagged')); break;
      case 'unflag': delete profile.excluded[r.id]; save(); view.scrollTop = false; render(); break;
      case 'fav': toggleFav(profile, r.id); save(); view.scrollTop = false; render(); break;
      case 'challenge': go({ name: 'challenge', id: r.id, back: view }); break;
      case 'showAdult': view.shown = true; view.scrollTop = false; render(); $app.querySelector('.answer')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
      case 'told': {
        markTold(profile, r.id); save();
        const back = view.back;
        go({ ...back, celebrate: false, fresh: null });
        toast(t('toldThanks'));
        break;
      }
      case 'back': go(view.back ? { ...view.back, celebrate: false, fresh: null } : { name: 'home' }); break;
      case 'settings': if (view.name !== 'settings') go({ name: 'settings', back: { ...view, celebrate: false, fresh: null } }); break;
      case 'flipRead': stopAudio(); profile.settings.read = R() === 'pt' ? 'he' : 'pt'; save(); view.scrollTop = false; render(); break;
      case 'flipListen':
        stopAudio(); profile.settings.listen = H() === 'pt' ? 'he' : 'pt'; save();
        view.scrollTop = false; render(); prefetchUi(); if (r) prefetchCase(r);
        toast(`🔊 ${t(H() === 'pt' ? 'langPt' : 'langHe')}`);
        break;
      case 'set': {
        const k = b.dataset.k;
        let v = b.dataset.v;
        if (k === 'speed') v = Number(v);
        if (k === 'nikud' || k === 'autoRead') v = v === 'true';
        stopAudio();
        profile.settings[k] = v; save();
        if (k === 'listen') prefetchUi();
        view.voiceMsg = null; view.scrollTop = false; render();
        break;
      }
      case 'test': {
        const l = b.dataset.l;
        const keep = profile.settings.listen;
        profile.settings.listen = l;
        const part = uiPart('voiceSample');
        view.voiceMsg = part.audio?.[l] ? t('voiceOk') : (pickVoice(l) ? t('voiceDevice') : t('voiceMissing'));
        view.scrollTop = false;
        render();
        say(null, [part]);
        profile.settings.listen = keep; // the sample's language was read when it started
        break;
      }
      case 'restore': restoreExcluded(profile); save(); view.scrollTop = false; render(); toast(t('restored')); break;
      case 'export': download(`agencia-enigma-${today()}.json`, exportData(profile)); break;
      case 'reset':
        if (!resetArmed) { resetArmed = true; view.scrollTop = false; render(); break; }
        resetArmed = false; profile = resetProgress(profile); save();
        toast(t('resetDone')); go({ name: 'home' });
        break;
      case 'reload': location.reload(); break;
    }
  } finally {
    gesture = false;
  }
});

$app.addEventListener('change', async (e) => {
  const input = e.target.closest('input[data-act="import"]');
  if (!input || !input.files?.[0]) return;
  const text = await input.files[0].text();
  const p = importData(text);
  if (!p) { toast(t('backupBad')); return; }
  profile = p; save();
  toast(t('backupLoaded'));
  go({ name: 'settings', back: { name: 'home' } });
});

// ---------- updates (service worker) ----------

function applyUpdate() {
  const w = pendingUpdate;
  pendingUpdate = null;
  if (!w) return;
  toast(t('updateReady'));
  w.postMessage('skipWaiting');
}

function watchWorker(reg) {
  const offer = (w) => {
    if (!w || !navigator.serviceWorker.controller) return;
    pendingUpdate = w;
    if (!inCase()) applyUpdate(); // a case in progress finishes on its current version
  };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w && w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
  });
}

if ('serviceWorker' in navigator) {
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      watchWorker(reg);
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

// ---------- boot ----------

async function boot() {
  profile = migrate(load(LS_PROFILE) || newProfile());
  try {
    const res = await fetch('content/bundle.json', { cache: 'no-cache' });
    const b = await res.json();
    if (!schemaCompatible(b, SUPPORTED_SCHEMA)) throw new Error('schema');
    bundle = b;
    store(LS_BUNDLE, b);
  } catch {
    const last = load(LS_BUNDLE);
    if (schemaCompatible(last, SUPPORTED_SCHEMA)) bundle = last;
  }
  if (!bundle) { view = { name: 'error' }; $app.innerHTML = errorView(); return; }
  riddles = bundle.riddles;
  byId = new Map(riddles.map((r) => [r.id, r]));
  if (profile.current && !byId.has(profile.current.id)) profile.current = null;
  save();
  try { navigator.storage?.persist?.(); } catch { /* not supported */ }

  // Open straight into the game when there is a case to play.
  const id = pickNext(profile, riddles, today());
  if (id) {
    startCase(profile, byId.get(id));
    save();
    prefetchCase(byId.get(id));
    view = { name: 'case', id };
  } else {
    view = { name: 'home' };
  }
  render();
  setTimeout(prefetchUi, 1500);
  try { speechSynthesis.getVoices(); } catch { /* warm up voice list */ }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') stopAudio();
  });
}

boot();
