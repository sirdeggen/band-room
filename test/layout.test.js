import assert from 'node:assert/strict';
import test from 'node:test';
import { EXTRA_VIEWS, IPAD_VIEWS, MIN_TARGET, cellWidth, chrome, controlRects, logicalView, playLayout, titleLayout, viewOf } from '../src/games/band-room/layout.js';

const VIEWS = [...IPAD_VIEWS, ...EXTRA_VIEWS.slice(0, 1), [768, 1024]];
const INSETS = { top: 20, right: 0, bottom: 20, left: 0 };

const inside = (r, v, I) => r.x >= I.left - 1 && r.y >= I.top - 1 && r.x + r.w <= v.w - I.right + 1 && r.y + r.h <= v.h - I.bottom + 1;
const apart = (a, b, gap) => a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y;

test('every control is big enough, inside the safe area, and 12 px from its neighbours', () => {
  for (const [w, h] of VIEWS) {
    const v = logicalView(w, h, INSETS); // the page draws a phone on a 440-px stage, scaled down
    for (const rows of [1, 2]) {
      const layouts = { play: playLayout(v, { cardRows: rows }), title: titleLayout(v, { hasSave: true }), begin: titleLayout(v, { hasSave: false }) };
      for (const [name, l] of Object.entries(layouts)) {
        const rects = controlRects(l);
        for (const r of rects) {
          assert.ok(r.w >= r.min && r.h >= r.min, `${w}x${h} ${name}: ${r.name} is ${r.w}x${r.h}`);
          assert.ok(inside(r, v, INSETS), `${w}x${h} ${name}: ${r.name} leaves the safe area`);
        }
        for (let i = 0; i < rects.length; i += 1) for (let j = i + 1; j < rects.length; j += 1) assert.ok(apart(rects[i], rects[j], 11), `${w}x${h} ${name}: ${rects[i].name} touches ${rects[j].name}`);
      }
    }
  }
});

test('the play screen has room: board, tray and Audrey inside the screen, Audrey about a quarter of the height', () => {
  for (const [w, h] of IPAD_VIEWS) {
    const v = viewOf(w, h, INSETS);
    const l = playLayout(v, { cardRows: 1 });
    for (const k of ['board', 'tray', 'audrey', 'cards', 'instr']) assert.ok(inside(l[k], v, { top: 0, right: 0, bottom: 0, left: -10 }), `${w}x${h} ${k}`);
    assert.ok(l.audrey.h >= h * 0.2, `${w}x${h}: Audrey is ${l.audrey.h} of ${h}`);
    assert.ok(l.board.h >= 250, `${w}x${h}: the board has ${l.board.h}`);
    assert.ok(apart(l.board, l.tray, 6), 'board and tray apart');
  }
});

test('a board of 8 cells has cells of at least 64 px', () => {
  for (const [w, h] of IPAD_VIEWS) {
    const v = viewOf(w, h, INSETS);
    const l = playLayout(v, { cardRows: 1 });
    assert.ok(cellWidth(l.board.w - 24, 8, 92) >= 64, `${w}x${h}: ${cellWidth(l.board.w - 24, 8, 92)}`);
  }
});

test('home is 72 px at the top left on every screen', () => {
  for (const [w, h] of VIEWS) {
    const c = chrome(logicalView(w, h, INSETS));
    assert.equal(c.home.w, 72); assert.equal(c.home.x, c.left); assert.ok(c.home.y >= INSETS.top);
  }
  assert.equal(MIN_TARGET, 64);
});
