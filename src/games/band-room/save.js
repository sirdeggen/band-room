import { PUZZLES, PUZZLE_BY_ID } from './puzzles.js';
import { check, normalise } from './rules.js';
import { FRIEND_IDS } from './pitch.js';
import { cleanRecords, cleanTracks, chapterDone } from './records.js';
import { looksLikeV1, migrateV1 } from './migrate.js';

/**
 * Band Room's save, version 2 (docs/DESIGN.md section 8). `parseSave` never throws and never
 * trusts a field; `loadSession` and `saveSession` swallow every storage error so the game still
 * plays from memory. The key is unchanged from the first Band Room.
 */
export const SAVE_KEY = 'sparkle-band-room';
export const VERSION = 2;
export const SCREENS = ['title', 'opening', 'choice', 'puzzle', 'press', 'rest', 'designer', 'hub', 'studio'];
export const LAST_CHAPTER = 5;

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const clampInt = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);

export function freshDraft() { return { pace: 72, bars: 2, tracks: [], title: '' }; }

export function freshSession() {
  return {
    v: VERSION,
    settings: { voice: true, sound: true },
    story: {
      chapter: 1,
      pos: { screen: 'title', ch: 1, step: 0, puzzle: null, stage: 1 },
      solved: {}, board: null, choices: {},
      led: { luke: 0, mia: 0, mommy: 0, daddy: 0, audrey: 0 },
      seen: { words: [], chapters: [] },
    },
    records: [],
    free: { draft: freshDraft() },
  };
}

/** A chapter is finished when all its puzzles are solved; the story's chapter is one past the last finished one. */
export function chapterOf(solved) {
  let ch = 1;
  while (ch <= LAST_CHAPTER && chapterDone(solved, ch)) ch += 1;
  return ch;
}

/** The puzzles she can reach: all of every finished chapter's, and the first unsolved one of the open chapter and the solved ones before it. */
export function reached(solved, id) {
  const p = PUZZLE_BY_ID[id];
  if (!p) return false;
  const i = PUZZLES.indexOf(p);
  return PUZZLES.slice(0, i).every((q) => !!solved[q.id]);
}

function cleanSolved(raw) {
  const out = {}; const o = plain(raw) || {};
  for (const p of PUZZLES) {
    const e = plain(o[p.id]);
    if (!e || e.s === undefined) continue;
    if (check(p, e.s).length) continue; // a forged flag cannot open a chapter
    out[p.id] = { s: e.s, at: Number.isFinite(e.at) ? Math.max(0, Math.floor(e.at)) : 0 };
  }
  return out;
}

function cleanDraft(raw) {
  const d = plain(raw);
  if (!d) return freshDraft();
  return { pace: [66, 72, 84].includes(d.pace) ? d.pace : 72, bars: clampInt(d.bars, 1, 4, 2), tracks: cleanTracks(d.tracks), title: typeof d.title === 'string' ? d.title.slice(0, 40) : '' };
}

export function sanitise(o) {
  const base = freshSession();
  const settings = plain(o.settings) || {};
  base.settings = { voice: settings.voice !== false, sound: settings.sound !== false };
  const st = plain(o.story) || {};
  const solved = cleanSolved(st.solved);
  base.story.solved = solved;
  base.story.chapter = chapterOf(solved);
  const pos = plain(st.pos) || {};
  const screen = SCREENS.includes(pos.screen) ? pos.screen : 'hub';
  const puzzle = typeof pos.puzzle === 'string' && reached(solved, pos.puzzle) ? pos.puzzle : null;
  base.story.pos = {
    screen: (screen === 'puzzle' || screen === 'press' || screen === 'choice') && !puzzle && screen === 'puzzle' ? 'hub' : screen,
    ch: clampInt(pos.ch, 1, LAST_CHAPTER, Math.min(base.story.chapter, LAST_CHAPTER)),
    step: clampInt(pos.step, 0, 60, 0), puzzle, stage: pos.stage === 2 ? 2 : 1,
  };
  const b = plain(st.board);
  if (b && typeof b.puzzle === 'string' && reached(solved, b.puzzle) && !solved[b.puzzle]) {
    base.story.board = { puzzle: b.puzzle, state: normalise(PUZZLE_BY_ID[b.puzzle], b.state), hint: clampInt(b.hint, 0, 3, 0) };
  } else if (b && typeof b.puzzle === 'string' && solved[b.puzzle]) {
    base.story.board = { puzzle: b.puzzle, state: normalise(PUZZLE_BY_ID[b.puzzle], b.state), hint: 0 };
  }
  const ch = plain(st.choices) || {};
  for (const k of ['2', '3', '4', '5']) {
    const c = plain(ch[k]);
    if (c && FRIEND_IDS.includes(c.pick)) base.story.choices[k] = { pick: c.pick, mended: c.mended === true, by: FRIEND_IDS.includes(c.by) ? c.by : '' };
  }
  const led = plain(st.led) || {};
  for (const id of FRIEND_IDS) base.story.led[id] = clampInt(led[id], 0, 9, 0);
  const seen = plain(st.seen) || {};
  base.story.seen = {
    words: (Array.isArray(seen.words) ? seen.words : []).filter((w) => typeof w === 'string').map((w) => w.slice(0, 20)).slice(0, 40),
    chapters: [...new Set((Array.isArray(seen.chapters) ? seen.chapters : []).filter((c) => Number.isInteger(c) && c >= 1 && c <= LAST_CHAPTER))],
  };
  base.records = cleanRecords(o.records);
  base.free = { draft: cleanDraft(plain(o.free)?.draft) };
  if (!hasProgress(base)) base.story.pos.screen = 'title';
  return base;
}

/** Text from storage (or null) to a session. Never throws. `backup` is set when a newer game wrote it. */
export function parseSave(raw) {
  const out = freshSession();
  if (typeof raw !== 'string' || !raw) return out;
  let o;
  try { o = JSON.parse(raw); } catch { return out; }
  if (!plain(o)) return out;
  try {
    if (o.v === undefined && looksLikeV1(o)) return fromV1(o);
    if (typeof o.v === 'number' && o.v > VERSION) { Object.defineProperty(out, 'backup', { value: raw, enumerable: false }); return out; }
    return sanitise(o);
  } catch { return out; }
}

function fromV1(o) {
  const out = freshSession();
  const m = migrateV1(o);
  if (!m.any) return out;
  out.records = cleanRecords(m.records);
  if (m.draft) out.free.draft = cleanDraft(m.draft);
  out.story.pos.screen = 'hub';
  Object.defineProperty(out, 'v1', { value: true, enumerable: false });
  return out;
}

/** Can the title offer Continue? */
export function hasProgress(s) {
  return Object.keys(s.story.solved).length > 0 || !!s.story.board || s.story.seen.chapters.length > 0 || s.records.length > 0 || s.free.draft.tracks.length > 0;
}

/** Has she played the story at all? (Free records or a Studio draft alone do not count.) */
export function hasStoryProgress(s) {
  return Object.keys(s.story.solved).length > 0 || !!s.story.board || s.story.seen.chapters.length > 0;
}

/** Continue is offered for story progress, or for a migrated first-version save whose songs wait on the shelf. */
export function canContinue(s) {
  return hasStoryProgress(s) || (s.records.length > 0 && s.story.pos.screen === 'hub');
}

/** After New game: story and singles and LPs go, free records, the draft and settings stay. */
export function resetStory(s) {
  const f = freshSession();
  return { ...f, settings: s.settings, records: s.records.filter((r) => r.kind === 'free'), free: s.free };
}

function defaultStore() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

export function loadSession(store = defaultStore()) {
  let raw = null;
  try { raw = store ? store.getItem(SAVE_KEY) : null; } catch { raw = null; }
  const s = parseSave(raw);
  try {
    if (store && raw && s.backup) store.setItem(`${SAVE_KEY}:backup`, s.backup);
    if (store && raw && s.v1) store.setItem(`${SAVE_KEY}:v1`, raw);
  } catch { /* the game plays on without a backup */ }
  return s;
}

export function saveSession(s, store = defaultStore()) {
  try {
    if (!store) return false;
    store.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch { return false; }
}

/** Autosave: `now()` writes at once (a placed piece), `soon()` waits 200 ms, flush on hide. */
export function createSaver(getSession, store = defaultStore(), { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let timer = null; let dirty = false; let saved = 0;
  const now = () => { if (timer !== null) { clearTimer(timer); timer = null; } dirty = false; saveSession(getSession(), store); saved += 1; };
  const soon = () => { dirty = true; if (timer === null) timer = setTimer(() => { timer = null; if (dirty) now(); }, 200); };
  const flush = () => { if (dirty || timer !== null) now(); };
  return { now, soon, flush, count: () => saved };
}

