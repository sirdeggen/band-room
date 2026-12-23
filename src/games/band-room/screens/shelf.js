import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { figureEl, placeFigure } from '../render/group.js';
import { sleeveSvg } from '../render/sleeve.js';
import { place, GAP } from '../layout.js';
import { SLEEVE, shelfCompact, shelfStanding } from '../shelf-geom.js';

import { CHAPTERS, puzzlesOf } from '../story.js';
import { PUZZLES } from '../puzzles.js';
import { el, px } from '../board/common.js';
import { createBed, sfxFor } from '../sound-ui.js';
import { startSong } from '../sound.js';
import { toEvents } from '../arrange.js';
import { discSvg } from '../render/sleeve.js';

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
  const about = roundButton({ icon: 'grownups', label: 'Grown-ups', size: 72, aria: 'Grown-ups', id: 'about', cls: 'about-btn' }, () => ctx.go('about', {}, { wipe: false }));
  const line = el('div', 'press-line pn'); line.setAttribute('aria-live', 'polite');
  const overlay = el('div', 'overlay'); overlay.hidden = true;
  root.append(host, wall, aud, line, story, studio, about, home, sound, title, overlay);
  let stop = null; let dead = false; let bed = null; let mode = { k: 'wall' };

  const byKind = (k) => ctx.session.records.filter((r) => r.kind === k);
  function resume() { ctx.resumeStory(); }

  /** The rack: three boards of sleeves leaning against each other, newest in front, a plaque on each board that opens the whole crate. */
  function paintWall() {
    wall.innerHTML = '';
    const v = ctx.view(); const I = v.insets;
    if (v.compact) { paintWallCompact(v); return; }
    if (v.standing) { paintWallStanding(v); return; }
    const size = v.portrait ? 136 : 150; const step = Math.round(size * 0.74);
    const top0 = (v.portrait ? 292 : 110) + I.top * 0; const gapY = size + 52;
    const x0 = (v.portrait ? 26 : 34) + I.left; const maxW = v.portrait ? v.w - x0 - 26 : Math.min(690, v.w - 330) - x0;
    const story = ctx.session.story;
    const nextOpen = PUZZLES.find((p) => !story.solved[p.id]);
    // posters hang straight on the wall, one for each chapter she has been to
    const reached = Object.keys(CHAPTERS).map(Number).filter((c) => story.seen.chapters.includes(c));
    const pw = v.portrait ? 112 : 88; const ph = v.portrait ? Math.round(pw * 1.4) : 112;
    const px0 = v.portrait ? v.w - 26 - pw * 3 - 20 : Math.min(x0 + maxW + 24, v.w - 26 - pw * 3 - 28); const py0 = v.portrait ? 120 + I.top : 112;
    (reached.length ? reached : [0]).slice(0, 5).forEach((c, i) => {
      const col = i % 3; const row = Math.floor(i / 3);
      // a poster of a chapter she has been to is a button: it opens that chapter's puzzles to play again
      const e = c ? el('button', `wall-poster ch${c}`, `<b>${c}</b><span>${CHAPTERS[c].short}</span>`, { type: 'button', 'aria-label': `Chapter ${c}, ${CHAPTERS[c].title}. Play it again` }) : el('div', `wall-poster ch${c}`, '<b>BR</b><span>Band Room</span>');
      if (c) { e.dataset.id = `poster-${c}`; e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openChapter(c); }); }
      Object.assign(e.style, { left: px(px0 + col * (pw + 14) + (row % 2) * 8), top: px(py0 + row * (ph + 18)), width: px(pw), height: px(ph), transform: `rotate(${((i * 5) % 7 - 3) * 0.8}deg)` });
      wall.append(e);
    });
    // once every chapter is finished, the room's lamp is lit: the only completion cue
    if (Object.keys(story.solved).length >= 16) {
      const lb = place(v, v.portrait ? { x: 510, y: 0, w: 260, h: 260 } : { x: 770, y: -20, w: 260, h: 260 });
      const glow = el('div', 'lamp-glow'); Object.assign(glow.style, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h) }); wall.append(glow);
    }
    [['lp', 'Albums', 0], ['single', 'Singles', 1], ['free', 'My own', 2]].forEach(([k, name, row]) => {
      const y = top0 + row * gapY; const list = byKind(k);
      const board = el('div', 'rack-board'); Object.assign(board.style, { left: px(x0 - 12), top: px(y + size - 6), width: px(maxW + 24), height: '46px' }); wall.append(board);
      const fit = Math.max(1, Math.floor((maxW - size) / step) + 1);
      const shown = list.slice(-fit);
      shown.forEach((r, i) => {
        const e = el('button', `shelf-sleeve ${k}`, sleeveSvg(r, { size, peek: false }), { type: 'button', 'aria-label': r.title }); e.dataset.id = `rec-${r.id}`;
        const tilt = ((i * 7 + row * 3) % 5 - 2) * 1.5;
        Object.assign(e.style, { left: px(x0 + i * step), top: px(y), width: px(size), height: px(size), transform: `rotate(${tilt}deg)`, zIndex: String(i + 1) });
        e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openPlayer(r); });
        wall.append(e);
      });
      // the one place waiting for her next record: a dashed outline, never a row of locked ones
      const wants = (k === 'single' && nextOpen) || (k === 'lp' && nextOpen && !list.some((r) => r.ch === nextOpen.ch)) || (k === 'free' && list.length < 24);
      // it waits beside the last sleeve, never under it, so its word is never covered
      const gx = shown.length ? x0 + (shown.length - 1) * step + size + 10 : x0;
      if (wants && shown.length < fit && gx + size <= x0 + maxW + 12) {
        const g = el('div', 'ghost-sleeve', `<span>${k === 'free' ? '+' : k === 'lp' ? `Album ${nextOpen.ch}` : nextOpen.name.split(' ')[0]}</span>`);
        Object.assign(g.style, { left: px(gx), top: px(y), width: px(size), height: px(size) });
        wall.append(g);
      }
      const n = list.length;
      const c = el('button', `plaque plaque-${k}`, `<span class="plaque-face"><span class="plaque-name">${name}</span><b class="plaque-count">${n}</b></span>`, { type: 'button', 'aria-label': `${name}: ${n} records. Open the crate` }); c.dataset.id = `crate-${k}`;
      Object.assign(c.style, { left: px(x0 + 8), top: px(y + size + 0), width: '176px', height: '64px' });
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openGrid(k, 0); });
      wall.append(c);
    });
  }

  /** A phone on its side: the racks one under the other, the posters, Story and Studio in a column at the right. */
  const postersN = () => Math.max(1, Object.keys(CHAPTERS).map(Number).filter((c) => ctx.session.story.seen.chapters.includes(c)).slice(0, 5).length);
  function paintWallCompact(v) {
    const story = ctx.session.story; const nextOpen = PUZZLES.find((p) => !story.solved[p.id]);
    const reached = Object.keys(CHAPTERS).map(Number).filter((c) => story.seen.chapters.includes(c)).slice(0, 5);
    const G = shelfCompact(v, { posters: Math.max(1, reached.length) });
    const put = (e, r, extra = {}) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h), ...extra });
    (reached.length ? reached : [0]).forEach((c, i) => {
      const e = c ? el('button', `wall-poster ch${c}`, `<b>${c}</b><span>${CHAPTERS[c].short}</span>`, { type: 'button', 'aria-label': `Chapter ${c}, ${CHAPTERS[c].title}. Play it again` }) : el('div', `wall-poster ch${c}`, '<b>BR</b><span>Band Room</span>');
      if (c) { e.dataset.id = `poster-${c}`; e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openChapter(c); }); }
      put(e, G.poster(i)); wall.append(e);
    });
    if (Object.keys(story.solved).length >= 16) { const lb = place(v, { x: 770, y: -20, w: 260, h: 260 }); const glow = el('div', 'lamp-glow'); Object.assign(glow.style, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h) }); wall.append(glow); }
    [['lp', 'Albums'], ['single', 'Singles'], ['free', 'My own']].forEach(([k, name], row) => {
      const rk = G.racks[row]; const list = byKind(k);
      const board = el('div', 'rack-board'); put(board, rk.board); wall.append(board);
      const shown = list.slice(-rk.fit);
      shown.forEach((r, i) => {
        const e = el('button', `shelf-sleeve ${k}`, sleeveSvg(r, { size: SLEEVE, peek: false }), { type: 'button', 'aria-label': r.title }); e.dataset.id = `rec-${r.id}`;
        const tilt = ((i * 7 + row * 3) % 5 - 2) * 1.5;
        put(e, { x: rk.x0 + i * 54, y: rk.y, w: SLEEVE, h: SLEEVE }, { transform: `rotate(${tilt}deg)`, zIndex: String(i + 1) });
        e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openPlayer(r); });
        wall.append(e);
      });
      const wants = (k === 'single' && nextOpen) || (k === 'lp' && nextOpen && !list.some((r) => r.ch === nextOpen.ch)) || (k === 'free' && list.length < 24);
      const gx = shown.length ? rk.x0 + (shown.length - 1) * 54 + SLEEVE + 8 : rk.x0;
      if (wants && shown.length < rk.fit && gx + SLEEVE <= G.maxX) {
        const g = el('div', 'ghost-sleeve', `<span>${k === 'free' ? '+' : k === 'lp' ? `Album ${nextOpen.ch}` : nextOpen.name.split(' ')[0]}</span>`); put(g, { x: gx, y: rk.y, w: SLEEVE, h: SLEEVE }); wall.append(g);
      }
      const c = el('button', `plaque plaque-${k}`, `<span class="plaque-face"><span class="plaque-name">${name}</span><b class="plaque-count">${list.length}</b></span>`, { type: 'button', 'aria-label': `${name}: ${list.length} records. Open the crate` }); c.dataset.id = `crate-${k}`;
      put(c, rk.plaque); c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openGrid(k, 0); });
      wall.append(c);
    });
  }

  /** A phone standing up: same pieces as the compact wall, laid out for a tall narrow stage. */
  function paintWallStanding(v) {
    const story = ctx.session.story; const nextOpen = PUZZLES.find((p) => !story.solved[p.id]);
    const reached = Object.keys(CHAPTERS).map(Number).filter((c) => story.seen.chapters.includes(c)).slice(0, 5);
    const G = shelfStanding(v, { posters: Math.max(1, reached.length) });
    const put = (e, r, extra = {}) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h), ...extra });
    (reached.length ? reached : [0]).forEach((c, i) => {
      const e = c ? el('button', `wall-poster ch${c} tab`, `<b>${c}</b><span>${CHAPTERS[c].short}</span>`, { type: 'button', 'aria-label': `Chapter ${c}, ${CHAPTERS[c].title}. Play it again` }) : el('div', `wall-poster ch${c} tab`, '<b>BR</b>');
      if (c) { e.dataset.id = `poster-${c}`; e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openChapter(c); }); }
      put(e, G.poster(i)); wall.append(e);
    });
    if (Object.keys(story.solved).length >= 16) { const lb = place(v, { x: 510, y: 0, w: 260, h: 260 }); const glow = el('div', 'lamp-glow'); Object.assign(glow.style, { left: px(lb.x), top: px(lb.y), width: px(lb.w), height: px(lb.h) }); wall.append(glow); }
    [['lp', 'Albums'], ['single', 'Singles'], ['free', 'My own']].forEach(([k, name], row) => {
      const rk = G.racks[row]; const list = byKind(k);
      const board = el('div', 'rack-board'); put(board, rk.board); wall.append(board);
      const shown = list.slice(-rk.fit);
      shown.forEach((r, i) => {
        const e = el('button', `shelf-sleeve ${k}`, sleeveSvg(r, { size: G.size, peek: false }), { type: 'button', 'aria-label': r.title }); e.dataset.id = `rec-${r.id}`;
        const tilt = ((i * 7 + row * 3) % 5 - 2) * 1.5;
        put(e, { x: rk.x0 + i * G.step, y: rk.y, w: G.size, h: G.size }, { transform: `rotate(${tilt}deg)`, zIndex: String(i + 1) });
        e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); openPlayer(r); });
        wall.append(e);
      });
      const wants = (k === 'single' && nextOpen) || (k === 'lp' && nextOpen && !list.some((r) => r.ch === nextOpen.ch)) || (k === 'free' && list.length < 24);
      const gx = shown.length ? rk.x0 + (shown.length - 1) * G.step + G.size + 10 : rk.x0;
      if (wants && shown.length < rk.fit && gx + G.size <= v.w - 12) { const g = el('div', 'ghost-sleeve', `<span>${k === 'free' ? '+' : k === 'lp' ? `Album ${nextOpen.ch}` : nextOpen.name.split(' ')[0]}</span>`); put(g, { x: gx, y: rk.y, w: G.size, h: G.size }); wall.append(g); }
      const c = el('button', `plaque plaque-${k}`, `<span class="plaque-face"><span class="plaque-name">${name}</span><b class="plaque-count">${list.length}</b></span>`, { type: 'button', 'aria-label': `${name}: ${list.length} records. Open the crate` }); c.dataset.id = `crate-${k}`;
      put(c, rk.plaque); c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); openGrid(k, 0); });
      wall.append(c);
    });
  }

  function closeOverlay() { stop?.(); stop = null; overlay.hidden = true; overlay.innerHTML = ''; mode = { k: 'wall' }; }
  function openGrid(k, page) {
    stop?.(); stop = null;
    const v = ctx.view(); const list = byKind(k); const per = v.compact ? 4 : v.portrait ? 6 : 8; const pages = Math.max(1, Math.ceil(list.length / per));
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
  /** One chapter's puzzles she has solved, each a button: play it again on an empty board. Her story place is never touched. */
  function openChapter(c) {
    stop?.(); stop = null;
    mode = { k: 'chapter', ch: c };
    overlay.hidden = false; overlay.innerHTML = '';
    const panel = el('div', 'grid-panel pn');
    panel.innerHTML = `<h2>Chapter ${c}: ${CHAPTERS[c].title}</h2>`;
    const grid = el('div', 'grid chap-grid');
    const done = puzzlesOf(c).filter((p) => ctx.session.story.solved[p.id]);
    if (!done.length) grid.append(el('p', 'empty', 'Play this chapter in the story first.'));
    done.forEach((p) => {
      const b = el('button', 'chap-puzzle', `<b>${p.name}</b><span>${p.idea}</span>`, { type: 'button', 'aria-label': `Play ${p.name} again` }); b.dataset.id = `again-${p.id}`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); closeOverlay(); ctx.go('puzzle', { id: p.id, replay: true, fresh: true, from: 'shelf' }); });
      grid.append(b);
    });
    panel.append(grid); { const cols = ctx.view().standing ? 1 : 2; panel.dataset.h = String(70 + Math.max(1, Math.ceil(done.length / cols)) * 94 + 24); }
    const close = button({ label: 'Close', icon: 'close', ink: 'ink', w: 170, h: 84, id: 'close', aria: 'Close' }, () => closeOverlay());
    overlay.append(panel, close);
    layoutOverlay();
  }
  function layoutOverlay() {
    const v = ctx.view(); const m = 20; const panel = overlay.querySelector('.grid-panel,.player-panel'); if (!panel) return;
    const isPlayer = panel.classList.contains('player-panel');
    if (v.standing) { // a phone standing up: a full-width panel, and the paging buttons beside Close under it
      const w = v.w - 24 - v.insets.left - v.insets.right; const h = isPlayer ? 560 : Math.min(+panel.dataset.h || 372, 600);
      const top = Math.max(v.insets.top + 12, 96);
      Object.assign(panel.style, { left: px((v.w - w) / 2), top: px(top), width: px(w), height: px(h) });
      const by = top + h + 16; const close = overlay.querySelector(':scope > [data-id="close"]'); if (close) Object.assign(close.style, { left: px((v.w - 170) / 2), top: px(by), width: '170px', height: '84px' });
      const pv = overlay.querySelector('.prev'); const nx = overlay.querySelector('.next');
      if (pv) Object.assign(pv.style, { left: px((v.w - 170) / 2 - 12 - 72), top: px(by + 6), width: '72px', height: '72px' });
      if (nx) Object.assign(nx.style, { left: px((v.w + 170) / 2 + 12), top: px(by + 6), width: '72px', height: '72px' });
      return;
    }
    if (v.compact) { // a phone on its side: a shorter panel, the paging buttons at its sides, Close under it
      const w = isPlayer ? Math.min(v.w - 24, 760) : Math.min(v.w - 2 * (72 + 16 + 12) - v.insets.left - v.insets.right, 700);
      const h = isPlayer ? 300 : Math.min(+panel.dataset.h || 228, v.h - 24 - 68 - 24 - v.insets.top - v.insets.bottom);
      const top = Math.max(v.insets.top + 8, (v.h - h - 68 - 12) / 2);
      Object.assign(panel.style, { left: px((v.w - w) / 2), top: px(top), width: px(w), height: px(h) });
      const close = overlay.querySelector(':scope > [data-id="close"]'); if (close) Object.assign(close.style, { left: px((v.w - 170) / 2), top: px(top + h + 12), width: '170px', height: '68px' });
      const pv = overlay.querySelector('.prev'); const nx = overlay.querySelector('.next');
      if (pv) Object.assign(pv.style, { left: px((v.w - w) / 2 - 80), top: px(top + h / 2 - 36), width: '72px', height: '72px' });
      if (nx) Object.assign(nx.style, { left: px((v.w + w) / 2 + 8), top: px(top + h / 2 - 36), width: '72px', height: '72px' });
      return;
    }
    const w = isPlayer ? Math.min(v.w - 2 * m, 820) : Math.min(v.w - 2 * m - v.insets.left - v.insets.right - 160, 880); const h = isPlayer ? Math.min(v.h - 2 * m - 24, v.portrait ? 640 : 420) : Math.min(+panel.dataset.h || 640, v.h - 2 * m - 84 - 24 - v.insets.top - v.insets.bottom, 640);
    Object.assign(panel.style, { left: px((v.w - w) / 2), top: px(isPlayer ? Math.max(v.insets.top + m, (v.h - h) / 2 - 20) : v.insets.top + m), width: px(w), height: px(h) });
    const close = overlay.querySelector(':scope > [data-id="close"]'); if (close) Object.assign(close.style, { left: px((v.w - 170) / 2), top: px(v.insets.top + m + h + 20), width: '170px', height: '84px' });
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
    const wrap = el('div', 'player-art-wrap'); const art = el('div', 'player-art'); const disc = el('div', 'player-disc spinning', discSvg(r)); wrap.append(disc, art);
    // the record slides out of its sleeve and starts to turn
    requestAnimationFrame(() => requestAnimationFrame(() => disc.classList.add('slid')));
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
    panel.append(wrap, info, btns);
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
  return {
    el: root,
    relayout() {
      const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
      if (v.compact) {
        const G = shelfCompact(v, { posters: postersN() });
        const put = (e, r) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });
        put(home, G.home); put(sound, G.sound); put(title, G.title); put(about, G.about); put(line, G.line); put(story, G.story); put(studio, G.studio);
        Object.assign(line.style, { right: 'auto' }); aud.hidden = true; paintWall();
        if (!overlay.hidden) { if (mode.k === 'grid') openGrid(mode.kind, mode.page); else if (mode.k === 'chapter') openChapter(mode.ch); else layoutOverlay(); }
        return;
      }
      if (v.standing) {
        const G = shelfStanding(v, { posters: postersN() }); const put = (e, r) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });
        put(home, G.home); put(sound, G.sound); put(title, G.title); put(about, G.about); put(line, G.line); put(story, G.story); put(studio, G.studio);
        line.style.right = 'auto'; aud.hidden = true; paintWall();
        if (!overlay.hidden) { if (mode.k === 'grid') openGrid(mode.kind, mode.page); else if (mode.k === 'chapter') openChapter(mode.ch); else layoutOverlay(); }
        return;
      }
      aud.hidden = false;
      Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(sound.style, { left: px(v.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(title.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(about.style, { left: px(v.w - m - I.right - 72 - 2 * (GAP + 72) - 22), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right + 3 * (72 + GAP) + 30), height: '72px' });
      const bottom = v.h - m - I.bottom;
      if (!v.portrait) { Object.assign(story.style, { left: px(v.w - m - I.right - 150 - 16 - 150), top: px(bottom - 84), width: '150px', height: '84px' }); Object.assign(studio.style, { left: px(v.w - m - I.right - 150), top: px(bottom - 84), width: '150px', height: '84px' }); }
      else { Object.assign(story.style, { left: px(v.w - m - I.right - 150 - 16 - 150), top: px(bottom - 84), width: '150px', height: '84px' }); Object.assign(studio.style, { left: px(v.w - m - I.right - 150), top: px(bottom - 84), width: '150px', height: '84px' }); }
      placeFigure(aud, v, v.portrait ? { x: 640, y: 720, k: 0.78 } : { x: 830, y: 470, k: 1.1 }, 3);
      paintWall();
      if (!overlay.hidden) { if (mode.k === 'grid') openGrid(mode.kind, mode.page); else if (mode.k === 'chapter') openChapter(mode.ch); else layoutOverlay(); }
    },
    enter() {
      bed = createBed(ctx.audio, 'ch1', { on: false });
      const first = !ctx.sitting.shelfSeen; ctx.sitting.shelfSeen = true;
      const id = first ? 'sh.open' : 'sh.open'; void id; line.textContent = ctx.text(id); ctx.say(id);
    },
    destroy() { dead = true; stop?.(); bed?.stop(); scene.destroy(); },
    state: () => ({ screen: 'shelf', line: line.textContent, overlay: mode.k }),
  };
  void dead;
}
