import { BAR, barRoot, patternById, patternFor } from './pitch.js';

/**
 * The first Band Room kept free songs on a pegboard (no `v` in its save). This turns that payload
 * into version 2 records: each old song becomes a free record on the shelf, the old draft becomes
 * the Studio's draft. Pure and never throws. See docs/DESIGN.md section 8.2.
 */

const STORE_BEATS = 16;
const BEAT_CHOICES = [8, 12, 16];
const PLAYER_IDS = ['audrey', 'daddy', 'mommy', 'mia', 'luke'];
const PICTURE_NAMES = { sun: 'Sun', moon: 'Moon', bird: 'Bird', leaf: 'Leaf', house: 'House', boat: 'Boat', star: 'Star', flower: 'Flower' };

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export function normalizeMelody(melody) {
  const next = Array.from({ length: STORE_BEATS }, () => null);
  if (!Array.isArray(melody)) return next;
  for (let i = 0; i < Math.min(melody.length, STORE_BEATS); i += 1) {
    const d = melody[i];
    next[i] = Number.isInteger(d) && d >= 0 && d < 6 ? d : null;
  }
  return next;
}
export const shownBeats = (b) => (BEAT_CHOICES.includes(b) ? b : 8);
export const cleanBand = (raw) => {
  if (!Array.isArray(raw)) return ['audrey'];
  const ids = raw.filter((id) => PLAYER_IDS.includes(id));
  return PLAYER_IDS.filter((id) => ids.includes(id));
};
export const clampTempo = (bpm) => {
  const n = Number(bpm);
  if (!Number.isFinite(n)) return 80;
  return Math.round(Math.min(100, Math.max(66, n)));
};
const nearestPace = (bpm) => [66, 72, 84].reduce((a, b) => (Math.abs(b - bpm) < Math.abs(a - bpm) ? b : a));

/** One old part set, as v2 tracks. */
export function tracksFromOld(melody, beats, band, drumId) {
  const m = normalizeMelody(melody).slice(0, shownBeats(beats));
  const tracks = [];
  const on = new Set(band);
  const notes = () => m.map((d, b) => (d == null ? null : { c: 2 * b, len: 2, p: d })).filter(Boolean);
  if (on.has('audrey')) tracks.push({ who: 'audrey', inst: 'marimba', ev: notes() });
  if (on.has('daddy')) {
    const ev = [];
    for (let s = 0; s < m.length; s += BAR) ev.push({ c: 2 * s, len: 8, p: barRoot(m.slice(s, s + BAR)) });
    tracks.push({ who: 'daddy', inst: 'bass', ev });
  }
  if (on.has('mommy')) tracks.push({ who: 'mommy', inst: 'cello', ev: notes() });
  if (on.has('mia')) tracks.push({ who: 'mia', inst: 'flute', ev: notes() });
  if (on.has('luke')) {
    const pat = patternById(drumId) || patternById(patternFor(m));
    const ev = [];
    for (let b = 0; b < m.length; b += 1) { const hit = pat.hits[b % pat.hits.length]; if (hit !== 'rest') ev.push({ c: 2 * b, len: 2, hit }); }
    tracks.push({ who: 'luke', inst: 'drum', ev });
  }
  return tracks.filter((t) => t.ev.length);
}

export const looksLikeV1 = (o) => {
  const d = plain(o);
  return !!d && d.v === undefined && (Array.isArray(d.songs) || plain(d.draft) !== null);
};

/** Returns { records, draft, any } for a version 1 payload. */
export function migrateV1(o) {
  const d = plain(o) || {};
  const songs = (Array.isArray(d.songs) ? d.songs : []).slice(0, 6);
  const records = [];
  songs.forEach((raw, i) => {
    const s = plain(raw); if (!s) return;
    const picture = PICTURE_NAMES[s.picture] ? s.picture : 'star';
    const beats = shownBeats(s.beats);
    const tracks = tracksFromOld(s.melody, beats, cleanBand(s.band), s.drum);
    const word = PICTURE_NAMES[picture];
    records.push({
      id: `r-old-${i + 1}`, kind: 'free', puzzle: '', title: `${word} Song`, made: 0,
      look: { colour: i % 4, layout: i % 6, friend: 'audrey', word, motif: picture },
      tempo: clampTempo(s.tempo), cells: 2 * beats, tracks, credits: { countedIn: [] },
    });
  });
  const dr = plain(d.draft);
  let draft = null;
  if (dr) {
    const beats = shownBeats(dr.beats);
    const tracks = tracksFromOld(dr.melody, beats, cleanBand(dr.band), dr.drum);
    const untouched = !normalizeMelody(dr.melody).some((x) => x != null);
    if (!untouched) draft = { pace: nearestPace(clampTempo(dr.tempo)), bars: beats / 4, tracks, title: '' };
  }
  return { records, draft, any: records.length > 0 || draft !== null };
}
