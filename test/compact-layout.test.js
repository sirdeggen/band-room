import assert from 'node:assert/strict';
import test from 'node:test';
import { glassMin, logicalView, playLayout, stageScale } from '../src/games/band-room/layout.js';

// a phone on its side, as the page sees it: the 440-high stage, scaled down to the glass
const PHONES = [[844, 390], [667, 375], [932, 430], [812, 375], [736, 414]];
const INSETS = [{ top: 0, right: 0, bottom: 0, left: 0 }, { top: 0, right: 47, bottom: 21, left: 47 }];
const overlap = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;

for (const insets of INSETS) test(`the play screen on a phone on its side (safe area ${insets.left}): every control is whole, 56 px on the glass and clear`, () => {
  for (const [w, h] of PHONES) {
    const k = stageScale(w, h); const v = logicalView(w, h, insets); assert.ok(v.compact, `${w}x${h} is compact`);
    for (const opts of [{ cardRows: 1 }, { cardRows: 2 }, { cardRows: 1, listen: true }, { cardRows: 2, tabs: true, stage: 1 }, { cardRows: 1, tabs: true, stage: 2 }]) {
      const l = playLayout(v, { boardWish: 330, trayWish: 220, ...opts });
      const controls = { home: l.home, sound: l.sound, speaker: l.speaker, ...(l.listen ? { listen: l.listen } : {}), ...Object.fromEntries(Object.entries(l.rail).map(([n, r]) => [n, r])), ...(l.tabs ? { tab1: l.tabs[0], tab2: l.tabs[1] } : {}) };
      const areas = { instr: l.instr, cards: l.cards, board: l.board, tray: l.tray };
      const label = `${w}x${h} ${JSON.stringify(opts)}`;
      for (const [n, r] of Object.entries({ ...controls, ...areas })) {
        assert.ok(r.x >= insets.left / k - 0.5 && r.y >= 0 && r.x + r.w <= v.w - insets.right / k + 0.5 && r.y + r.h <= v.h - insets.bottom / k + 0.5, `${label}: ${n} leaves the window ${JSON.stringify(r)}`);
      }
      for (const [n, r] of Object.entries(controls)) assert.ok(r.w * k >= glassMin(w, h) - 0.5 && r.h * k >= glassMin(w, h) - 0.5, `${label}: ${n} is ${Math.round(r.w * k)}x${Math.round(r.h * k)} on the glass`);
      const all = { ...controls, ...areas };
      for (const [a, ra] of Object.entries(all)) for (const [b, rb] of Object.entries(all)) if (a < b) assert.ok(!overlap(ra, rb), `${label}: ${a} covers ${b}`);
      assert.ok(l.board.h >= 100 && l.tray.h >= 96, `${label}: board ${l.board.h}, tray ${l.tray.h}`);
    }
  }
});

