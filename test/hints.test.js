import assert from 'node:assert/strict';
import test from 'node:test';
import { PUZZLES } from '../src/games/band-room/puzzles.js';
import { applyOp } from '../src/games/band-room/moves.js';
import { nextHint } from '../src/games/band-room/hints.js';
import { emptyState, checkState } from '../src/games/band-room/rules.js';

const part = (p, stage) => (p.kind !== 'concert' ? p : stage === 2 ? { ...p.form, kind: 'form' } : { ...p.layer, kind: 'layer' });
const sub = (p, s, stage) => (p.kind !== 'concert' ? s : stage === 2 ? s.form : s.layer);

test('the helper never places the last piece, and one more piece of hers solves', () => {
  for (const p of PUZZLES) {
    let s = emptyState(p);
    const stages = p.kind === 'concert' ? [1, 2] : [1];
    for (const stage of stages) {
      for (let i = 0; i < 40; i += 1) {
        const h = nextHint(p, s, 3, stage);
        if (!h.place) break;
        s = h.place;
      }
      const last = nextHint(p, s, 3, stage);
      assert.equal(last.last, true, `${p.id} stage ${stage}: ends with h3.last`);
      assert.equal(last.line.id, 'h3.last');
      assert.equal(last.place, null);
      if (stage < stages.length) {
        const inner = applyOp(part(p, stage), sub(p, s, stage), last.ghost);
        s = p.kind === 'concert' ? { ...s, layer: inner } : inner;
      } else {
        assert.notEqual(checkState(p, s).length, 0, `${p.id}: the helper alone does not solve`);
        s = p.kind === 'concert' ? { ...s, form: applyOp(part(p, stage), sub(p, s, stage), last.ghost) } : applyOp(part(p, stage), sub(p, s, stage), last.ghost);
        assert.deepEqual(checkState(p, s), [], `${p.id}: her last piece solves`);
      }
    }
  }
});

test('levels 1 and 2 never change the board', () => {
  for (const p of PUZZLES) {
    const s = emptyState(p);
    const before = JSON.stringify(s);
    for (const level of [1, 2]) { const h = nextHint(p, s, level, 1); assert.equal(h.place, null); assert.ok(h.line.id); }
    assert.equal(JSON.stringify(s), before);
  }
});

test('a hint keeps the notes she placed when a solution can use them', () => {
  const p = PUZZLES.find((x) => x.id === 'c3p8');
  const s = emptyState(p);
  const target = nextHint(p, s, 3).ops; // from empty
  assert.ok(target > 0);
  // put the first two pieces of the nearest solution on the board, then ask again
  let t = s;
  for (let i = 0; i < 2; i += 1) { const h = nextHint(p, t, 3); assert.ok(h.place, 'a piece is placed'); t = h.place; }
  const before = JSON.stringify(t);
  const h = nextHint(p, t, 3);
  if (h.place) {
    const now = JSON.parse(JSON.stringify(h.place)); const old = JSON.parse(before);
    for (const part of ['call', 'answer']) old[part].forEach((d, i) => { if (d != null) assert.equal(now[part][i], d, `${part}${i} was kept`); });
  }
});

test('the layer hint counts places truthfully', () => {
  for (const p of PUZZLES.filter((x) => x.kind === 'layer')) {
    const s = emptyState(p);
    const h = nextHint(p, s, 2);
    assert.equal(h.line.id, 'h2.layer');
    const op = h.ghost; const l = p.lanes.find((x) => x.who === op.who);
    const right = ((op.shift - s.shifts[op.who]) % p.cells + p.cells) % p.cells;
    const steps = Math.round(Math.min(right, p.cells - right) / l.step);
    assert.equal(h.line.vars.n, Math.max(1, steps), p.id);
  }
});

test('the finale tells her to use the other tab when this stage is met, and names its own cards', () => {
  const p = PUZZLES.find((x) => x.kind === 'concert');
  const solved = { stage: 1, layer: { shifts: { ...p.solution.layer } }, form: { slots: Array(p.form.slots).fill(null) } };
  const h1 = nextHint(p, solved, 2, 1);
  assert.equal(h1.line.id, 'h1.done'); assert.equal(h1.ghost, null);
  const h2 = nextHint(p, { ...solved, stage: 2 }, 2, 2);
  assert.equal(h2.line.id, 'h2.form');
  assert.ok(!['verse', 'chorus', 'bridge'].includes(h2.line.vars.A), h2.line.vars.A);
});

test('a note in a rest slot is asked to come out, never named "undefined"', () => {
  const p = PUZZLES.find((x) => x.id === 'c3p8');
  const s = emptyState(p); s.answer = [...p.solution.answer]; s.answer[2] = 3;
  const h = nextHint(p, s, 2);
  assert.equal(h.line.id, 'h2.rest');
  assert.equal(h.line.vars.n, 3);
});
