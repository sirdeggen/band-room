import assert from 'node:assert/strict';
import test from 'node:test';
import { glassMin, logicalView, stageScale } from '../src/games/band-room/layout.js';
import { shelfCompact } from '../src/games/band-room/shelf-geom.js';

const PHONES = [[844, 390], [667, 375], [932, 430], [812, 375], [736, 414]];
const INSETS = [{ top: 0, right: 0, bottom: 0, left: 0 }, { top: 0, right: 47, bottom: 21, left: 47 }];
const overlap = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;

for (const insets of INSETS) test(`the shelf on a phone on its side (safe area ${insets.left}): racks, posters and buttons are whole and clear`, () => {
  for (const [w, h] of PHONES) {
    const k = stageScale(w, h); const v = logicalView(w, h, insets);
    for (const posters of [1, 3, 5]) {
      const g = shelfCompact(v, { posters });
      const rects = { home: g.home, sound: g.sound, title: g.title, about: g.about, line: g.line, story: g.story, studio: g.studio };
      for (let i = 0; i < posters; i += 1) rects[`poster${i}`] = g.poster(i);
      g.racks.forEach((r, i) => { rects[`plaque${i}`] = r.plaque; rects[`board${i}`] = r.board; });
      for (const [n, r] of Object.entries(rects)) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w + 0.5 && r.y + r.h <= v.h - insets.bottom / k + 0.5, `${w}x${h} ${n} leaves the window ${JSON.stringify(r)}`);
      for (const n of ['home', 'sound', 'title', 'about', 'story', 'studio', 'plaque0', 'plaque1', 'plaque2']) assert.ok(rects[n].w * k >= glassMin(w, h) - 0.5 && rects[n].h * k >= glassMin(w, h) - 0.5, `${w}x${h} ${n} is ${Math.round(rects[n].w * k)}x${Math.round(rects[n].h * k)}`);
      for (let i = 0; i < posters; i += 1) assert.ok(rects[`poster${i}`].w * k >= glassMin(w, h) - 0.5 && rects[`poster${i}`].h * k >= glassMin(w, h) - 0.5, `${w}x${h} poster ${i}`);
      const names = Object.keys(rects).filter((n) => !n.startsWith('board'));
      for (const a of names) for (const b of names) if (a < b) assert.ok(!overlap(rects[a], rects[b]), `${w}x${h}: ${a} covers ${b}`);
      for (const r of g.racks) assert.ok(r.fit >= 3, `${w}x${h}: a rack shows ${r.fit} sleeves`);
    }
  }
});
