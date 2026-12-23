import assert from 'node:assert/strict';
import test from 'node:test';
import { SHAPES, glassMin, logicalView, stageScale } from '../src/games/band-room/layout.js';
import { ORDER, overlaps, titleGeometry } from '../src/games/band-room/title-geom.js';

const ALL = [...SHAPES, [1366, 768], [1366, 1024]];
const SAFE = [{ top: 0, right: 0, bottom: 0, left: 0 }, { top: 24, right: 44, bottom: 21, left: 44 }];
/** Only a phone has a notch or a home bar to keep clear of. */
const insetsFor = (w, h, i) => (Math.min(w, h) < 600 ? i : SAFE[0]);

/** Everything on the title that a finger can press or an eye must read, as rectangles on the glass. */
function rects(w, h, hasSave, insets) {
  const k = stageScale(w, h); const view = logicalView(w, h, insets);
  const g0 = titleGeometry(view, { hasSave });
  const g = titleGeometry(view, { hasSave, tabH: hasSave ? 104 : 62 }); // the screen measures the note; its height is near this
  const on = (r) => ({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k });
  const controls = {}; for (const [n, r] of Object.entries(g.controls)) controls[n] = on(r);
  const hits = {}; for (const who of ORDER) hits[`friend-${who}`] = on(g.hits[who]);
  return { g0, g, controls, hits, words: { note: on(g.tab), name: on(g.words.name) } };
}

for (const hasSave of [false, true]) for (const insets of SAFE) {
  test(`title (${hasSave ? 'with a save' : 'new'}, safe area ${insets.left}): every button, friend and word is whole, large and clear, at every window shape`, () => {
    for (const [w, h] of ALL) {
      const { controls, hits, words } = rects(w, h, hasSave, insetsFor(w, h, insets)); const min = glassMin(w, h);
      const things = { ...controls, ...hits };
      for (const [n, r] of Object.entries({ ...things, ...words })) assert.ok(r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= w + 0.5 && r.y + r.h <= h + 0.5, `${w}x${h}: ${n} leaves the window ${JSON.stringify(r)}`);
      for (const [n, r] of Object.entries(things)) assert.ok(r.w >= min - 0.5 && r.h >= min - 0.5, `${w}x${h}: ${n} is ${Math.round(r.w)}x${Math.round(r.h)} on the glass`);
      const { speak, ...rest } = things; const all = { ...rest, ...words };
      if (!(w > h && h < 520)) assert.ok(speak.x >= words.note.x - 0.5 && speak.y >= words.note.y - 0.5 && speak.y + speak.h <= words.note.y + words.note.h + 0.5, `${w}x${h}: the Hear button is not on its note`);
      for (const [a, ra] of Object.entries({ ...all, speak })) for (const [b, rb] of Object.entries({ ...all, speak })) if (a < b && !(a === 'note' && b === 'speak') && !(a === 'speak' && b === 'note')) assert.ok(!overlaps(ra, rb), `${w}x${h}: ${a} covers ${b}`);
    }
  });
}

test('the title at 1024x768 and 768x1024 is framed as it always was (no crop, nothing moved)', () => {
  for (const [w, h] of [[1024, 768], [768, 1024]]) {
    const { g } = rects(w, h, true, SAFE[0]);
    assert.ok(Math.abs(g.frame.s - (w > h ? 1.024 : 1.024)) < 1e-9 && Math.abs(g.frame.ox) < 1e-6 && Math.abs(g.frame.oy) < 1e-6, `${w}x${h}: ${JSON.stringify(g.frame)}`);
  }
});

test('the friends stand in the picture, left to right, on every wide window', () => {
  for (const [w, h] of [[1440, 900], [1920, 1080], [2560, 1080]]) {
    const { g } = rects(w, h, true, SAFE[0]);
    const xs = ['daddy', 'mommy', 'audrey', 'mia', 'luke'].map((n) => g.hits[n].x);
    assert.deepEqual(xs, [...xs].sort((a, b) => a - b), `${w}x${h}`);
  }
});
