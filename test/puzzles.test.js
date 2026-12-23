import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PUZZLES } from '../src/games/band-room/puzzles.js';
import { check, checkLayer, naiveFails, solveAll } from '../src/games/band-room/rules.js';

const words = (s) => s.trim().split(/\s+/).length;
const doc = readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');

// docs/DESIGN.md section 4.2
const COUNTS = { c1p1: 1, c1p2: 3, c1p3: 6, c1p4: 12, c2p5: 2, c2p6: 2, c2p7: 4, c3p8: 70, c3p9: 72000, c4p11: 1, c4p12: 1, c4p13: 38, c5p14: 1, c5p15: 2 };

test('the puzzle module is the JSON block of the design document', () => {
  const json = JSON.parse(doc.match(/```json puzzles\n([\s\S]*?)\n```/)[1]);
  assert.deepEqual(JSON.parse(JSON.stringify(PUZZLES)), json);
});

test('every stored solution passes its own rules', () => {
  for (const p of PUZZLES) assert.deepEqual(check(p, p.solution), [], p.id);
});

test('solution counts match the design table', () => {
  for (const p of PUZZLES) {
    const all = solveAll(p, 200000);
    if (p.kind === 'concert') { assert.equal(all.layer.length, 2, 'stage 1'); assert.equal(all.form.length, 3, 'stage 2'); continue; }
    if (p.id === 'c3p10') { assert.ok(all.length >= 200000); continue; }
    assert.equal(all.length, COUNTS[p.id], p.id);
  }
});

test('the lazy first guess fails and nothing starts solved', () => {
  for (const p of PUZZLES) assert.ok(naiveFails(p), p.id);
  for (const p of PUZZLES.filter((x) => x.kind === 'layer')) assert.ok(checkLayer(p, p.start).length > 0, p.id);
});

test('shape of the story', () => {
  const ids = new Set(PUZZLES.map((p) => p.id));
  assert.equal(ids.size, PUZZLES.length);
  for (let ch = 1; ch <= 5; ch += 1) assert.ok(PUZZLES.filter((p) => p.ch === ch).length >= 3, `chapter ${ch}`);
  assert.ok(PUZZLES.length >= 12);
  PUZZLES.forEach((p, i) => { if (i) assert.ok(p.d >= PUZZLES[i - 1].d, 'difficulty never decreases'); });
});

test('lines are short', () => {
  for (const p of PUZZLES) {
    for (const k of ['ask', 'clue', 'done', 'react']) assert.ok(words(p[k]) <= 12, `${p.id}.${k}`);
    assert.ok(words(p.word) <= 14, `${p.id}.word`);
  }
});
