import { FRIEND_BY_ID, patternFor, patternById, barRoot, partFreq } from './pitch.js';
import { TILE, fillCells } from './rules.js';

/**
 * Turns a board (or a pressed record) into music. A track is { who, inst, ev }, and an event is
 * { c, len, p, hit } on a grid of cells, where one cell is half a beat. Pure functions only.
 */

const PATTERN = { daddy: [0, 3], mommy: [2, 0, 3], mia: [4, 5], audrey: [3, 2, 4] };
const FILL_PITCH = { daddy: [0, 2, 3, 2], mommy: [0, 2, 3, 2], mia: [4, 5, 4, 3], audrey: [3, 2, 4, 3] };

const inst = (who) => FRIEND_BY_ID[who]?.inst || 'marimba';
const track = (who, ev) => ({ who, inst: inst(who), ev });

function hitKind(c) { return c % 4 === 0 ? 'strong' : 'soft'; }

/** One hit of a friend at a cell: marimba/flute/cello/bass take the pitch, the drum takes strong or soft. */
function mk(who, c, len, k) {
  if (who === 'luke') return { c, len, hit: hitKind(c) };
  if (who === 'rain') return { c, len: 1, hit: 'drip' };
  const pat = PATTERN[who] || [0];
  return { c, len, p: pat[k % pat.length] };
}

/** Fill puzzle: one friend's bar(s). A ti-ti beat plays two quick notes. */
export function fillTracks(p, tiles) {
  const who = p.who === 'audrey' ? 'audrey' : p.who;
  const pitches = FILL_PITCH[who] || [0];
  let k = 0;
  const ev = fillCells(placed(tiles)).map((e) => {
    const out = who === 'luke' ? { c: e.c, len: e.len, hit: hitKind(e.c) } : { c: e.c, len: e.len, p: pitches[k % pitches.length] };
    k += 1;
    return out;
  });
  return { cells: 8 * p.bars, tracks: [track(who, ev)], tempo: 72, loops: 1 };
}
function placed(tiles) { return tiles.filter((t) => TILE[t]); }
/** Tiles as a board array (beat -> tile) or as a plain list: both give a list in time order. */
export function seqOf(tiles) { return (tiles || []).filter(Boolean); }

export function layerTracks(p, shifts, loops = 2) {
  const N = p.cells;
  const tracks = p.lanes.map((l) => {
    const s = l.fixed ? 0 : (shifts?.[l.who] ?? 0);
    const cs = l.stamp.map((c) => (c + s) % N).sort((a, b) => a - b);
    const lenOf = (c) => (l.who === 'daddy' ? 4 : l.who === 'mommy' ? 3 : 2);
    return track(l.who, cs.map((c, k) => ({ ...mk(l.who, c, Math.min(lenOf(c), 2), k), gain: undefined })));
  });
  return { cells: N, tracks, tempo: 72, loops };
}

const CALLER = { c3p8: 'mia', c3p9: 'mia' };
export function callrespTracks(p, s) {
  const caller = CALLER[p.id] || 'mia';
  const line = (ph, who, off) => track(who, ph.map((d, i) => (d == null ? null : { c: off + 2 * i, len: 2, p: d })).filter(Boolean));
  return { cells: 16, tracks: [line(s.call, caller, 0), line(s.answer, 'audrey', 8)], tempo: 72, loops: 1, spans: { [caller]: [0, 8], audrey: [8, 16] } };
}

const CHAIN_WHO = ['daddy', 'mia', 'mommy', 'audrey'];
export function chainTracks(p, s) {
  const tracks = s.bars.map((b, i) => track(CHAIN_WHO[i], b.map((d, j) => (d == null ? null : { c: 8 * i + 2 * j, len: 2, p: d })).filter(Boolean)));
  return { cells: 8 * s.bars.length, tracks, tempo: 72, loops: 1, spans: Object.fromEntries(CHAIN_WHO.map((w, i) => [w, [8 * i, 8 * i + 8]])) };
}

export function loopTracks(p, s) {
  const ev = s.lane.map((d, i) => (d == null ? null : { c: 2 * i, len: 2, p: d })).filter(Boolean);
  return { cells: 2 * p.n, tracks: [track('audrey', ev)], tempo: 72, loops: 1, wheels: true };
}

export function contourTracks(p, s) {
  const under = p.under.map((d, i) => ({ c: 2 * i, len: 2, p: d }));
  const mel = s.mel.map((d, i) => (d == null ? null : { c: 2 * i, len: 2, p: d })).filter(Boolean);
  return { cells: 2 * p.under.length, tracks: [track('mommy', under), track('audrey', mel)], tempo: 72, loops: 1, wheels: true };
}

export function dictateTracks(p, tiles, who = 'mia') {
  let k = 0;
  const ev = fillCells(seqOf(tiles)).map((e) => ({ c: e.c, len: e.len, p: FILL_PITCH.mia[(k++) % 4] }));
  return { cells: 8 * p.bars, tracks: [track(who, ev)], tempo: 72, loops: 1 };
}

/** Eight cells of a song section. Medium, quiet and loud change the level, not the notes. */
export const SECTIONS = {
  V: { who: ['audrey'], level: 0.7, ev: { audrey: [[0, 3], [2, 2], [4, 3], [6, 4]] } },
  C: { who: ['audrey', 'daddy', 'luke'], level: 1, ev: { audrey: [[0, 3], [2, 4], [4, 5], [6, 4]], daddy: [[0, 0], [4, 3]], luke: [[0], [2], [4], [6]] } },
  B: { who: ['mia', 'daddy'], level: 0.7, ev: { mia: [[0, 4], [2, 5], [4, 4], [6, 3]], daddy: [[0, 0]] } },
  A: { who: ['audrey'], level: 0.8, ev: { audrey: [[0, 3], [2, 2], [4, 4], [6, 3]] } },
  D: { who: ['daddy'], level: 0.5, ev: { daddy: [[0, 0], [2, 2], [4, 3], [6, 2]] } },
  E: { who: ['audrey', 'daddy', 'mommy', 'mia', 'luke'], level: 1, ev: { audrey: [[0, 3], [2, 4], [4, 5]], daddy: [[0, 0], [4, 3]], mommy: [[0, 2], [4, 3]], mia: [[2, 5], [6, 4]], luke: [[0], [4]] } },
};
// the concert's own meaning of each card (docs 4.3): B duet is quiet, C is Luke's drum break
const CONCERT_SECTIONS = {
  A: SECTIONS.A,
  B: { who: ['mia', 'audrey'], level: 0.5, ev: { mia: [[0, 4], [2, 5]], audrey: [[4, 3], [6, 2]] } },
  C: { who: ['luke'], level: 1, ev: { luke: [[0], [1], [2], [4], [5], [6]] } },
  D: { who: ['daddy'], level: 0.5, ev: { daddy: [[0, 0], [2, 2], [4, 3], [6, 2]] } },
  E: { who: ['audrey', 'daddy', 'mommy', 'mia', 'luke'], level: 1, ev: { audrey: [[0, 3], [2, 4], [4, 5]], daddy: [[0, 0], [4, 3]], mommy: [[0, 2], [4, 3]], mia: [[2, 5], [6, 4]], luke: [[0], [4]] } },
};

export function sectionTracks(sections, id, at) {
  const sec = sections[id];
  if (!sec) return [];
  return Object.entries(sec.ev).map(([who, list]) => track(who, list.map(([c, p]) => (who === 'luke' ? { c: at + c, len: 2, hit: c % 4 === 0 ? 'strong' : 'soft', g: sec.level } : { c: at + c, len: 2, p, g: sec.level }))));
}

export function formTracks(p, slots, sections = SECTIONS) {
  const by = {};
  slots.forEach((id, i) => { for (const t of sectionTracks(sections, id, 8 * i)) { (by[t.who] ||= track(t.who, [])).ev.push(...t.ev); } });
  return { cells: 8 * slots.length, tracks: Object.values(by), tempo: 72, loops: 1, sections: slots };
}

/** Everything a board plays. */
export function tracksOf(p, state, stage = 1) {
  switch (p.kind) {
    case 'fill': return fillTracks(p, state.tiles);
    case 'layer': return layerTracks(p, state.shifts);
    case 'callresp': return callrespTracks(p, state);
    case 'chain': return chainTracks(p, state);
    case 'loop': return loopTracks(p, state);
    case 'contour': return contourTracks(p, state);
    case 'dictate': return dictateTracks(p, state.tiles);
    case 'form': return formTracks(p, state.slots);
    case 'concert': return stage === 2 ? formTracks(p.form, state.form.slots, CONCERT_SECTIONS) : layerTracks({ ...p.layer, kind: 'layer' }, state.layer.shifts);
    default: return { cells: 0, tracks: [], tempo: 72, loops: 1 };
  }
}

/** The whole concert: the programme in order, each card played by the band she arranged. */
export function concertTracks(p, state) {
  const stamp = layerTracks({ ...p.layer, kind: 'layer' }, state.layer.shifts, 1);
  const base = formTracks(p.form, state.form.slots.filter(Boolean), CONCERT_SECTIONS);
  // the 'E' card (everybody) uses the big finish she arranged
  const out = base.tracks.filter(() => true);
  state.form.slots.forEach((id, i) => {
    if (id !== 'E') return;
    for (const t of stamp.tracks) (out.find((o) => o.who === t.who) || out[out.push(track(t.who, [])) - 1]).ev.push(...t.ev.map((e) => ({ ...e, c: e.c + 8 * i })));
  });
  return { cells: base.cells, tracks: out, tempo: 72, loops: 1, sections: state.form.slots };
}

/** Flat events for sound.js: { c, len, inst, who, degree, hit, gain, freq }. */
export function toEvents(plan) {
  const out = [];
  for (let loop = 0; loop < (plan.loops || 1); loop += 1) {
    for (const t of plan.tracks) {
      const f = FRIEND_BY_ID[t.who];
      for (const e of t.ev) {
        out.push({
          c: e.c + loop * plan.cells, len: e.len || 2, inst: t.inst, who: t.who, degree: e.p ?? null, hit: e.hit ?? null,
          gain: (f?.gain ?? 0.6) * (e.g ?? 1), freq: t.inst === 'drum' || t.inst === 'rain' ? 0 : partFreq(t.inst, e.p),
        });
      }
    }
  }
  return out.sort((a, b) => a.c - b.c);
}

/** Free play: ask a friend to play along with the melody lane. Returns an events list for `who`. */
export function askFriend(who, melody, cells) {
  const ev = [];
  const beats = Math.floor(cells / 2);
  const m = Array.from({ length: beats }, (_, b) => (melody.find((e) => e.c === 2 * b)?.p ?? null));
  if (who === 'daddy') {
    for (let s = 0; s < beats; s += 4) ev.push({ c: 2 * s, len: 8, p: barRoot(m.slice(s, s + 4)) });
  } else if (who === 'mommy') {
    m.forEach((d, b) => { if (d != null) ev.push({ c: 2 * b, len: 2, p: d }); });
  } else if (who === 'mia') {
    m.forEach((d, b) => { if (d != null) ev.push({ c: 2 * b, len: 2, p: d }); });
  } else if (who === 'luke') {
    const pat = patternById(patternFor(m));
    for (let b = 0; b < beats; b += 1) { const h = pat.hits[b % 4]; if (h !== 'rest') ev.push({ c: 2 * b, len: 2, hit: h }); }
  }
  return ev;
}
