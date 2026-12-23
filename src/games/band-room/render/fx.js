import { cover } from '../layout.js';
import { rng } from './plates.js';

/**
 * The room's weather: dust in the morning, rain on the glass, leaves on the wind, snow past the
 * tram windows and the sunroom's. One small canvas above the scene, drawn in normal blend. It
 * stops when the page is hidden, and with reduced motion it draws one still frame.
 */
const WINDOWS = {
  ch2: { land: [[300, 70, 150, 300], [560, 70, 150, 300]], port: [[220, 70, 300, 420]] },
  ch4: { land: [[60, 110, 280, 330], [360, 110, 280, 330], [660, 110, 280, 330]], port: [[70, 110, 290, 420], [390, 110, 290, 420]] },
  ch5: { land: [[270, 60, 180, 300], [520, 60, 180, 300], [770, 60, 180, 300]], port: [[110, 70, 230, 330], [410, 70, 230, 330]] },
};
const LEAF = ['#EFAE1F', '#DF1F78', '#0C8087'];

export function mountFx(host, room, getView, { calm = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas'; canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let raf = 0; let dead = false; let last = 0; let t = 0; let parts = []; let view = null; let c2 = null; let W = 0; let H = 0;
  const rand = rng(`fx-${room}`);

  function setup() {
    view = getView(); W = Math.round(view.w); H = Math.round(view.h);
    canvas.width = W; canvas.height = H; canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    c2 = canvas.getContext('2d');
    const cv = cover(view.design, view.w, view.h);
    const wins = (WINDOWS[room]?.[view.portrait ? 'port' : 'land'] || []).map(([x, y, w, h]) => ({ x: cv.ox + x * cv.s, y: cv.oy + y * cv.s, w: w * cv.s, h: h * cv.s }));
    parts = [];
    if (room === 'ch1') for (let i = 0; i < 60; i += 1) parts.push({ x: rand() * W, y: rand() * H, r: 1 + rand() * 1.8, v: 3 + rand() * 6, p: rand() * 6.28, kind: 'dust' });
    if (room === 'ch2') for (const w of wins) for (let i = 0; i < 70; i += 1) parts.push({ x: w.x + rand() * w.w, y: w.y + rand() * w.h, w, v: 420 + rand() * 120, kind: 'rain' });
    if (room === 'ch3') for (let i = 0; i < 12; i += 1) parts.push({ x: rand() * W, y: rand() * H * 0.8, s: 8 + rand() * 8, v: 22 + rand() * 20, p: rand() * 6.28, col: LEAF[i % 3], kind: 'leaf' });
    if (room === 'ch4' || room === 'ch5') for (const w of wins) for (let i = 0; i < Math.round(80 / wins.length); i += 1) parts.push({ x: w.x + rand() * w.w, y: w.y + rand() * w.h, r: 1.5 + rand() * 2, v: 28, p: rand() * 6.28, w, kind: 'snow' });
    if (room === 'ch4') for (let i = 0; i < 5; i += 1) parts.push({ x: rand() * W, y: wins[0] ? wins[0].y + wins[0].h * (0.3 + rand() * 0.4) : H * 0.3, r: 9, v: 90 + rand() * 90, kind: 'lamp', wins });
  }

  function draw(dt) {
    t += dt; c2.clearRect(0, 0, W, H);
    for (const p of parts) {
      if (p.kind === 'dust') { p.y -= p.v * dt * 0.2; p.x += Math.sin(t * 0.4 + p.p) * 4 * dt; if (p.y < -5) p.y = H + 5; c2.fillStyle = 'rgba(255,246,220,.55)'; c2.beginPath(); c2.arc(p.x, p.y, p.r, 0, 7); c2.fill(); }
      else if (p.kind === 'rain') { p.y += p.v * dt; p.x -= p.v * dt * 0.21; if (p.y > p.w.y + p.w.h || p.x < p.w.x) { p.y = p.w.y; p.x = p.w.x + Math.random() * p.w.w + 20; } c2.save(); c2.beginPath(); c2.rect(p.w.x, p.w.y, p.w.w, p.w.h); c2.clip(); c2.strokeStyle = 'rgba(255,246,220,.35)'; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(p.x, p.y); c2.lineTo(p.x + 5, p.y - 24); c2.stroke(); c2.restore(); }
      else if (p.kind === 'leaf') { p.y += p.v * dt; p.x += (22 + Math.sin(t * 0.8 + p.p) * 24) * dt; if (p.y > H + 20 || p.x > W + 20) { p.y = -20; p.x = rand() * W * 0.8 - 40; } c2.save(); c2.translate(p.x, p.y); c2.rotate(Math.sin(t + p.p) * 1.2); c2.fillStyle = p.col; c2.strokeStyle = '#17120F'; c2.lineWidth = 1.6; c2.beginPath(); c2.ellipse(0, 0, p.s, p.s * 0.5, 0, 0, 7); c2.fill(); c2.stroke(); c2.restore(); }
      else if (p.kind === 'snow') { p.y += p.v * dt; p.x += Math.sin(t * 0.9 + p.p) * 8 * dt; if (p.y > p.w.y + p.w.h) p.y = p.w.y; c2.save(); c2.beginPath(); c2.rect(p.w.x, p.w.y, p.w.w, p.w.h); c2.clip(); c2.fillStyle = 'rgba(255,246,220,.95)'; c2.beginPath(); c2.arc(p.x, p.y, p.r, 0, 7); c2.fill(); c2.restore(); }
      else if (p.kind === 'lamp') { p.x -= p.v * dt * 3; const wn = p.wins.find((w) => p.x > w.x && p.x < w.x + w.w); if (p.x < -20) p.x = W + 20; if (wn) { c2.save(); c2.beginPath(); c2.rect(wn.x, wn.y, wn.w, wn.h); c2.clip(); c2.fillStyle = 'rgba(239,174,31,.9)'; c2.beginPath(); c2.arc(p.x, p.y, p.r, 0, 7); c2.fill(); c2.restore(); } }
    }
  }
  function frame(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!document.hidden) draw(dt);
    raf = requestAnimationFrame(frame);
  }
  setup(); draw(0.016);
  if (!reduced && !calm) raf = requestAnimationFrame(frame);
  const onResize = () => { clearTimeout(onResize.t); onResize.t = setTimeout(() => { if (!dead) { setup(); draw(0.016); } }, 220); };
  window.addEventListener('resize', onResize);
  return { destroy() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); canvas.remove(); } };
}
