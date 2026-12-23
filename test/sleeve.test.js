import assert from 'node:assert/strict';
import test from 'node:test';
import { sleeveSvg, WAYS } from '../src/games/band-room/render/sleeve.js';
import { LP_WORDS, FREE_WORDS, singleFor } from '../src/games/band-room/records.js';
import { PUZZLES } from '../src/games/band-room/puzzles.js';
import { solutionState } from '../src/games/band-room/rules.js';

const rec = (p, look = {}) => singleFor(p.id, solutionState(p), { colour: 0, layout: 0, friend: 'audrey', word: 'Beat', motif: '', ...look }, ['audrey'], 1);

test('the same record always draws the same sleeve, with no NaN, for every colourway and layout', () => {
  for (const p of PUZZLES) {
    for (let c = 0; c < WAYS.length; c += 1) {
      for (let l = 0; l < 6; l += 1) {
        const r = rec(p, { colour: c, layout: l });
        const a = sleeveSvg(r); const b = sleeveSvg(r);
        assert.equal(a, b);
        assert.ok(!/NaN|undefined|Infinity/.test(a), `${p.id} ${c}/${l}`);
        assert.ok(a.startsWith('<svg'));
      }
    }
  }
});

test('the back of a sleeve lists the friends and who counted the band in', () => {
  const r = rec(PUZZLES[0]);
  const back = sleeveSvg(r, { back: true });
  assert.match(back, /Counted in by Audrey/);
  assert.match(back, /Hand drum/);
  const dict = rec(PUZZLES.find((p) => p.kind === 'dictate'));
  assert.ok(dict.tiles.length > 0);
});

test('every title word fits the sleeve at every size of the grid', () => {
  const words = [...Object.values(LP_WORDS).flat(), ...FREE_WORDS, 'Live at Maple House'];
  for (const w of words) {
    const r = rec(PUZZLES[0], { word: w });
    const svg = sleeveSvg(r, { size: 84, peek: false });
    // each printed row of the title (a long title is stacked) must stay inside the 240 grid beside the spine
    const rows = [...svg.matchAll(/<text data-title="1" x="19" [^>]*font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)];
    assert.ok(rows.length >= 1 && rows.length <= 2, w);
    for (const [, fs, txt] of rows) assert.ok(Number(fs) * 0.62 * txt.length <= 240 - 19 - 6, `${w}: ${txt} ${Number(fs) * 0.62 * txt.length}`);
  }
});
