import { C, rectPts, circlePts, archPts, ellipsePts, shear, move, rot, sector, bbox, all, knockAll } from './plates.js';

/** Band shapes: the printed sign of each sound, as point lists around (cx, cy) in a box of size s. */
export function shapePts(kind, cx, cy, s) {
  const h = s / 2;
  switch (kind) {
    case 'square': return rectPts(cx - h, cy - h, s, s);
    case 'circle': return circlePts(cx, cy, h);
    case 'arch': return [[cx - h, cy + h * 0.7], ...circlePts(cx, cy + h * 0.7, h, 40, Math.PI, Math.PI * 2), [cx + h, cy + h * 0.7]];
    case 'diamond': return [[cx, cy - h * 1.15], [cx + h * 0.62, cy], [cx, cy + h * 1.15], [cx - h * 0.62, cy]];
    case 'pill': return [[cx - h, cy - h * 0.5], ...circlePts(cx + h - h * 0.5, cy, h * 0.5, 16, -Math.PI / 2, Math.PI / 2), ...circlePts(cx - h + h * 0.5, cy, h * 0.5, 16, Math.PI / 2, Math.PI * 1.5)];
    default: return circlePts(cx, cy, h);
  }
}

/** The vinyl: mustard disc with grooves. The turning label is a separate layer. */
function vinyl(pr, cx, cy, r, { grooves = true } = {}) {
  pr.mustard.fill(circlePts(cx, cy, r, 160), { amp: 1.2 });
  if (grooves) {
    for (let k = r * 0.34; k < r - 6; k += 9) pr.ink.line(circlePts(cx, cy, k, Math.max(48, Math.round(k * 0.7))).concat([circlePts(cx, cy, k, 8)[0]]), 1.05, { alpha: 0.32, amp: 0.25 });
    // a bright sector of light across the grooves: knocked out of the ink rings
  }
  // sheen: two paper-coloured wedges on the vinyl
  const wedge = (a0, a1) => sector(cx, cy, r - 3, a0, a1);
  pr.mustard.dots(wedge(-0.95, -0.62), { pitch: 6, cov: () => 0.3, color: C.paper });
  pr.mustard.dots(wedge(2.19, 2.52), { pitch: 6, cov: () => 0.3, color: C.paper });
}

/** Rhythm shapes in a row: the graphic sound of a bar. */
function rhythmRow(pr, x, y, step, size, kinds) {
  const inks = ['magenta', 'teal', 'mustard'];
  kinds.forEach((k, i) => {
    if (!k) return;
    const pts = shapePts(k[0], x + i * step, y, size * (k[2] || 1));
    const ink = k[1] || inks[i % 3];
    pr[ink].fill(pts);
    if (i % 2 === 0) pr.ink.line(pts.concat([pts[0]]), 2.2, { amp: 0.4 });
  });
}

/** S1: the cover. Landscape design 1000 x 750, portrait 750 x 1000. */
export function title(pr, portrait) {
  const v = pr.view;
  if (!portrait) {
    // blocks
    pr.magenta.fill(rectPts(560, 400, 460, 360), { amp: 1 });
    pr.teal.fill(rectPts(v.x0 - 20, v.y0 - 20, 350 - v.x0 + 20, 800 + 40 - v.y0), { amp: 0.8 });
    pr.teal.fill(rectPts(v.x0 - 20, v.y0 - 20, 690 - v.x0 + 20, 290 - v.y0 + 20), { amp: 0.8 });
    // halftone fade of the top band into the paper
    pr.teal.dots(rectPts(690, v.y0, 120, 290 - v.y0), { pitch: 8, cov: (x) => 1 - (x - 690) / 120 });
    vinyl(pr, 640, 365, 300);
    // light cone from the top right
    const cone = [[1010, -20], [1010, 90], [470, 640], [820, 640]];
    pr.mustard.dots(cone, { pitch: 8, cov: (x, y) => 0.5 * Math.max(0, 1 - Math.hypot(x - 1000, y) / 780) * (y > 460 ? 0.5 : 1) });
    // graphic sounds across the sky
    rhythmRow(pr, 735, 70, 62, 44, [['square', 'magenta'], ['circle', 'ink', 0.8], ['arch', 'mustard'], ['diamond', 'teal'], ['pill', 'magenta', 1.1], ['square', 'ink', 0.7]]);
    // a staircase of blocks stepping up the right edge
    for (let i = 0; i < 6; i += 1) pr[['teal', 'mustard', 'magenta'][i % 3]].fill(rectPts(930 + i * 14 - i * 6, 160 + i * 42, 70, 36), { amp: 0.7 });
    pr.ink.fill(rectPts(v.x0 - 10, 645, 6, 6), { amp: 0 });
    // a record sleeve edge shadow: ink parallelogram under the disc, away from the light
    pr.ink.dots(shear(rectPts(350, 640, 560, 26), -1.2, 640), { pitch: 6, cov: () => 0.3 });
  } else {
    pr.magenta.fill(rectPts(200, 640, 600, 400), { amp: 1 });
    pr.teal.fill(rectPts(v.x0 - 20, v.y0 - 20, 800 - v.x0, 500 - v.y0 + 20), { amp: 0.8 });
    pr.teal.dots(rectPts(v.x0 - 20, 500, 800 - v.x0, 70), { pitch: 8, cov: (x, y) => 1 - (y - 500) / 70 });
    vinyl(pr, 440, 575, 330);
    const cone = [[800, -20], [800, 80], [200, 700], [600, 760]];
    pr.mustard.dots(cone, { pitch: 8, cov: (x, y) => 0.5 * Math.max(0, 1 - Math.hypot(x - 760, y) / 900) * (y > 560 ? 0.4 : 1) });
    rhythmRow(pr, 80, 580, 74, 48, [['square', 'magenta'], ['circle', 'ink', 0.8], ['arch', 'mustard'], ['diamond', 'teal'], ['pill', 'magenta', 1.1]]);
    for (let i = 0; i < 5; i += 1) pr[['mustard', 'magenta', 'teal'][i % 3]].fill(rectPts(690 + i * 12, 240 + i * 46, 80, 38), { amp: 0.7 });
  }
}

/** The black floor wedge that crops the friends, as an SVG path in design units. */
export function floorPath(portrait, view) {
  if (!portrait) return `M${view.x0 - 20} 676L${view.x1 + 20} 626L${view.x1 + 20} ${view.y1 + 20}L${view.x0 - 20} ${view.y1 + 20}Z`;
  return `M${view.x0 - 20} 826L${view.x1 + 20} 790L${view.x1 + 20} ${view.y1 + 20}L${view.x0 - 20} ${view.y1 + 20}Z`;
}
export { all, knockAll, ellipsePts, archPts, move, rot, bbox };
