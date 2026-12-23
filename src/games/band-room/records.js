import { FRIEND_IDS } from './pitch.js';
import { PUZZLE_BY_ID, PUZZLES } from './puzzles.js';
import { tracksOf } from './arrange.js';

/**
 * Records are what she presses: a single for each puzzle, an LP for each chapter, free records
 * from the Studio. A record keeps her music (tracks) and the four choices that dress its sleeve.
 */

export const CAPS = { single: 16, lp: 5, free: 24 };
export const COLOURWAYS = ['Blue Note', 'Sunset', 'Mustard Street', 'Midnight'];
export const LAYOUTS = ['Staircase', 'Columns', 'Sunburst', 'Bands', 'Rings', 'Skyline'];
export const LP_WORDS = { 1: ['Morning', 'Muddle', 'Beat'], 2: ['Rain', 'Room', 'Groove'], 3: ['Answer', 'Steps', 'Gold'], 4: ['Tram', 'Snow', 'Clack'], 5: ['Maple', 'Concert', 'Together'] };
export const FREE_WORDS = ['Sun', 'Moon', 'Bird', 'Leaf', 'House', 'Boat', 'Star', 'Flower'];
export const COVER_FRIENDS = ['audrey', 'daddy', 'mommy', 'mia', 'luke'];

const str = (v, n = 40) => (typeof v === 'string' ? v.slice(0, n) : '');
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);

/** The music of a board as plain tracks: loops are written out so a record plays once. */
export function bake(plan) {
  const tracks = plan.tracks.map((t) => {
    const ev = [];
    for (let k = 0; k < (plan.loops || 1); k += 1) for (const e of t.ev) ev.push({ ...e, c: e.c + k * plan.cells });
    return { who: t.who, inst: t.inst, ev };
  });
  return { cells: plan.cells * (plan.loops || 1), tracks };
}

export function cleanTracks(raw, cap = 6) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const t of raw.slice(0, cap)) {
    if (!t || typeof t !== 'object') continue;
    const who = [...FRIEND_IDS, 'rain'].includes(t.who) ? t.who : null;
    const inst = ['marimba', 'bass', 'cello', 'flute', 'drum', 'rain'].includes(t.inst) ? t.inst : null;
    if (!who || !inst || !Array.isArray(t.ev)) continue;
    const ev = [];
    for (const e of t.ev.slice(0, 128)) {
      if (!e || !Number.isInteger(e.c) || e.c < 0 || e.c > 255) continue;
      const o = { c: e.c, len: int(e.len, 1, 32, 2) };
      if (Number.isInteger(e.p) && e.p >= 0 && e.p <= 5) o.p = e.p;
      if (['strong', 'soft', 'drip'].includes(e.hit)) o.hit = e.hit;
      if (typeof e.g === 'number' && e.g >= 0 && e.g <= 1) o.g = Math.round(e.g * 100) / 100;
      ev.push(o);
    }
    out.push({ who, inst, ev });
  }
  return out;
}

export function cleanLook(raw) {
  const l = raw && typeof raw === 'object' ? raw : {};
  return {
    colour: int(l.colour, 0, 3, 0), layout: int(l.layout, 0, 5, 0),
    friend: COVER_FRIENDS.includes(l.friend) ? l.friend : 'audrey',
    word: str(l.word, 20) || 'Star', motif: str(l.motif, 12),
  };
}

export function cleanRecord(raw) {
  const r = raw && typeof raw === 'object' ? raw : null;
  if (!r || !['single', 'lp', 'free'].includes(r.kind)) return null;
  const id = str(r.id, 40);
  if (!id) return null;
  const rec = {
    id, kind: r.kind, puzzle: PUZZLE_BY_ID[r.puzzle] ? r.puzzle : '', title: str(r.title) || 'My record',
    made: Number.isFinite(r.made) ? Math.max(0, Math.floor(r.made)) : 0, look: cleanLook(r.look),
    tempo: int(r.tempo, 40, 160, 72), cells: int(r.cells, 1, 256, 16), tracks: cleanTracks(r.tracks),
    credits: { countedIn: (Array.isArray(r.credits?.countedIn) ? r.credits.countedIn : []).filter((x) => COVER_FRIENDS.includes(x)).slice(0, 5) },
  };
  if (r.kind === 'lp') rec.ch = int(r.ch, 1, 5, 1);
  if (Array.isArray(r.tiles)) rec.tiles = r.tiles.filter((t) => ['ta', 'titi', 'rest', 'taa'].includes(t)).slice(0, 16);
  if (r.kind !== 'free' && !rec.puzzle && r.kind === 'single') return null;
  return rec;
}

/** Keep valid records, no duplicate ids, and no more than each cap. */
export function cleanRecords(raw) {
  const out = []; const seen = new Set(); const n = { single: 0, lp: 0, free: 0 };
  for (const r of Array.isArray(raw) ? raw : []) {
    const c = cleanRecord(r);
    if (!c || seen.has(c.id) || n[c.kind] >= CAPS[c.kind]) continue;
    seen.add(c.id); n[c.kind] += 1; out.push(c);
  }
  return out;
}

export const counts = (records) => ({ single: records.filter((r) => r.kind === 'single').length, lp: records.filter((r) => r.kind === 'lp').length, free: records.filter((r) => r.kind === 'free').length });

/** The single for a puzzle: made from her own solution. Solving again replaces it. */
export function singleFor(puzzleId, state, look, countedIn, now) {
  const p = PUZZLE_BY_ID[puzzleId];
  const plan = tracksOf(p, state, 1);
  const music = p.kind === 'concert' ? bake(tracksOf(p, state, 1)) : bake(plan);
  const rec = {
    id: `r-${puzzleId}`, kind: 'single', puzzle: puzzleId, title: p.name, made: now, look, tempo: 72,
    cells: music.cells, tracks: music.tracks, credits: { countedIn },
  };
  if (p.kind === 'dictate') rec.tiles = state.tiles.filter(Boolean);
  return cleanRecord(rec);
}

export function putRecord(records, rec) {
  const i = records.findIndex((r) => r.id === rec.id);
  const next = records.slice();
  if (i >= 0) next[i] = rec; else next.push(rec);
  return cleanRecords(next);
}

/** The id a new free record will take; when the shelf is full she names one to replace. */
export function freeId(records, replace = null) {
  const free = records.filter((r) => r.kind === 'free');
  if (free.length >= CAPS.free) return replace && free.some((r) => r.id === replace) ? replace : null;
  let n = 1;
  const ids = new Set(records.map((r) => r.id));
  while (ids.has(`r-free-${n}`)) n += 1;
  return `r-free-${n}`;
}

/** Everything about a chapter's puzzles, for the LP and the resting scene. */
export const chapterPuzzles = (ch) => PUZZLES.filter((p) => p.ch === ch);
export const chapterDone = (solved, ch) => chapterPuzzles(ch).every((p) => !!solved[p.id]);
/** An LP plays the chapter's singles one after another. */
export function lpMusic(records, ch) {
  const by = {}; let at = 0;
  for (const p of chapterPuzzles(ch)) {
    const r = records.find((x) => x.kind === 'single' && x.puzzle === p.id);
    if (!r) continue;
    for (const t of r.tracks) {
      const key = t.who;
      (by[key] ||= { who: t.who, inst: t.inst, ev: [] }).ev.push(...t.ev.map((e) => ({ ...e, c: e.c + at })));
    }
    at += r.cells;
  }
  return { cells: at, tracks: Object.values(by) };
}

/** The word a single is named by: the longest word of the puzzle's name that is not a small linking word ("The Three Cheers" is "Cheers"). */
export function titleWord(name) {
  const skip = new Set(['the', 'a', 'an', 'of', 'and', 'on', 'in', 'to', 'it', 'at']);
  const words = String(name).split(/\s+/).filter(Boolean);
  const own = (w) => /['’]s$/i.test(w);
  const best = words.filter((w) => !skip.has(w.toLowerCase()) && !own(w)).sort((a, b) => b.length - a.length)[0] || words[0] || 'Star';
  return best.slice(0, 12);
}
