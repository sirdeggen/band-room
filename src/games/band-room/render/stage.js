import { press } from './plates.js';
import { SCENES } from './scenes.js';

/**
 * Paints a scene onto a canvas that fills `host`, and repaints (after a short pause) when the
 * host changes size. A scene is drawn once; only small layers above it move.
 */
export function mountScene(host, id, getView) {
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  let dead = false; let timer = 0; let last = '';
  const paint = () => {
    if (dead) return;
    const v = getView();
    const key = `${v.w}x${v.h}${v.frame}${v.insets?.left || 0}`;
    if (key === last) return;
    last = key;
    const draw = SCENES[id];
    if (!draw) return;
    const t0 = performance.now();
    const pr = press(`${id}${v.portrait ? 'p' : 'l'}`, v.w, v.h, v.design, v.frame, v.insets?.left || 0);
    try { draw(pr, v.portrait, v); } catch (e) { console.error(e); }
    pr.compose(canvas);
    canvas.style.width = `${v.w}px`; canvas.style.height = `${v.h}px`;
    host.dataset.painted = id; host.dataset.paintMs = String(Math.round(performance.now() - t0));
  };
  paint();
  const resize = () => { clearTimeout(timer); timer = setTimeout(paint, 200); };
  window.addEventListener('resize', resize);
  return { repaint() { last = ''; paint(); }, destroy() { dead = true; clearTimeout(timer); window.removeEventListener('resize', resize); canvas.remove(); } };
}
