import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LINES } from '../src/games/band-room/lines.js';
import { CHAPTERS, STEPS, captionOf, choiceLine, pickList, stepsOf } from '../src/games/band-room/story.js';
import { PUZZLES, PUZZLE_BY_ID } from '../src/games/band-room/puzzles.js';
import { CAST } from '../src/cast.js';

const doc = readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
const words = (s) => s.trim().split(/\s+/).length;

test('the line table is the dialogue tables of the design document', () => {
  const rows = [...doc.matchAll(/^\| ([a-z0-9]+\.[a-z0-9.]+) \| (\w+) \| (.+) \|$/gm)].filter((m) => m[1] !== 'id');
  assert.equal(rows.length, Object.keys(LINES).length);
  for (const [, id, who, text] of rows) assert.deepEqual(LINES[id], { who, text }, id);
});

test('every line is one idea of at most twelve words, for every name that can fill it', () => {
  const names = Object.values(CAST).map((c) => c.name);
  for (const [id, l] of Object.entries(LINES)) {
    assert.ok(l.who === 'narrator' || CAST[l.who], `${id}: who`);
    const fills = l.text.includes('{') ? names.flatMap((a) => names.map((b) => l.text.replace('{A}', a).replace('{B}', b).replace('{n}', '3').replace('{dir}', 'right').replace('{tile}', 'ta-a'))) : [l.text];
    for (const t of fills) assert.ok(words(t) <= 12, `${id}: ${t}`);
    assert.ok(!/[…]|\.\.\./.test(l.text), `${id}: no ellipsis`);
  }
});

test('every chapter lists real lines and real puzzles, in order, ending at a resting scene', () => {
  assert.deepEqual(Object.keys(STEPS).map(Number), [1, 2, 3, 4, 5]);
  const seen = [];
  for (const ch of [1, 2, 3, 4, 5]) {
    const steps = stepsOf(ch);
    for (const s of steps) { if (s.k === 'line') assert.ok(LINES[s.id], s.id); if (s.k === 'puzzle') { assert.ok(PUZZLE_BY_ID[s.id]); assert.equal(PUZZLE_BY_ID[s.id].ch, ch); seen.push(s.id); } }
    assert.equal(steps.at(-1).k, 'rest');
    assert.ok(CHAPTERS[ch].title);
  }
  assert.deepEqual(seen, PUZZLES.map((p) => p.id));
});

test('Mrs. Wren speaks as the narrator with her name on the caption', () => {
  assert.deepEqual(captionOf('c5.o2'), { name: 'Mrs. Wren', text: 'Oh, you are the band! Come in, come in.' });
  assert.equal(captionOf('c1.o1').name, null);
});

test('who counts us in: the two friends with the fewest turns, never a repeat until all have had one', () => {
  let led = { luke: 0, mia: 0, mommy: 0, daddy: 0, audrey: 0 };
  const order = [];
  for (let i = 0; i < 8; i += 1) {
    const { friends } = pickList(led);
    assert.equal(friends.length, 2);
    const min = Math.min(...['luke', 'mia', 'mommy', 'daddy'].map((id) => led[id]));
    assert.equal(led[friends[0]], min, 'the first named has had the fewest turns');
    assert.ok(led[friends[0]] <= led[friends[1]], 'and the second has had no fewer');
    order.push(friends[0]); led = { ...led, [friends[0]]: led[friends[0]] + 1 };
  }
  assert.deepEqual(order.slice(0, 4).sort(), ['daddy', 'luke', 'mia', 'mommy'], 'each friend once before anyone twice');
  assert.equal(choiceLine({ luke: 1, mia: 1, mommy: 1, daddy: 1 }).id, 'ci.all');
  assert.equal(choiceLine({ luke: 0, mia: 1, mommy: 1, daddy: 1 }).id, 'ci.one');
  assert.equal(choiceLine({ luke: 0, mia: 0, mommy: 1, daddy: 1 }).id, 'ci.two');
});
