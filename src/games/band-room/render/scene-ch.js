import { C, rectPts, circlePts, archPts, ellipsePts, shear, sector, knockAll, lightDots } from './plates.js';

/** Shared bits of the five chapter rooms. All coordinates are design units (landscape 1000 x 750, portrait 750 x 1000). */

const full = (pr) => { const v = pr.view; return { x: v.x0 - 24, y: v.y0 - 24, w: v.x1 - v.x0 + 48, h: v.y1 - v.y0 + 48 }; };
const band = (pr, y0, y1) => { const v = pr.view; return rectPts(v.x0 - 24, y0, v.x1 - v.x0 + 48, y1 - y0); };

/** A paper-white arched window with mustard sun halftone, ink frame and cross bars. */
function archWindow(pr, x, y, w, h, { fill = 'mustard', cov = 0.55, bars = true, sun = null } = {}) {
  const pts = archPts(x, y, w, h);
  knockAll(pr, pts);
  if (fill) pr[fill].dots(pts, { pitch: 7, cov: (px, py) => cov * (1 - (py - y) / (h * 1.3)) + 0.12 });
  if (sun) pr.mustard.fill(circlePts(sun.x, sun.y, sun.r, 40), { amp: 0.6 });
  if (bars) {
    pr.ink.line([[x + w / 2, y + 2], [x + w / 2, y + h]], 6);
    pr.ink.line([[x, y + h * 0.5], [x + w, y + h * 0.5]], 6);
    pr.ink.line([[x + 4, y + w * 0.5 + 4], [x + w - 4, y + w * 0.5 + 4]], 4);
  }
  pr.ink.line(pts.concat([pts[0]]), 7, { amp: 0.5 });
  return pts;
}

function beam(pr, x0, x1, yTop, yBot, dx, ink = 'mustard', k = 0.45) {
  const pts = [[x0, yTop], [x1, yTop], [x1 + dx, yBot], [x0 + dx, yBot]];
  pr[ink].dots(pts, { pitch: 8, cov: (x, y) => k * (1 - (y - yTop) / (yBot - yTop)) });
}

/** Floor boards in ink halftone with lines converging toward a vanishing point. */
function floorBoards(pr, y0, vx = 500, density = 0.3) {
  const v = pr.view; const pts = band(pr, y0, v.y1 + 24);
  pr.ink.dots(pts, { pitch: 7, cov: (x, y) => density * (0.7 + 0.5 * (y - y0) / (v.y1 - y0)) });
  for (let i = -8; i <= 8; i += 1) { const x = vx + i * 170; pr.ink.line([[vx + (x - vx) * 0.3, y0], [x, v.y1 + 24]], 1.6, { alpha: 0.5 }); }
  pr.ink.line([[v.x0 - 24, y0], [v.x1 + 24, y0]], 4);
}

function rug(pr, x, y, w, h, ink = 'magenta') {
  pr[ink].fill(rectPts(x, y, w, h), { amp: 1 });
  pr.ink.line(rectPts(x + 8, y + 8, w - 16, h - 16).concat([[x + 8, y + 8]]), 3);
  for (let i = 0; i < w / 14; i += 1) { knockAll(pr, rectPts(x + 4 + i * 14, y - 7, 5, 8), 0.2); knockAll(pr, rectPts(x + 4 + i * 14, y + h - 1, 5, 8), 0.2); }
  pr.ink.dots(rectPts(x + 14, y + 14, w - 28, h - 28), { pitch: 14, cov: () => 0.35, angle: 0 });
}

function stand(pr, x, y, s = 1) {
  pr.ink.line([[x, y + 70 * s], [x, y + 190 * s]], 4); pr.ink.line([[x - 40 * s, y + 215 * s], [x, y + 190 * s], [x + 40 * s, y + 215 * s]], 3);
  pr.ink.fill(shear(rectPts(x - 40 * s, y, 80 * s, 70 * s), 0.1, y + 70 * s), { amp: 0.5 });
  pr.mustard.fill(shear(rectPts(x - 34 * s, y + 6 * s, 68 * s, 52 * s), 0.1, y + 70 * s), { amp: 0.4, alpha: 0.9 });
  knockAll({ ink: pr.ink, teal: pr.teal, magenta: pr.magenta, mustard: pr.mustard }, shear(rectPts(x - 30 * s, y + 12 * s, 60 * s, 40 * s), 0.1, y + 70 * s), 0.2);
  for (let i = 0; i < 4; i += 1) pr.ink.line([[x - 24 * s + i * 2, y + (16 + i * 9) * s], [x + 22 * s + i * 2, y + (16 + i * 9) * s]], 1.5);
}

/** Keep the part of a polygon above a horizontal line (so a sunbeam stops at the floor line). */
function clipAbove(pts, ymax) {
  const out = [];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i]; const b = pts[(i + 1) % pts.length];
    const ain = a[1] <= ymax; const bin = b[1] <= ymax;
    if (ain) out.push(a);
    if (ain !== bin) { const t = (ymax - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, ymax]); }
  }
  return out;
}

/** Chapter 1: Saturday morning. A cream wall under a big printed sunburst, a teal wainscot, light spilling across the boards. */
export function ch1(pr, portrait) {
  const v = pr.view; const f = full(pr);
  const wallB = portrait ? 700 : 520; const wain = portrait ? 580 : 420; const floorY = portrait ? 640 : 520;
  const wins = portrait ? [[150, 60, 450, 420]] : [[80, 60, 180, 320], [410, 60, 180, 320], [740, 60, 180, 320]];
  const sun = portrait ? { x: 375, y: 300 } : { x: 500, y: 215 };
  // rays of a poster sun fan out over the wall in two inks: a pale mustard wash and magenta flecks
  const RAYS = 32; const R = 1100;
  for (let i = 0; i < RAYS; i += 2) {
    const a0 = (i / RAYS) * Math.PI * 2; const a1 = ((i + 1) / RAYS) * Math.PI * 2;
    const tri = clipAbove([[sun.x, sun.y], [sun.x + Math.cos(a0) * R, sun.y + Math.sin(a0) * R], [sun.x + Math.cos(a1) * R, sun.y + Math.sin(a1) * R]], wain);
    if (tri.length < 3) continue;
    pr.mustard.dots(tri, { pitch: 8, cov: (x, y) => 0.18 + 0.5 * Math.max(0, 1 - Math.hypot(x - sun.x, y - sun.y) / 620) });
  }
  pr.mustard.fill(circlePts(sun.x, sun.y, portrait ? 130 : 105, 60), { amp: 0.8 });
  pr.magenta.dots(circlePts(sun.x, sun.y, portrait ? 190 : 160, 70), { pitch: 9, cov: (x, y) => { const d = Math.hypot(x - sun.x, y - sun.y); return d > (portrait ? 140 : 112) ? 0.5 * (1 - (d - 112) / 70) : 0; } });
  // teal wainscot with a black rail
  pr.teal.fill(rectPts(f.x, wain, f.w, wallB - wain), { amp: 0.8, specks: false });
  pr.ink.line([[f.x, wain], [f.x + f.w, wain]], 6);
  pr.ink.dots(rectPts(f.x, wain + 6, f.w, wallB - wain - 6), { pitch: 8, cov: () => 0.14 });
  // arched windows full of morning: pale sky, a rising sun, black bars
  wins.forEach(([x, y, w, h], i) => {
    const pts = archPts(x, y, w, h); knockAll(pr, pts);
    pr.teal.dots(pts, { pitch: 7, cov: (px, py) => 0.34 * (1 - (py - y) / h) + 0.04 });
    if (i === Math.floor(wins.length / 2)) { const cx = x + w / 2; const cy = y + h * 0.62; pr.mustard.fill(circlePts(cx, cy, w * 0.36, 40), { amp: 0.5 }); pr.magenta.dots(circlePts(cx, cy, w * 0.36, 40), { pitch: 6, cov: (px, py) => 0.35 * Math.max(0, (py - cy) / (w * 0.36)) }); }
    pr.ink.line([[x + w / 2, y + 2], [x + w / 2, y + h]], 6); pr.ink.line([[x, y + h * 0.5], [x + w, y + h * 0.5]], 6);
    pr.ink.line(pts.concat([pts[0]]), 7, { amp: 0.5 });
  });
  floorBoards(pr, floorY, 500);
  // the light that spills through each window lands on the floor as a parallelogram
  const lean = portrait ? 240 : 170;
  wins.forEach(([x, y, w, h], i) => {
    const top = wallB + 8; const bot = portrait ? 980 : 745; const x0 = x + 14 + lean * 0.35; const x1 = x + w - 14 + lean * 0.35;
    pr.mustard.fill([[x0, top], [x1, top], [x1 + lean, bot], [x0 + lean, bot]], { amp: 0.4, alpha: 0.62, specks: false });
    if (i === 1 || wins.length === 1) pr.mustard.dots([[x0 - 30, top], [x1 + 30, top], [x1 + lean + 40, bot], [x0 + lean - 40, bot]], { pitch: 9, cov: () => 0.3 });
  });
  if (portrait) { rug(pr, 100, 730, 550, 190); stand(pr, 70, 560, 1); stand(pr, 690, 590, 0.9); } else { rug(pr, 180, 580, 640, 150); stand(pr, 130, 350, 1.15); stand(pr, 880, 365, 1.05); }
  // foreground chair back, cropped at the bottom left
  pr.ink.fill(portrait ? [[v.x0 - 30, 880], [60, 860], [90, 760], [v.x0 - 30, 770]] : [[v.x0 - 30, 760], [150, 745], [170, 610], [v.x0 - 30, 600]], { amp: 0.7 });
  pr.ink.fill(rectPts(v.x0 - 30, v.y1 - 30, 260, 70), { amp: 0.3 });
}

export function ch2(pr, portrait) {
  const v = pr.view; const f = full(pr);
  // midnight wall: teal and magenta printed together
  const wall = rectPts(f.x, f.y, f.w, (portrait ? 780 : 500) - f.y);
  pr.teal.fill(wall, { amp: 0.8 }); pr.magenta.fill(wall, { amp: 0.8, specks: false });
  const wins = portrait ? [[220, 70, 300, 420]] : [[300, 70, 150, 300], [560, 70, 150, 300]];
  for (const [x, y, w, h] of wins) {
    const pts = archPts(x, y, w, h); knockAll(pr, pts);
    pr.teal.dots(pts, { pitch: 7, cov: (px, py) => 0.35 + 0.35 * ((py - y) / h) });
    for (let i = 0; i < w / 9; i += 1) pr.teal.line([[x + 6 + i * 9, y + 20 + (i * 37) % 60], [x + 2 + i * 9, y + h - ((i * 53) % 90)]], 1.8, { alpha: 0.9 });
    pr.ink.line([[x + w / 2, y], [x + w / 2, y + h]], 6); pr.ink.line([[x, y + h * 0.55], [x + w, y + h * 0.55]], 6);
    pr.ink.line(pts.concat([pts[0]]), 7);
  }
  // curtain
  const curt = rectPts(f.x, f.y, (portrait ? 120 : 150) - f.x, (portrait ? 800 : 540) - f.y);
  knockAll({ teal: pr.teal, ink: pr.ink }, curt, 0.8); pr.magenta.fill(curt, { amp: 1 });
  for (let i = 0; i < 6; i += 1) { const x = (portrait ? 18 : 24) + i * 22; pr.ink.line([[x, f.y], [x - 4, portrait ? 800 : 540]], 3, { alpha: 0.35 }); }
  pr.ink.dots(curt, { pitch: 7, cov: (x) => 0.18 + 0.1 * Math.sin(x / 11) });
  const fy = portrait ? 780 : 500;
  // floor, puddle, bucket
  pr.ink.fill(band(pr, fy, v.y1 + 24), { amp: 0.7 });
  for (let i = 1; i < 9; i += 1) { const y = fy + Math.pow(i / 9, 1.5) * (v.y1 - fy + 20); pr.ink.knock([[f.x, y], [f.x + f.w, y], [f.x + f.w, y + 1.6], [f.x, y + 1.6]], { amp: 0.4 }); }
  pr.mustard.dots(band(pr, fy, v.y1 + 24), { pitch: 7, cov: (x, y) => 0.12 + 0.1 * ((y - fy) / 200), color: C.paper });
  for (let i = 0; i < 6; i += 1) pr.ink.line([[v.x0, fy + 20 + i * 38], [v.x1, fy + 20 + i * 38]], 1.2, { alpha: 0 });
  const px = portrait ? 220 : 380; const py = portrait ? 880 : 610;
  knockAll(pr, ellipsePts(px + 150, py + 30, 160, 28), 0.8); pr.teal.fill(ellipsePts(px + 150, py + 30, 160, 28), { amp: 0.8 });
  pr.mustard.dots(ellipsePts(px + 150, py + 30, 90, 18), { pitch: 5, cov: () => 0.5 });
  const bx = portrait ? 580 : 860; const by = portrait ? 860 : 560;
  const bucket = [[bx, by], [bx + 70, by], [bx + 58, by + 80], [bx + 12, by + 80]]; knockAll({ teal: pr.teal, magenta: pr.magenta, ink: pr.ink }, bucket, 0.4); pr.mustard.fill(bucket, { amp: 0.5 });
  pr.ink.line([[bx, by], [bx + 70, by]], 5); pr.ink.line([[bx + 12, by + 80], [bx + 58, by + 80]], 4);
  pr.ink.fill(rectPts(v.x0 - 24, v.y1 - 56, v.x1 - v.x0 + 48, 80), { amp: 0.5 });
  // stage edge: a mustard rail
  pr.mustard.fill(rectPts(v.x0 - 24, v.y1 - 66, v.x1 - v.x0 + 48, 10), { amp: 0.4, alpha: 0.9 });
  // lamps
  const lamps = portrait ? [[150, 150], [600, 150]] : [[250, 110], [750, 110]];
  for (const [x, y] of lamps) {
    pr.ink.line([[x, f.y], [x, y - 40]], 3);
    const glow = circlePts(x, y, 200, 80); const gc = (px, py) => 0.85 * Math.pow(Math.max(0, 1 - Math.hypot(px - x, py - y) / 200), 1.4);
    lightDots(pr, glow, { pitch: 7, cov: gc }, ['teal', 'magenta']); pr.mustard.dots(glow, { pitch: 7, cov: (px, py) => gc(px, py) * 0.9 });
    const spill = [[x - 60, fy - 2], [x + 60, fy - 2], [x + 150, v.y1 + 24], [x - 150, v.y1 + 24]];
    lightDots(pr, spill, { pitch: 7, cov: (px, py) => 0.35 * (1 - (py - fy) / (v.y1 - fy)) }, ['teal', 'magenta', 'ink']); pr.mustard.dots(spill, { pitch: 7, cov: (px, py) => 0.3 * (1 - (py - fy) / (v.y1 - fy)) });
    pr.mustard.fill(circlePts(x, y, 40, 40), { amp: 0.5 });
    knockAll({ ink: pr.ink, teal: pr.teal, magenta: pr.magenta }, circlePts(x, y, 30, 36), 0.3);
    pr.ink.fill([[x - 28, y - 44], [x + 28, y - 44], [x + 14, y - 30], [x - 14, y - 30]], { amp: 0.4 });
  }
}

export function ch3(pr, portrait) {
  const v = pr.view; const f = full(pr);
  const horizon = portrait ? 400 : 330; const sunx = portrait ? 540 : 760; const suny = portrait ? 330 : 270;
  pr.mustard.fill(rectPts(f.x, f.y, f.w, horizon + 40 - f.y), { amp: 0.8 });
  pr.magenta.dots(rectPts(f.x, horizon - 190, f.w, 230), { pitch: 7, cov: (x, y) => Math.max(0, (y - (horizon - 190)) / 230) * 0.85 });
  pr.magenta.fill(circlePts(sunx, suny, portrait ? 150 : 190, 120), { amp: 1.2 });
  pr.mustard.dots(sector(sunx, suny, portrait ? 190 : 230, -2.6, -0.5), { pitch: 8, cov: () => 0.0 });
  // roofs
  const roof = [[f.x, horizon + 60], [f.x, horizon - 4], [120, horizon - 4], [120, horizon - 40], [180, horizon - 70], [240, horizon - 40], [240, horizon + 10], [380, horizon + 10], [380, horizon - 20], [450, horizon - 20], [450, horizon + 10], [600, horizon + 10], [600, horizon - 48], [640, horizon - 48], [640, horizon - 90], [660, horizon - 90], [660, horizon - 48], [700, horizon - 48], [700, horizon + 10], [880, horizon + 10], [880, horizon - 30], [940, horizon - 60], [1000, horizon - 30], [1040, horizon - 30], [1040, horizon + 60]];
  pr.ink.fill(roof, { amp: 0.7 });
  // wall of bricks
  const wy = portrait ? 470 : 380; const wh = portrait ? 240 : 200;
  const wall = band(pr, wy, wy + wh);
  pr.teal.fill(wall, { amp: 0.8 });
  for (let r = 0; r < wh / 24; r += 1) { pr.ink.line([[f.x, wy + r * 24 + 24], [f.x + f.w, wy + r * 24 + 24]], 1.4, { alpha: 0.28 }); for (let c = 0; c < f.w / 56 + 1; c += 1) { const x = f.x + c * 56 + (r % 2 ? 28 : 0); pr.ink.line([[x, wy + r * 24], [x, wy + r * 24 + 24]], 1.4, { alpha: 0.28 }); } }
  const posters = portrait ? [[110, 500, 130, 170], [500, 510, 150, 150]] : [[160, 410, 120, 150], [600, 400, 150, 140]];
  posters.forEach(([x, y, w, h], i) => { knockAll(pr, rectPts(x, y, w, h)); pr.ink.line(rectPts(x, y, w, h).concat([[x, y]]), 4); pr[['magenta', 'mustard'][i]].fill(circlePts(x + w / 2, y + h * 0.4, w * 0.28, 40), { amp: 0.5 }); pr.ink.fill(rectPts(x + 12, y + h - 36, w - 24, 8), { amp: 0.3 }); pr.ink.fill(rectPts(x + 24, y + h - 20, w - 48, 6), { amp: 0.3 }); });
  // clothesline with pennants
  const ly = portrait ? 110 : 130; const sag = (x) => ly + 24 * Math.sin((x / 1000) * Math.PI);
  pr.ink.line(Array.from({ length: 21 }, (_, i) => { const x = f.x + (f.w * i) / 20; return [x, sag(x)]; }), 2.4);
  for (let i = 0; i < 18; i += 1) { const x = f.x + 20 + i * (f.w / 18); const y = sag(x); pr[['teal', 'mustard', 'magenta'][i % 3]].fill([[x, y], [x + 40, y], [x + 20, y + 52]], { amp: 0.5 }); pr.ink.line([[x, y], [x + 40, y], [x + 20, y + 52], [x, y]], 2.2, { amp: 0.3 }); }
  // steps
  const sy = portrait ? 730 : 540; const sh = (v.y1 + 24) - sy;
  for (let i = 0; i < 4; i += 1) {
    const x0 = portrait ? 60 + i * 60 : 100 + i * 90; const y0 = sy + i * (sh / 4.2); const hh = v.y1 + 24 - y0;
    pr.ink.fill(rectPts(x0 - (portrait ? 70 : 0), y0, v.x1 + 24 - x0 + (portrait ? 70 : 0), hh), { amp: 0.6 });
    pr.ink.dots(rectPts(x0, y0 + 14, v.x1 + 24 - x0, hh - 14), { pitch: 7, cov: () => 0.22, color: C.paper });
    pr.mustard.fill(rectPts(x0 - (portrait ? 70 : 0), y0 - 6, v.x1 + 24 - x0 + (portrait ? 70 : 0), 12), { amp: 0.5 });
  }
  // long shadows to the left, low sun at the right
  pr.ink.dots(shear(rectPts(sunx - 500, wy + wh - 20, 380, 24), -1.2, wy + wh), { pitch: 6, cov: () => 0.3 });
}

export function ch4(pr, portrait) {
  const v = pr.view; const f = full(pr);
  // ceiling and lamps
  pr.ink.fill(rectPts(f.x, f.y, f.w, 94 - f.y), { amp: 0.6 });
  for (let i = 0; i < (portrait ? 4 : 5); i += 1) { const x = (portrait ? 90 + i * 190 : 100 + i * 200); pr.mustard.dots(circlePts(x, 70, 110, 50), { pitch: 7, cov: (px, py) => 0.5 * Math.pow(Math.max(0, 1 - Math.hypot(px - x, (py - 70) * 0.7) / 110), 1.3) }); pr.mustard.fill(circlePts(x, 62, 18, 24), { amp: 0.3 }); knockAll({ ink: pr.ink }, circlePts(x, 62, 14, 20), 0.2); }
  // tram wall teal
  pr.teal.fill(rectPts(f.x, 94, f.w, (portrait ? 590 : 440) - 94), { amp: 0.8 });
  const wins = portrait ? [[70, 110, 290, 420], [390, 110, 290, 420]] : [[60, 110, 280, 330], [360, 110, 280, 330], [660, 110, 280, 330]];
  for (const [x, y, w, h] of wins) {
    const pts = rectPts(x, y, w, h); knockAll(pr, pts);
    pr.teal.fill(pts, { amp: 0.3, specks: false }); pr.magenta.fill(pts, { amp: 0.3, specks: false });
    pr.teal.dots(pts, { pitch: 8, cov: (px, py) => 0.4 * (py - y) / h, color: C.paper });
    // snow: knocked-out cream dots
    for (let i = 0; i < 46; i += 1) { const sx = x + 10 + ((i * 97) % (w - 20)); const sy = y + 10 + ((i * 61) % (h - 20)); knockAll({ teal: pr.teal, magenta: pr.magenta }, circlePts(sx, sy, 1.6 + (i % 3), 10), 0.1); }
    pr.mustard.fill(circlePts(x + w * 0.8, y + h * 0.35, 16, 20), { amp: 0.3 });
    pr.ink.line(pts.concat([pts[0]]), 9, { amp: 0.4 }); pr.ink.line([[x + w / 2, y], [x + w / 2, y + h]], 6);
  }
  // bench, floor, rail
  const by = portrait ? 590 : 430; const bh = portrait ? 190 : 140;
  pr.magenta.fill(rectPts(f.x, by, f.w, bh), { amp: 1 });
  for (let i = 0; i < 9; i += 1) { const x = f.x + 40 + i * (f.w / 8.4); for (let k = 0; k < 2; k += 1) pr.ink.fill(circlePts(x, by + 34 + k * 40, 5, 14), { amp: 0 }); }
  pr.ink.line([[f.x, by + 12], [f.x + f.w, by + 12]], 3);
  pr.ink.dots(rectPts(f.x, by + bh - 40, f.w, 40), { pitch: 7, cov: () => 0.3 });
  pr.ink.fill(band(pr, by + bh, v.y1 + 24), { amp: 0.5 });
  pr.ink.dots(band(pr, by + bh, v.y1 + 24), { pitch: 7, cov: () => 0.0 });
  for (let i = 0; i < 18; i += 1) { const x = f.x + i * 70; pr.mustard.fill(rectPts(x, by + bh + 18, 38, 5), { amp: 0.2, alpha: 0.85 }); }
  // a grab rail along the ceiling, and leather straps with mustard grips hanging between the windows
  pr.mustard.fill(rectPts(f.x, 100, f.w, 9), { amp: 0.3 }); pr.ink.line([[f.x, 100], [f.x + f.w, 100]], 3); pr.ink.line([[f.x, 109], [f.x + f.w, 109]], 3);
  const strapX = portrait ? [230, 520] : [350, 650, 205, 810];
  strapX.forEach((x, i) => {
    const len = 118 + (i % 2) * 34;
    pr.magenta.fill(rectPts(x - 9, 109, 18, len), { amp: 0.2 }); pr.ink.line(rectPts(x - 9, 109, 18, len).concat([[x - 9, 109]]), 3);
    pr.mustard.fill(circlePts(x, 109 + len + 22, 25, 28), { amp: 0.25 }); knockAll(pr, circlePts(x, 109 + len + 22, 13, 20), 0.2);
    pr.ink.line(circlePts(x, 109 + len + 22, 25, 28).concat([[x + 25, 109 + len + 22]]), 3.4); pr.ink.line(circlePts(x, 109 + len + 22, 13, 20).concat([[x + 13, 109 + len + 22]]), 3);
  });
  pr.mustard.fill(rectPts(110, 70, 18, v.y1 + 20 - 70), { amp: 0.4 });
  pr.ink.line([[128, 78], [128, v.y1]], 2, { alpha: 0.5 });
}

export function ch5(pr, portrait) {
  const v = pr.view; const f = full(pr);
  const wallH = portrait ? 700 : 540;
  pr.mustard.fill(rectPts(f.x, f.y, f.w, wallH - f.y), { amp: 0.8 });
  pr.magenta.dots(rectPts(f.x, f.y, f.w, 200 - f.y), { pitch: 9, cov: (x, y) => 0.12 * (1 - (y - f.y) / (200 - f.y)) });
  const wins = portrait ? [[110, 70, 230, 330], [410, 70, 230, 330]] : [[270, 60, 180, 300], [520, 60, 180, 300], [770, 60, 180, 300]];
  for (const [x, y, w, h] of wins) {
    const pts = archPts(x, y, w, h); knockAll(pr, pts);
    pr.teal.fill(pts, { amp: 0.3, specks: false }); pr.magenta.fill(pts, { amp: 0.3, specks: false });
    for (let i = 0; i < 40; i += 1) { const sx = x + 10 + ((i * 83) % (w - 20)); const sy = y + 10 + ((i * 59) % (h - 20)); knockAll({ teal: pr.teal, magenta: pr.magenta }, circlePts(sx, sy, 1.8 + (i % 3), 10), 0.1); }
    pr.ink.line(pts.concat([pts[0]]), 7); pr.ink.line([[x + w / 2, y], [x + w / 2, y + h]], 5); pr.ink.line([[x, y + h * 0.58], [x + w, y + h * 0.58]], 5);
    // curtains
    pr.teal.fill([[x - 40, y - 20], [x + 10, y - 20], [x + 26, y + h + 30], [x - 40, y + h + 30]], { amp: 0.8 });
    pr.teal.fill([[x + w + 40, y - 20], [x + w - 10, y - 20], [x + w - 26, y + h + 30], [x + w + 40, y + h + 30]], { amp: 0.8 });
    pr.ink.dots([[x - 40, y - 20], [x + 10, y - 20], [x + 26, y + h + 30], [x - 40, y + h + 30]], { pitch: 7, cov: () => 0.2 });
  }
  // floor lamps
  const lamps = portrait ? [[40, 560], [715, 560]] : [[225, 380], [935, 380]];
  for (const [x, y] of lamps) { pr.mustard.dots(circlePts(x, y - 40, 150, 70), { pitch: 7, cov: (px, py) => 0.6 * Math.pow(Math.max(0, 1 - Math.hypot(px - x, py - y + 40) / 150), 1.5), color: C.mustard }); pr.ink.line([[x, y + 20], [x, y + 190]], 5); pr.ink.fill(circlePts(x, y + 196, 20, 24), { amp: 0.3 }); pr.mustard.fill([[x - 36, y], [x + 36, y], [x + 22, y - 54], [x - 22, y - 54]], { amp: 0.4 }); pr.ink.line([[x - 36, y], [x + 36, y], [x + 22, y - 54], [x - 22, y - 54], [x - 36, y]], 3, { amp: 0.3 }); }
  // floor: teal halftone with a mustard rug
  pr.teal.fill(band(pr, wallH, v.y1 + 24), { amp: 0.7, specks: false });
  pr.ink.dots(band(pr, wallH + 6, v.y1 + 24), { pitch: 7, cov: (x, y) => 0.18 + 0.25 * ((y - wallH) / 220) });
  for (let i = 1; i < 7; i += 1) { const y = wallH + Math.pow(i / 7, 1.4) * (v.y1 - wallH + 20); pr.ink.line([[f.x, y], [f.x + f.w, y]], 1.5, { alpha: 0.4 }); }
  pr.ink.line([[f.x, wallH], [f.x + f.w, wallH]], 4);
  rug(pr, portrait ? 80 : 300, portrait ? 820 : 640, portrait ? 600 : 560, portrait ? 130 : 100, 'mustard');
  // bunting for the evening: a string of flags across the wall
  { const y0 = portrait ? 40 : 34; const n = portrait ? 9 : 13; const x0 = f.x + 10; const dx = (f.w - 20) / n; const inks = ['magenta', 'teal', 'cream', 'magenta', 'teal'];
    pr.ink.line(Array.from({ length: n * 4 + 1 }, (_, i) => [x0 + (i * dx) / 4, y0 + Math.sin((i / (n * 4)) * Math.PI * n) * -6 + 8]), 2.4);
    for (let i = 0; i < n; i += 1) { const xa = x0 + i * dx + 6; const k = inks[i % inks.length]; const tri = [[xa, y0 + 8], [xa + dx - 12, y0 + 8], [xa + (dx - 12) / 2, y0 + 8 + 40]]; if (k === 'cream') { pr.ink.fill(tri, { amp: 0.2 }); knockAll(pr, [[xa + 4, y0 + 12], [xa + dx - 16, y0 + 12], [xa + (dx - 12) / 2, y0 + 8 + 30]], 0.2); } else pr[k].fill(tri, { amp: 0.3 }); pr.ink.line(tri.concat([tri[0]]), 2.2); } }
  // upright piano on the left
  const px = portrait ? 10 : 20; const py = portrait ? 520 : 330; const pw = portrait ? 220 : 240; const ph = portrait ? 180 : 250;
  pr.ink.fill(rectPts(px, py, pw, ph), { amp: 0.6 });
  pr.ink.fill(rectPts(px - 8, py - 16, pw + 16, 24), { amp: 0.4 });
  knockAll(pr, rectPts(px + 14, py + ph * 0.35, pw - 28, 36), 0.3);
  for (let i = 0; i < 12; i += 1) { pr.ink.line([[px + 14 + i * ((pw - 28) / 12), py + ph * 0.35], [px + 14 + i * ((pw - 28) / 12), py + ph * 0.35 + 36]], 1.4); }
  for (let i = 0; i < 8; i += 1) pr.ink.fill(rectPts(px + 22 + i * ((pw - 28) / 11) * 1.0 + (i > 2 ? 22 : 0), py + ph * 0.35, 8, 22), { amp: 0.1 });
  // a wood sheen, a lace runner on the lid, a music desk with a printed sheet, two candles
  pr.ink.dots(rectPts(px + 6, py + 4, pw - 12, ph - 8), { pitch: 8, cov: (x, y) => 0.2 * (1 - (y - py) / ph), color: C.paper });
  for (let i = 0; i < 6; i += 1) pr.ink.line([[px + 24 + i * 34, py + 8], [px + 24 + i * 34, py + ph * 0.3]], 1.6, { alpha: 0.5 });
  knockAll(pr, rectPts(px + 24, py - 12, pw - 48, 18), 0.2); pr.magenta.fill(rectPts(px + 24, py - 12, pw - 48, 18), { amp: 0.2, alpha: 0.85 }); pr.ink.line(rectPts(px + 24, py - 12, pw - 48, 18).concat([[px + 24, py - 12]]), 2.4);
  const dx0 = px + pw * 0.3; const dy0 = py + 20;
  knockAll(pr, rectPts(dx0, dy0, pw * 0.4, 56), 0.2); pr.ink.line(rectPts(dx0, dy0, pw * 0.4, 56).concat([[dx0, dy0]]), 3);
  for (let i = 0; i < 4; i += 1) pr.ink.line([[dx0 + 8, dy0 + 10 + i * 9], [dx0 + pw * 0.4 - 8, dy0 + 10 + i * 9]], 1.3);
  for (let i = 0; i < 5; i += 1) pr.ink.fill(ellipsePts(dx0 + 20 + i * 18, dy0 + 40 - (i % 3) * 9, 5, 4, 12), { amp: 0 });
  for (const cx of [px + 36, px + pw - 36]) { pr.mustard.fill(rectPts(cx - 6, py - 38, 12, 24), { amp: 0.2 }); pr.ink.line(rectPts(cx - 6, py - 38, 12, 24).concat([[cx - 6, py - 38]]), 2.4); pr.mustard.fill(circlePts(cx, py - 48, 8, 14), { amp: 0.2 }); pr.ink.line(circlePts(cx, py - 48, 8, 14).concat([[cx + 8, py - 48]]), 2); }
  // armchairs (magenta) with listeners as ink silhouettes
  const chairs = portrait ? [[300, 800, 130, 160], [470, 810, 140, 150]] : [[450, 450, 160, 180], [640, 460, 160, 170]];
  for (const [x, y, w, h] of chairs) {
    pr.magenta.fill([[x, y + h], [x, y + 30], [x + 14, y], [x + w - 14, y], [x + w, y + 30], [x + w, y + h]], { amp: 1 });
    pr.ink.line([[x, y + h], [x, y + 30], [x + 14, y], [x + w - 14, y], [x + w, y + 30], [x + w, y + h]], 3.4, { amp: 0.4 });
    pr.ink.fill(rectPts(x - 10, y + h * 0.55, 26, h * 0.45), { amp: 0.5 }); pr.ink.fill(rectPts(x + w - 16, y + h * 0.55, 26, h * 0.45), { amp: 0.5 });
  }
}

void rectPts;
