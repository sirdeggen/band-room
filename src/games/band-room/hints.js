import { TILE, solveAll, solutionState, tangles } from './rules.js';
import { applyOp } from './moves.js';
import { FRIEND_BY_ID } from './pitch.js';
import { PUZZLE_BY_ID } from './puzzles.js';

/**
 * The hint ladder. The board is compared with the stored solution that differs from it least,
 * and the differences become `ops`, one piece each. Level 1 looks, level 2 shows a ghost,
 * level 3 places a piece for her, except the last one: that one is always hers.
 * Nothing here counts or remembers how often she asked.
 */

const cache = new Map();
function solutionsOf(p) {
  if (cache.has(p.id)) return cache.get(p.id);
  let list = null;
  if (['fill', 'dictate'].includes(p.kind)) list = solveAll(p).map((s) => solutionState(p, s));
  else if (p.kind === 'layer') list = solveAll(p).map((s) => ({ shifts: s }));
  else if (p.kind === 'form') list = solveAll(p).map((s) => ({ slots: s }));
  else if (p.kind === 'loop') list = solveAll(p).map((s) => ({ lane: s }));
  else if (['callresp', 'chain', 'contour'].includes(p.kind)) list = [solutionState(p), ...solveAll(p, 3e4).map((s) => solutionState(p, s))];
  else list = [solutionState(p)];
  cache.set(p.id, list);
  return list;
}

/** The puzzle the board shows: a concert shows its layer or its form. */
function part(p, stage) {
  if (p.kind !== 'concert') return { q: p, sub: (s) => s, join: (s, n) => n };
  if (stage === 2) return { q: { ...p.form, kind: 'form', id: p.id + '.2' }, sub: (s) => s.form, join: (s, n) => ({ ...s, form: n }) };
  return { q: { ...p.layer, kind: 'layer', id: p.id + '.1' }, sub: (s) => s.layer, join: (s, n) => ({ ...s, layer: n }) };
}
function subSolutions(p, stage) {
  const { q } = part(p, stage);
  if (p.kind !== 'concert') return solutionsOf(p);
  const key = q.id;
  if (!cache.has(key)) cache.set(key, solveAll(q).map((s) => (stage === 2 ? { slots: s } : { shifts: s })));
  return cache.get(key);
}

function opsFor(q, state, sol) {
  const ops = opsRaw(q, state, sol);
  return ops.sort((a, b) => (a.replace ? 1 : 0) - (b.replace ? 1 : 0));
}
function opsRaw(q, state, sol) {
  const ops = [];
  switch (q.kind) {
    case 'fill': case 'dictate':
      sol.tiles.forEach((t, b) => { if (t && state.tiles[b] !== t) ops.push({ type: 'tile', beat: b, tile: t, at: b, replace: !!state.tiles[b] }); });
      break;
    case 'layer':
      for (const l of q.lanes) if (!l.fixed && state.shifts[l.who] !== sol.shifts[l.who]) ops.push({ type: 'shift', who: l.who, shift: sol.shifts[l.who], at: l.who });
      break;
    case 'callresp':
      for (const part of ['call', 'answer']) sol[part].forEach((d, i) => { if (state[part][i] !== d) ops.push({ type: 'callresp', part, i, p: d, at: `${part}${i}`, replace: state[part][i] != null }); });
      break;
    case 'chain': sol.bars.forEach((b, bar) => b.forEach((d, i) => { if (state.bars[bar][i] !== d) ops.push({ type: 'chain', bar, i, p: d, at: `bar${bar}-${i}`, replace: state.bars[bar][i] != null }); })); break;
    case 'loop': sol.lane.forEach((d, i) => { if (state.lane[i] !== d) ops.push({ type: 'loop', i, p: d, at: i, replace: state.lane[i] != null }); }); break;
    case 'contour': sol.mel.forEach((d, i) => { if (state.mel[i] !== d) ops.push({ type: 'contour', i, p: d, at: i, replace: state.mel[i] != null }); }); break;
    case 'form': sol.slots.forEach((c, i) => { if (state.slots[i] !== c) ops.push({ type: 'card', slot: i, card: c, at: i, replace: state.slots[i] != null }); }); break;
    default: break;
  }
  return ops;
}

function score(q, state, sol) {
  const ops = opsFor(q, state, sol);
  // keep what she placed first (fewest replaced pieces), then fewest pieces to add
  return ops.filter((o) => o.replace).length * 1000 + ops.length;
}

/** { ops, solved } for the nearest stored solution. Empty ops means the board already is one. */
export function plan(p, state, stage = 1) {
  const { q, sub } = part(p, stage);
  const s = sub(state);
  let best = null; let bestN = Infinity;
  for (const sol of subSolutions(p, stage)) { const n = score(q, s, sol); if (n < bestN) { best = sol; bestN = n; if (n === 0) break; } }
  return { q, ops: best ? opsFor(q, s, best) : [], sol: best };
}

const lane = (q, who) => q.lanes.find((l) => l.who === who);
const nameOf = (who) => FRIEND_BY_ID[who]?.id ? who[0].toUpperCase() + who.slice(1) : who;

function describe(q, op, s) {
  switch (op.type) {
    case 'tile': return { id: 'h2.fill', vars: { tile: op.tile === 'taa' ? 'ta-a' : op.tile === 'titi' ? 'ti-ti' : op.tile, n: Math.floor(op.beat % 4) + 1 + (op.beat >= 4 ? 0 : 0) } };
    case 'shift': {
      const cur = s.shifts[op.who]; const N = q.cells;
      const right = ((op.shift - cur) % N + N) % N;
      const step = q.lanes.find((l) => l.who === op.who)?.step || 1;
      const n = Math.max(1, Math.round((right <= N / 2 ? right : N - right) / step));
      return { id: 'h2.layer', vars: { A: nameOf(op.who), n, places: n === 1 ? 'place' : 'places', dir: right <= N / 2 ? 'right' : 'left' } };
    }
    case 'card': return { id: 'h2.form', vars: { A: cardName(op.card, q), n: op.slot + 1 } };
    default: if (op.p == null) return { id: 'h2.rest', vars: { n: (op.i ?? 0) + 1 } }; return { id: 'h2.pitch', vars: { A: pitchName(op.p), n: (op.i ?? 0) + 1 } };
  }
}
const pitchName = (d) => ['C', 'D', 'E', 'G', 'A', 'C'][d] + (d === 5 ? ' high' : '');
const cardName = (c, q) => (q?.cards?.V ? { V: 'verse', C: 'chorus', B: 'bridge', A: "Audrey's tune", D: "Daddy's walk", E: 'Everybody' } : { A: "Audrey's tune", B: 'Duet', C: "Luke's break", D: "Daddy's walk", E: 'Everybody' })[c] || c;

/**
 * What a press of the hint button does. `level` is 1, 2 or 3.
 * Returns { level, line, target, ghost, place, last } where `place` is a new state or null.
 */
export function nextHint(p, state, level, stage = 1) {
  const { q, ops } = plan(p, state, stage);
  const s = part(p, stage).sub(state);
  const first = ops[0] || null;
  const clue = PUZZLE_BY_ID[p.id]?.clue;
  if (!first) return { level, ops: 0, line: { id: p.kind === 'concert' ? 'h1.done' : 'h1.rule', vars: {} }, target: null, ghost: null, place: null, last: false };
  if (level <= 1) {
    let line; let target = { at: first.at, type: first.type };
    if (q.kind === 'layer') {
      const tg = tangles(q, s.shifts); const cells = Object.keys(tg);
      if (cells.length) { line = { id: 'h1.clash', vars: { n: Math.floor(cells[0] / 2) + 1 } }; target = { type: 'cell', cell: +cells[0] }; }
    }
    if (!line) {
      const empty = firstEmptyBeat(q, s);
      if (empty !== null) line = { id: 'h1.gap', vars: { n: empty + 1 } };
      else line = { id: 'h1.rule', vars: {} };
    }
    return { level: 1, ops: ops.length, clue, line, target, ghost: null, place: null, last: false };
  }
  if (level === 2) return { level: 2, ops: ops.length, line: describe(q, first, s), target: { at: first.at, type: first.type }, ghost: first, place: null, last: false };
  if (ops.length === 1) return { level: 3, ops: 1, line: { id: 'h3.last', vars: {} }, target: { at: first.at, type: first.type }, ghost: first, place: null, last: true };
  const placed = applyOp(q, s, first);
  const { join } = part(p, stage);
  return { level: 3, ops: ops.length, line: { id: 'h3.show', vars: {} }, target: { at: first.at, type: first.type }, ghost: null, place: placed ? join(state, placed) : null, op: first, last: false };
}

function firstEmptyBeat(q, s) {
  if (q.kind === 'fill' || q.kind === 'dictate') {
    const cover = Array(4 * q.bars).fill(false);
    s.tiles.forEach((t, b) => { if (t) for (let k = 0; k < TILE[t].beats; k += 1) cover[b + k] = true; });
    const i = cover.indexOf(false); return i < 0 ? null : i % 4;
  }
  return null;
}
void lane;
