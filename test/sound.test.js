import assert from 'node:assert/strict';
import test from 'node:test';
import { startSong } from '../src/games/band-room/sound.js';
import { toEvents, tracksOf, askFriend, concertTracks } from '../src/games/band-room/arrange.js';
import { PUZZLES, PUZZLE_BY_ID } from '../src/games/band-room/puzzles.js';
import { solutionState } from '../src/games/band-room/rules.js';

test('every puzzle plays: events are whole cells inside the song, with a pitch or a hit', () => {
  for (const p of PUZZLES) {
    const plan = tracksOf(p, solutionState(p));
    const ev = toEvents(plan);
    assert.ok(ev.length > 0, p.id);
    const span = plan.cells * (plan.loops || 1);
    for (const e of ev) {
      assert.ok(Number.isInteger(e.c) && e.c >= 0 && e.c < span, `${p.id}: cell ${e.c}`);
      assert.ok(e.inst === 'drum' || e.inst === 'rain' || (e.degree >= 0 && e.degree <= 5), `${p.id}: pitch`);
      assert.ok(e.gain > 0);
    }
  }
});

test('a ti-ti beat is two quick notes in one beat; a ta-a is one note for two beats', () => {
  const p = PUZZLE_BY_ID.c1p2;
  const ev = toEvents(tracksOf(p, solutionState(p))).filter((e) => e.c < 4);
  assert.deepEqual(ev.map((e) => [e.c, e.len]), [[0, 1], [1, 1], [2, 1], [3, 1]]);
  const q = PUZZLE_BY_ID.c1p4;
  const taa = toEvents(tracksOf(q, solutionState(q))).filter((e) => e.len === 4);
  assert.equal(taa.length, 2);
});

test('the concert plays the programme in the order she built', () => {
  const p = PUZZLE_BY_ID.c5p16;
  const s = solutionState(p);
  const plan = concertTracks(p, s);
  assert.equal(plan.cells, 48);
  const last = toEvents(plan).filter((e) => e.c >= 40).map((e) => e.who);
  assert.ok(new Set(last).size === 5, 'the last section is everybody');
});

test('asking a friend gives them a part that fits the melody', () => {
  const mel = [0, 2, 4, 6].map((c, i) => ({ c, len: 2, p: [0, 1, 2, 3][i] }));
  assert.ok(askFriend('daddy', mel, 32).every((e) => e.len === 8));
  assert.ok(askFriend('luke', mel, 32).every((e) => ['strong', 'soft'].includes(e.hit)));
  assert.equal(askFriend('mia', mel, 32).length, 4);
});

test('startSong with no mixer is a no-op that still finishes and stops cleanly', async () => {
  let done = false; let cells = 0;
  const stop = startSong(null, { events: [{ c: 0, len: 2, inst: 'marimba', degree: 2, gain: 0.5 }], cells: 2, tempo: 600, onCell: () => { cells += 1; }, onDone: () => { done = true; } });
  await new Promise((r) => setTimeout(r, 1300));
  assert.ok(done, 'the song finishes on a wall clock');
  assert.ok(cells >= 1);
  stop();
  const stop2 = startSong(null, { events: [], cells: 0 });
  stop2(); stop2();
});
