import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { figureEl, placeFigure } from '../render/group.js';
import { sleeveSvg } from '../render/sleeve.js';
import { place, GAP } from '../layout.js';

import { CHAPTERS } from '../story.js';
import { el, px } from '../board/common.js';
import { createBed, sfxFor } from '../sound-ui.js';
import { startSong } from '../sound.js';
import { toEvents } from '../arrange.js';
import { WAYS } from '../render/sleeve.js';

const KINDS = [['single', 'Singles', 84], ['lp', 'Albums', 120], ['free', 'My own', 84]];

/** The shelf wall (the hub): her records in three crates, a turntable, and the way to the story and the Studio. */
export function shelfScreen(ctx) {
  const root = el('section', 'screen shelf'); root.dataset.screen = 'shelf';
  const sfx = sfxFor(ctx);
  const host = el('div', 'scene-host'); const scene = mountScene(host, 'hub', () => ctx.view());
  const wall = el('div', 'wall');
  const aud = figureEl('audrey', 'idle', { title: 'Audrey', cls: 'idle-sway' });
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); });
  const title = roundButton({ icon: 'close', label: 'Title', aria: 'Back to the title', id: 'title', cls: 'title-btn' }, () => ctx.go('title'));
  const story = button({ label: 'Story', icon: 'play', ink: 'magenta', w: 150, h: 84, id: 'story', aria: 'Story' }, () => resume());
  const studio = button({ label: 'Studio', icon: 'studio', ink: 'mustard', w: 150, h: 84, id: 'studio', aria: 'Studio' }, () => ctx.go('studio'));
  const about = roundButton({ icon: 'grownups', label: '', size: 64, aria: 'Grown-ups', id: 'about', cls: 'about-btn' }, () => ctx.go('about', {}, { wipe: false }));
  const line = el('div', 'press-line pn'); line.setAttribute('aria-live', 'polite');
  const overlay = el('div', 'overlay'); overlay.hidden = true;
  root.append(host, wall, aud, line, story, studio, about, home, sound, title, overlay);
  let stop = null; let dead = false; let bed = null; let mode = { k: 'wall' };

  const byKind = (k) => ctx.session.records.filter((r) => r.kind === k);
  function resume() { ctx.resumeStory(); }

  function paintWall() {
    wall.innerHTML = '';
    const v = ctx.view();
    // poster board: reached chapters
    const poster = el('div', 'poster pn');
    const reached = Object.keys(CHAPTERS).map(Number).filter((c) => ctx.session.story.seen.chapters.includes(c));
    poster.innerHTML = `<h3>Posters</h3><div class="poster-grid">${reached.map((c) => `<div class="poster-tile ch${c}"><b>${c}</b><span>${CHAPTERS[c].short}</span></div>`).join('') || '<p class="fineprint">The story starts here.</p>'}</div>`;
    const pb = place(v, v.portrait ? { x: 400, y: 20, w: 330, h: 190 } : { x: 700, y: 50, w: 270, h: 330 });
    Object.assign(poster.style, { left: px(pb.x), top: px(pb.y + (v.portrait ? 96 : 60)), width: px(pb.w), height: px(v.portrait ? 200 : Math.min(pb.h, 300)) });
    wall.append(poster);
    // once every chapter is finished, the room's lamp is lit: the only completion cue
    if (Object.keys(ctx.session.story.solved).length >= 16) {
      const lb = place(v, v.portrait ? { x: 510, y: 0, w: 260, h: 260 } : { x: 770, y: -20, w: 260, h: 260 });
      const glow = el('div', 'lamp-glow'); Object.assign(glow.style, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h) }); wall.append(glow);
    }
    // sleeves standing on the three boards
    const ys = v.portrait ? [250, 400, 550] : [260, 410, 560]; const x0 = v.portrait ? 30 : 34;
    [['lp', 120, 0], ['single', 84, 1], ['free', 84, 2]].forEach(([k, size, row]) => {
      const list = byKind(k); const b = place(v, { x: x0 + 10, y: ys[row] - size / (v.portrait ? 1.0 : 1.0) / 1.02, w: v.portrait ? 670 : 630, h: size });
      const step = size + 10;
      list.slice(0, Math.max(1, Math.floor(b.w / step))).forEach((r, i) => {
        const e = el('button', `shelf-sleeve ${k}`, sleeveSvg(r, { size, peek: false }), { type: 'button', 'aria-label': r.title }); e.dataset.id = `rec-${r.id}`;
        Object.assign(e.style, { left: px(b.x + i * step), top: px(b.y), width: px(size), height: px(size), transform: `rotate(${(k === 'lp' ? -1 : 0) + ((i * 5) % 7 - 3) * 0.6}deg)` });
        e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openPlayer(r); });
        wall.append(e);
      });
    });
    // crates
    const cy = place(v, v.portrait ? { x: 0, y: 650, w: 100, h: 120 } : { x: 0, y: 610, w: 100, h: 120 }).y;
    KINDS.forEach(([k, name], i) => {
      const n = byKind(k).length;
      const c = el('button', `crate crate-${k}`, `<span class="crate-top"></span><span class="crate-name">${name}</span><b class="crate-count">${n}</b>`, { type: 'button', 'aria-label': `${name}: ${n} records` }); c.dataset.id = `crate-${k}`;
      const cw = v.portrait ? 206 : 180; Object.assign(c.style, { left: px((v.portrait ? 20 : 30) + i * (cw + 16) + v.insets.left), top: px(v.portrait ? cy + 10 : cy), width: px(cw), height: px(v.portrait ? 120 : 110) });
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openGrid(k, 0); });
      wall.append(c);
    });
  }

  function closeOverlay() { stop?.(); stop = null; overlay.hidden = true; overlay.innerHTML = ''; mode = { k: 'wall' }; }
  function openGrid(k, page) {
    stop?.(); stop = null;
    const v = ctx.view(); const list = byKind(k); const per = v.portrait ? 6 : 8; const pages = Math.max(1, Math.ceil(list.length / per));
    page = Math.max(0, Math.min(pages - 1, page));
    mode = { k: 'grid', kind: k, page };
    overlay.hidden = false; overlay.innerHTML = '';
    const panel = el('div', 'grid-panel pn');
    const name = KINDS.find((x) => x[0] === k)[1];
    panel.innerHTML = `<h2>${name}</h2>`;
    const grid = el('div', 'grid');
    if (!list.length) grid.append(el('p', 'empty', k === 'free' ? 'Records you press in the Studio will stand here.' : 'Solve a puzzle and press its record.'));
    list.slice(page * per, page * per + per).forEach((r) => { const b = el('button', 'grid-sleeve', sleeveSvg(r, { size: 130, peek: false }) + `<span>${r.title}</span>`, { type: 'button', 'aria-label': r.title }); b.dataset.id = `rec-${r.id}`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openPlayer(r, { k, page }); }); grid.append(b); });
    panel.append(grid);
    const prev = roundButton({ icon: 'prevPage', label: '', size: 72, aria: 'Earlier records', id: 'prevPage', cls: 'page-btn prev', ink: 'teal' }, () => openGrid(k, page - 1));
    const next = roundButton({ icon: 'nextPage', label: '', size: 72, aria: 'More records', id: 'nextPage', cls: 'page-btn next', ink: 'teal' }, () => openGrid(k, page + 1));
    const close = button({ label: 'Close', icon: 'close', ink: 'ink', w: 170, h: 84, id: 'close', aria: 'Close' }, () => closeOverlay());
    prev.hidden = page === 0; next.hidden = page >= pages - 1;
    overlay.append(panel, prev, next, close);
    layoutOverlay();
  }
  function layoutOverlay() {
    const v = ctx.view(); const m = 20; const panel = overlay.querySelector('.grid-panel,.player-panel'); if (!panel) return;
    const w = Math.min(v.w - 2 * m - v.insets.left - v.insets.right - 160, 880); const h = Math.min(v.h - 2 * m - 84 - 24 - v.insets.top - v.insets.bottom, 640);
    Object.assign(panel.style, { left: px((v.w - w) / 2), top: px(v.insets.top + m), width: px(w), height: px(h) });
    const close = overlay.querySelector('[data-id="close"]'); if (close) Object.assign(close.style, { left: px((v.w - 170) / 2), top: px(v.insets.top + m + h + 20), width: '170px', height: '84px' });
    const pv = overlay.querySelector('.prev'); const nx = overlay.querySelector('.next');
    if (pv) Object.assign(pv.style, { left: px((v.w - w) / 2 - 80), top: px(v.insets.top + m + h / 2 - 36), width: '72px', height: '72px' });
    if (nx) Object.assign(nx.style, { left: px((v.w + w) / 2 + 8), top: px(v.insets.top + m + h / 2 - 36), width: '72px', height: '72px' });
  }

  function openPlayer(r, back = null) {
    stop?.(); stop = null;
    mode = { k: 'player', id: r.id, back };
    overlay.hidden = false; overlay.innerHTML = '';
    let flipped = false;
    const panel = el('div', 'player-panel pn');
    const art = el('div', 'player-art'); const disc = el('div', 'player-disc spinning', discSvg(r)); 
    const info = el('div', 'player-info'); info.innerHTML = `<h2>${r.title}</h2><p>${r.kind === 'lp' ? 'An album' : r.kind === 'single' ? 'A single' : 'My own record'}</p>`;
    const paintArt = () => { art.innerHTML = sleeveSvg(r, { size: 230, peek: false, back: flipped }); };
    paintArt();
    const turn = button({ label: 'Turn over', icon: 'turn', ink: 'teal', w: 170, h: 84, id: 'turnOver', aria: 'Turn the sleeve over' }, () => { flipped = !flipped; paintArt(); });
    const again = button({ label: 'Play again', icon: 'play', ink: 'magenta', w: 170, h: 84, id: 'playAgain', aria: 'Play again' }, () => playIt(r, disc));
    const canMake = r.kind === 'single' || r.kind === 'free';
    const make = canMake ? button({ label: 'Make it again', icon: 'free', ink: 'mustard', w: 190, h: 84, id: 'makeAgain', aria: 'Make it again' }, () => makeAgain(r)) : null;
    const close = button({ label: 'Close', icon: 'close', ink: 'ink', w: 150, h: 84, id: 'close', aria: 'Close' }, () => (back ? openGrid(back.k, back.page) : closeOverlay()));
    const btns = el('div', 'player-btns'); btns.append(turn, again, ...(make ? [make] : []), close);
    for (const b of btns.children) b.style.position = 'relative';
    panel.append(art, disc, info, btns);
    overlay.append(panel);
    layoutOverlay();
    playIt(r, disc);
    const fact = ctx.sitting.lpFact = !ctx.sitting.lpFact;
    ctx.say(fact ? 'sh.lp' : 'sh.groove'); line.textContent = ctx.text(fact ? 'sh.lp' : 'sh.groove');
  }
  function playIt(r, disc) {
    stop?.(); sfx.needle();
    disc.classList.add('spinning');
    stop = startSong(ctx.audio, { events: toEvents({ cells: r.cells, loops: 1, tracks: r.tracks }), cells: r.cells, tempo: r.tempo || 72, gain: 0.7, onDone: () => {} });
  }
  function makeAgain(r) {
    closeOverlay();
    if (r.kind === 'single') { ctx.go('puzzle', { id: r.puzzle, replay: true, from: 'shelf' }); return; }
    ctx.session.free.draft = { pace: 72, bars: Math.min(4, Math.max(1, Math.ceil(r.cells / 8))), tracks: JSON.parse(JSON.stringify(r.tracks)), title: r.title };
    ctx.save(); ctx.go('studio', { replace: r.id });
  }
  function discSvg(r) {
    const lab = WAYS[r.look?.colour ?? 0].label;
    const rings = Array.from({ length: 12 }, (_, i) => `<circle cx="100" cy="100" r="${34 + i * 5.2}" fill="none" stroke="#FFF6DC" stroke-opacity="${i % 3 ? 0.08 : 0.16}"/>`).join('');
    return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#17120F"/>${rings}<circle cx="100" cy="100" r="30" fill="${lab}"/><circle cx="100" cy="100" r="4" fill="#17120F"/><path d="M76 100a24 24 0 0 1 24-24" stroke="#17120F" stroke-width="2" fill="none" opacity=".5"/></svg>`;
  }

  return {
    el: root,
    relayout() {
      const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
      Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(sound.style, { left: px(v.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(title.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(about.style, { left: px(v.w - m - I.right - 72 - 2 * (GAP + 72) - 0), top: px(m + I.top + 4), width: '64px', height: '64px' });
      Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right + 3 * (72 + GAP) + 8), height: '72px' });
      const bottom = v.h - m - I.bottom;
      if (!v.portrait) { Object.assign(story.style, { left: px(v.w - m - I.right - 150 - 16 - 150), top: px(bottom - 84), width: '150px', height: '84px' }); Object.assign(studio.style, { left: px(v.w - m - I.right - 150), top: px(bottom - 84), width: '150px', height: '84px' }); }
      else { Object.assign(story.style, { left: px(v.w - m - I.right - 150 - 16 - 150), top: px(bottom - 84), width: '150px', height: '84px' }); Object.assign(studio.style, { left: px(v.w - m - I.right - 150), top: px(bottom - 84), width: '150px', height: '84px' }); }
      placeFigure(aud, v, v.portrait ? { x: 640, y: 720, k: 0.78 } : { x: 830, y: 470, k: 1.1 }, 3);
      paintWall();
      if (!overlay.hidden) { if (mode.k === 'grid') openGrid(mode.kind, mode.page); else layoutOverlay(); }
    },
    enter() {
      bed = createBed(ctx.audio, 'ch1', { on: false });
      ctx.setPos({ screen: 'hub' });
      const first = !ctx.sitting.shelfSeen; ctx.sitting.shelfSeen = true;
      const id = first ? 'sh.open' : 'sh.open'; line.textContent = ctx.text(id); ctx.say(id);
    },
    destroy() { dead = true; stop?.(); bed?.stop(); scene.destroy(); },
    state: () => ({ screen: 'shelf', line: line.textContent, overlay: mode.k }),
  };
  void dead;
}
