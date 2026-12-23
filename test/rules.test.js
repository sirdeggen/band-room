import assert from 'node:assert/strict';
import test from 'node:test';
import { PUZZLE_BY_ID, PUZZLES } from '../src/games/band-room/puzzles.js';
import {
  cardStates, check, checkState, emptyState, isSolved, normalise, placedCount, solutionState, stateSolution, tangles, wishCards,
} from '../src/games/band-room/rules.js';
import { dropCard, dropTile, setShift } from '../src/games/band-room/moves.js';

const P = (id) => PUZZLE_BY_ID[id];

test('every kind survives empty, half-filled and junk boards without throwing', () => {
  const junk = [undefined, null, 7, 'x', [], {}, { tiles: 'no' }, { shifts: 3 }, { slots: [1, 2, 3] }, { call: [1], answer: 'z' }, { bars: [1, 2] }, { lane: [9, 9] }, { mel: [null] }, { tiles: ['zz', 'ta', 'ta', 'ta'] }];
  for (const p of PUZZLES) {
    assert.ok(Array.isArray(check(p, undefined)), p.id);
    for (const j of junk) {
      assert.doesNotThrow(() => check(p, j), p.id);
      const s = normalise(p, j);
      assert.doesNotThrow(() => checkState(p, s));
      assert.equal(cardStates(p, s).length, wishCards(p).length, p.id);
    }
    const empty = emptyState(p);
    assert.equal(isSolved(p, empty), false, `${p.id} starts unsolved`);
    assert.equal(placedCount(p, empty), 0);
    assert.equal(isSolved(p, solutionState(p)), true);
    const half = JSON.parse(JSON.stringify(solutionState(p)));
    assert.doesNotThrow(() => cardStates(p, half, 2));
  }
});

test('fill: a taa past the end of a bar will not stay; replacing sends the old tile back', () => {
  const p = P('c1p4');
  assert.equal(dropTile(p, emptyState(p), 'taa', 3), null);
  assert.equal(dropTile(p, emptyState(p), 'titi', 4) !== null, true);
  let s = dropTile(p, emptyState(p), 'ta', 0);
  s = dropTile(p, s, 'ta', 1);
  const t = dropTile(p, s, 'taa', 0);
  assert.deepEqual(t.tiles.slice(0, 4), ['taa', null, null, null], 'the two ta tiles went back to the tray');
  const q = P('c1p1');
  let r = emptyState(q);
  for (let b = 0; b < 4; b += 1) r = dropTile(q, r, 'ta', b);
  assert.equal(isSolved(q, r), true);
  assert.equal(dropTile(P('c1p2'), dropTile(P('c1p2'), dropTile(P('c1p2'), emptyState(P('c1p2')), 'ta', 0), 'ta', 1), 'ta', 2), null, 'only two ta in the rack');
});

test('fill: a rule is only met when its beat is', () => {
  const p = P('c1p3');
  let s = dropTile(p, emptyState(p), 'ta', 0);
  s = dropTile(p, s, 'rest', 1);
  s = dropTile(p, s, 'titi', 2);
  s = dropTile(p, s, 'ta', 3);
  assert.deepEqual(cardStates(p, s), [true, true, true]);
  const bad = dropTile(p, s, 'rest', 3);
  assert.equal(bad, null, 'only one rest in the rack');
});

test('layer: shifts wrap round the bar and step by the lane step', () => {
  const p = P('c2p5');
  assert.equal(setShift(p, emptyState(p), 'luke', 2), null, 'a fixed lane does not move');
  assert.equal(setShift(p, emptyState(p), 'mia', -2).shifts.mia, 6);
  assert.equal(setShift(p, emptyState(p), 'mia', 3).shifts.mia, 4, 'snaps to whole beats');
  const s = setShift(p, emptyState(p), 'mia', 6);
  assert.equal(isSolved(p, s), true, 'wrap-around: 6 is a solution');
  assert.deepEqual(Object.keys(tangles(p, emptyState(p).shifts)), ['0']);
  assert.deepEqual(tangles(p, s.shifts), {});
});

test('layer: tutti needs everyone, and a lone hit on the star is a problem', () => {
  const p = P('c2p7');
  assert.ok(check(p, { luke: 0, daddy: 0, mia: 0, mommy: 0 }).length > 0);
  assert.deepEqual(check(p, p.solution), []);
});

test('callresp, chain: rests stay rests, links need a note', () => {
  const p = P('c3p10');
  const s = solutionState(p);
  assert.equal(isSolved(p, s), true);
  s.bars[1][0] = null;
  assert.equal(isSolved(p, s), false, 'a null first note does not link');
  const q = P('c3p8');
  const t = solutionState(q);
  t.answer[2] = 3;
  assert.equal(isSolved(q, t), false, 'a rest in the call must stay a rest in the answer');
});

test('loop: a hidden period accepts only a length that fits the clues', () => {
  const p = P('c4p12');
  assert.equal(isSolved(p, solutionState(p)), true);
  const wrong = { lane: [0, 2, 3, 2, 0, 2, 3, 2, 0, 2, 3, 3] };
  assert.equal(isSolved(p, wrong), false);
  const six = { lane: [0, 2, 3, 3, 3, 2, 0, 2, 3, 3, 3, 2] };
  assert.equal(isSolved(p, six), false, 'period 6 breaks the clue at slot 8');
});

test('form: counts are exact; a spare card cannot be placed', () => {
  const p = P('c5p15');
  let s = emptyState(p);
  s = dropCard(p, s, 'B', 0);
  assert.equal(dropCard(p, s, 'B', 1), null, 'one bridge only');
  assert.equal(isSolved(p, solutionState(p)), true);
  assert.equal(isSolved(p, { slots: ['V', 'V', 'C', 'C', 'C', 'B'] }), false);
});

test('normalise drops what does not belong and keeps what does', () => {
  const p = P('c1p2');
  const s = normalise(p, { tiles: ['titi', null, 'taa', null] });
  assert.equal(s.tiles[2], null, 'taa is not in the rack');
  assert.equal(s.tiles[0], 'titi');
  assert.deepEqual(normalise(p, { tiles: ['ta', 'ta'] }), emptyState(p));
  const c = P('c3p8');
  assert.deepEqual(normalise(c, { call: [0, 0, 0, 0], answer: [9, 1, 'a', 2] }).call, [2, 3, null, 4], 'the call is given');
  assert.deepEqual(stateSolution(P('c1p1'), emptyState(P('c1p1'))), null);
});

test('on an empty board no wish card is filled, and on the stored solution every card is', async () => {
  const { PUZZLES } = await import('../src/games/band-room/puzzles.js');
  const { emptyState, solutionState, cardStates } = await import('../src/games/band-room/rules.js');
  for (const p of PUZZLES) {
    const stages = p.kind === 'concert' ? [1, 2] : [1];
    for (const stage of stages) {
      const empty = cardStates(p, emptyState(p), stage);
      if (p.kind === 'layer' || (p.kind === 'concert' && stage === 1) || p.kind === 'loop') continue; // layers start in a muddle on purpose; a loop's card is its own check
      assert.ok(empty.every((m) => !m), `${p.id} stage ${stage}: an empty board shows a met card ${JSON.stringify(empty)}`);
    }
    const sol = cardStates(p, solutionState(p), p.kind === 'concert' ? 2 : 1);
    const done = p.kind === 'concert' ? [...sol, ...cardStates(p, solutionState(p), 1)] : sol;
    assert.ok(done.every(Boolean), `${p.id}: the stored solution leaves a hollow card ${JSON.stringify(done)}`);
  }
});
