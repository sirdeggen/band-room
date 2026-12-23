import { C, rectPts, circlePts, shear, sector, knockAll, lightDots } from './plates.js';

const full = (pr) => { const v = pr.view; return { x: v.x0 - 24, y: v.y0 - 24, w: v.x1 - v.x0 + 48, h: v.y1 - v.y0 + 48 }; };

/** S7: the shelf wall: teal slats, three ink shelves with a mustard front edge, a table. Records are DOM on top. */
export function hub(pr, portrait) {
  const v = pr.view; const f = full(pr);
  pr.teal.fill(rectPts(f.x, f.y, f.w, f.h), { amp: 0.6, specks: true });
  for (let x = f.x; x < f.x + f.w; x += 46) { pr.ink.line([[x, f.y], [x, f.y + f.h]], 2.4, { alpha: 0.35 }); pr.ink.dots(rectPts(x + 4, f.y, 14, f.h), { pitch: 7, cov: () => 0.1 }); }
  const ys = portrait ? [250, 400, 550] : [260, 410, 560]; const x0 = portrait ? 30 : 34; const w = portrait ? 690 : 650;
  ys.forEach((y) => {
    pr.ink.fill(rectPts(x0, y, w, 16), { amp: 0.5 }); pr.mustard.fill(rectPts(x0, y, w, 7), { amp: 0.4 });
    pr.ink.dots(shear(rectPts(x0 + 10, y + 16, w - 20, 22), -1, y), { pitch: 6, cov: () => 0.3 });
  });
  // a lamp glows once the whole story is finished (drawn dim by default)
  const lampX = portrait ? 640 : 900; const lampY = portrait ? 120 : 110;
  pr.ink.line([[lampX, f.y], [lampX, lampY - 30]], 3);
  pr.mustard.fill(circlePts(lampX, lampY, 28, 36), { amp: 0.4 });
  // the table
  const ty = portrait ? 800 : 640;
  pr.ink.fill(rectPts(f.x, ty, f.w, v.y1 + 24 - ty), { amp: 0.6 });
  pr.magenta.fill(rectPts(f.x, ty + 6, f.w, 18), { amp: 0.5 });
  pr.ink.dots(rectPts(f.x, ty + 24, f.w, 80), { pitch: 7, cov: () => 0.2, color: C.paper });
}

/** S11: the studio: a teal wall, a mustard sunburst, a long magenta cloth table. */
export function studio(pr, portrait) {
  const v = pr.view; const f = full(pr);
  pr.teal.fill(rectPts(f.x, f.y, f.w, f.h), { amp: 0.6 });
  const cx = portrait ? 375 : 500; const cy = portrait ? 520 : 330;
  for (let i = 0; i < 24; i += 1) {
    const a0 = (i / 24) * Math.PI * 2; const a1 = a0 + Math.PI / 24;
    if (i % 2) continue;
    pr.mustard.fill([[cx, cy], [cx + Math.cos(a0) * 1400, cy + Math.sin(a0) * 1400], [cx + Math.cos(a1) * 1400, cy + Math.sin(a1) * 1400]], { amp: 0.6, alpha: 1, specks: false });
  }
  pr.mustard.fill(circlePts(cx, cy, 120, 80), { amp: 0.8 });
  pr.ink.dots(circlePts(cx, cy, 300, 90), { pitch: 8, cov: (x, y) => 0.18 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / 300) });
  // cloth table
  const ty = portrait ? 700 : 520;
  const cloth = [[f.x, ty], [f.x + f.w, ty - 24], [f.x + f.w, v.y1 + 24], [f.x, v.y1 + 24]];
  knockAll({ teal: pr.teal, mustard: pr.mustard }, cloth, 0.8); pr.magenta.fill(cloth, { amp: 1 });
  for (let i = 0; i < 12; i += 1) { const x = f.x + i * (f.w / 11); pr.ink.line([[x, ty - 4 + i * -2], [x + 30, v.y1 + 24]], 2, { alpha: 0.3 }); }
  pr.ink.line([[f.x, ty], [f.x + f.w, ty - 24]], 5);
}
void sector; void lightDots;
