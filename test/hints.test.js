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
