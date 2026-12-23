import { button, roundButton } from '../render/ui-art.js';
import { sleeveSvg, WAYS } from '../render/sleeve.js';
import { figureSvg } from '../render/cast-art.js';
import { LAYOUTS, LP_WORDS, FREE_WORDS, COVER_FRIENDS, lpMusic, putRecord, freeId } from '../records.js';
import { CHAPTERS } from '../story.js';
import { CAST } from '../../../cast.js';
import { el, px } from '../board/common.js';
import { countedIn } from './press.js';
import { GAP } from '../layout.js';

import { sfxFor } from '../sound-ui.js';
import { mountScene } from '../render/stage.js';

const WORD_ICON = { Sun: 'sun', Moon: 'moon', Bird: 'bird', Leaf: 'leaf', House: 'house', Boat: 'boat', Star: 'star', Flower: 'flower' };

/** The sleeve designer: a big live preview and four rows of picture tiles. Everything has a default. */
export function designerScreen(ctx, { ch = null, free = null, from = null }) {
  const story = ctx.session.story; const sfx = sfxFor(ctx);
  const root = el('section', `screen designer ${free ? 'free' : `ch-${ch}`}`); root.dataset.screen = 'designer';
  const host = el('div', 'scene-host'); const scene = mountScene(host, free ? 'studio' : 'hub', () => ctx.view());
  const existing = ch ? ctx.session.records.find((r) => r.kind === 'lp' && r.ch === ch) : null;
  const title = free ? (free.title || 'My Song') : (ch === 5 ? 'Live at Maple House' : CHAPTERS[ch].title);
  const music = free ? { cells: free.cells, tracks: free.tracks } : lpMusic(ctx.session.records, ch);
  const words = free ? FREE_WORDS : LP_WORDS[ch];
  let look = existing ? { ...existing.look } : { colour: 0, layout: 0, friend: 'audrey', word: words[0], motif: free ? (WORD_ICON[words[0]] || '') : '' };
  const mk = () => ({ id: existing?.id || 'preview', kind: free ? 'free' : 'lp', title, look, cells: music.cells, tracks: music.tracks, credits: { countedIn: free ? ['audrey'] : countedIn(story, ch) }, tempo: 72 });
  // under the big sleeve, the shelf it is going to: her other records leaning on a board
  const rack = el('div', 'dz-rack'); rack.setAttribute('aria-hidden', 'true');
  const others = ctx.session.records.filter((r) => r.id !== (existing?.id || 'preview')).slice(-4);
  rack.innerHTML = `<i class="dz-board"></i>${others.map((r, i) => `<span class="dz-sl" style="--i:${i}">${sleeveSvg(r, { size: 120, peek: false })}</span>`).join('')}<b class="dz-tag">Your shelf</b>`;
  const preview = el('div', 'sleeve-preview'); const rows = el('div', 'designer-rows');
  const pressBtn = button({ label: 'Press', icon: 'press', ink: 'magenta', w: 190, h: 84, id: 'pressIt', aria: 'Press the record' }, () => done());
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const line = el('div', 'press-line pn'); line.setAttribute('aria-live', 'polite');
  const back = from === 'rest' || from === 'studio' ? button({ label: 'Back', icon: 'back', ink: 'teal', w: 140, h: 84, id: 'close', aria: 'Back' }, () => (from === 'rest' ? ctx.go('rest', { ch }) : ctx.go('studio'))) : null;
  // on a phone on its side only one row of choices shows at a time; four tabs choose which
  let cat = 0; const CATS = [['Colours', 'colour'], ['Layout', 'layout'], ['Friend', 'friend'], ['Title', 'word']];
  const catTabs = el('div', 'dz-tabs'); catTabs.hidden = true;
  CATS.forEach(([name, key], i) => { const b = el('button', 'dz-tab', name, { type: 'button', 'aria-label': `Choose ${name.toLowerCase()}` }); b.dataset.id = `cat-${key}`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cat = i; sfx.tock(); showCat(); }); catTabs.append(b); });
  const tabbed = () => { const v = ctx.view(); return !!(v.compact || (v.phone && v.portrait)); };
  function showCat() { const on = tabbed(); catTabs.hidden = !on; [...rows.children].forEach((r, i) => { r.hidden = on && i !== cat; }); [...catTabs.children].forEach((b, i) => b.classList.toggle('on', i === cat)); }
  root.append(host, rack, preview, catTabs, rows, line, pressBtn, home, ...(back ? [back] : []));
  const tile = (cls, html, label, fn, id) => { const b = el('button', `dtile ${cls}`, html, { type: 'button', 'aria-label': label }); b.dataset.id = id; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); return b; };
  function build() {
    rows.innerHTML = '';
    const row = (name) => { const r = el('div', 'drow'); r.append(el('div', 'drow-name', name)); const t = el('div', 'drow-tiles'); r.append(t); rows.append(r); return t; };
    const t1 = row('Colours'); WAYS.forEach((w, i) => t1.append(tile(look.colour === i ? 'on' : '', sleeveSvg({ ...mk(), look: { ...look, colour: i } }, { size: 84, peek: false }), `Colours: ${w.name}`, () => set({ colour: i }), `colour${i}`)));
    const t2 = row('Layout'); LAYOUTS.forEach((n, i) => t2.append(tile(look.layout === i ? 'on' : '', sleeveSvg({ ...mk(), look: { ...look, layout: i } }, { size: 84, peek: false }), `Layout: ${n}`, () => set({ layout: i }), `layout${i}`)));
    const t3 = row('Cover friend'); COVER_FRIENDS.forEach((f, i) => t3.append(tile(look.friend === f ? 'on' : '', `<span class="face-tile">${figureSvg(f, { crop: 'face', state: 'idle' })}</span>`, `Cover: ${CAST[f].name}`, () => set({ friend: f }), `friend${i}`)));
    const t4 = row('Title'); words.forEach((w, i) => t4.append(tile(look.word === w ? 'on word' : 'word', `<span class="wd">${free ? '' : ''}${w}</span>`, `Title: ${w}`, () => set({ word: w, motif: WORD_ICON[w] || '' }), `word${i}`)));
    showCat();
  }
  function paint() { preview.innerHTML = sleeveSvg(mk(), { size: 300, peek: true }); }
  function set(p) { look = { ...look, ...p }; sfx.tock(); build(); paint(); preview.animate([{ transform: 'translateX(14px)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: ctx.reduced() ? 1 : 200 }); }
  /** Twenty-four records are all the shelf holds: she chooses which one the new song takes the place of. */
  function pickReplace() {
    const ov = el('div', 'overlay'); const dim = el('div', 'dim');
    const panel = el('div', 'grid-panel pn pick-panel'); panel.innerHTML = '<h2>The shelf is full. Pick a record to replace.</h2>';
    const grid = el('div', 'grid');
    for (const r of ctx.session.records.filter((x) => x.kind === 'free')) {
      const b = el('button', 'grid-sleeve', sleeveSvg(r, { size: 96, peek: false }) + `<span>${r.title}</span>`, { type: 'button', 'aria-label': `Replace ${r.title}` }); b.dataset.id = `replace-${r.id}`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); free.replace = r.id; ov.remove(); done(); });
      grid.append(b);
    }
    panel.append(grid);
    const v = ctx.view(); const w = Math.min(v.w - 40, 900); const h = Math.min(v.h - 40 - 84 - 24, 600);
    Object.assign(panel.style, { left: px((v.w - w) / 2), top: px(v.insets.top + 20), width: px(w), height: px(h) });
    const keep = button({ label: 'Back', icon: 'back', ink: 'teal', w: 160, h: 84, id: 'closePick', aria: 'Back, keep every record' }, () => ov.remove());
    Object.assign(keep.style, { left: px((v.w - 160) / 2), top: px(v.insets.top + 20 + h + 16), width: '160px', height: '84px' });
    ov.append(dim, panel, keep); root.append(ov);
  }
  function done() {
    const base = mk();
    if (free) {
      let id = freeId(ctx.session.records, free.replace || null);
      if (!id) { pickReplace(); return; } // the shelf is full: she says which record to replace, nothing is overwritten silently
      const rec = { ...base, id, made: Math.floor(Date.now() / 1000) };
      ctx.session.records = putRecord(ctx.session.records.filter((r) => r.id !== id), rec);
    } else {
      const rec = { ...base, id: `r-lp${ch}`, ch, made: Math.floor(Date.now() / 1000) };
      ctx.session.records = putRecord(ctx.session.records, rec);
    }
    ctx.save(); sfx.needle();
    if (free) { ctx.go('shelf'); return; }
    ctx.setPos({ screen: 'rest', ch, step: 0 }); ctx.go('rest', { ch });
  }
  return {
    el: root,
    relayout() {
      const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
      Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right), height: '72px' });
      const top = m + I.top + 72 + 20; const bottom = v.h - m - I.bottom;
      root.dataset.compact = v.compact ? '1' : '';
      root.dataset.tabbed = tabbed() ? '1' : '';
      if (v.phone && v.portrait) { // a phone standing up: the sleeve, four tabs, one row of choices, Back and Press
        const ps = Math.min(250, Math.round(v.w * 0.58)); const ty = top;
        rack.hidden = true;
        Object.assign(preview.style, { left: px((v.w - ps) / 2), top: px(ty), width: px(ps), height: px(ps) });
        const tabsY = ty + ps + 16; const rw = v.w - 2 * m - I.left - I.right;
        Object.assign(catTabs.style, { left: px(m + I.left), top: px(tabsY), width: px(rw), height: '68px' });
        const rowsTop = tabsY + 68 + 10; const rowsBottom = bottom - 84 - 14;
        Object.assign(rows.style, { left: px(m + I.left), top: px(rowsTop), width: px(rw), height: px(rowsBottom - rowsTop), right: 'auto', bottom: 'auto' });
        const bw = Math.floor((rw - GAP) / 2);
        Object.assign(pressBtn.style, { left: px(m + I.left + rw - bw), top: px(bottom - 84), width: px(bw), height: '84px' });
        if (back) Object.assign(back.style, { left: px(m + I.left), top: px(bottom - 84), width: px(bw), height: '84px' });
        showCat(); paint();
        const svg1 = preview.firstChild; if (svg1) { svg1.removeAttribute('width'); svg1.style.height = '100%'; svg1.style.width = '100%'; }
        return;
      }
      if (v.compact) {
        const ps = 200; const rx = m + I.left + ps + 24; const rw = v.w - m - I.right - rx; const ty = m + I.top + 72 + 10;
        Object.assign(preview.style, { left: px(m + I.left), top: px(ty + 4), width: px(ps), height: px(ps) });
        rack.hidden = true;
        Object.assign(catTabs.style, { left: px(rx), top: px(ty), width: px(rw), height: '68px' });
        Object.assign(rows.style, { left: px(rx), top: px(ty + 68 + 8), width: px(rw), height: px(bottom - 84 - 12 - (ty + 68 + 8)), right: 'auto', bottom: 'auto' });
        Object.assign(pressBtn.style, { left: px(v.w - m - I.right - 190), top: px(bottom - 84), width: '190px', height: '84px' });
        if (back) Object.assign(back.style, { left: px(m + I.left), top: px(bottom - 84), width: '140px', height: '84px' });
        showCat(); paint();
        const svg0 = preview.firstChild; if (svg0) { svg0.removeAttribute('width'); svg0.style.height = '100%'; svg0.style.width = '100%'; }
        return;
      }
      showCat();
      if (!v.portrait) {
        const pw = Math.round(v.w * 0.38);
        Object.assign(preview.style, { left: px(m + I.left), top: px(top + 10), width: px(pw), height: px(pw * 0.8) });
        rack.hidden = false; const rt = top + 10 + pw * 0.8 + 34; Object.assign(rack.style, { left: px(m + I.left), top: px(rt), width: px(pw), height: px(Math.max(120, bottom - 96 - rt)) });
        Object.assign(rows.style, { left: px(m + I.left + pw + 24), top: px(top - 8), right: px(m + I.right), bottom: px(m + I.bottom + 96) });
        Object.assign(pressBtn.style, { left: px(v.w - m - I.right - 190), top: px(bottom - 84), width: '190px', height: '84px' });
        if (back) Object.assign(back.style, { left: px(m + I.left), top: px(bottom - 84), width: '140px', height: '84px' });
      } else {
        rack.hidden = true;
        const ph = Math.round(v.h * 0.3);
        Object.assign(preview.style, { left: px((v.w - ph * 1.3) / 2), top: px(top), width: px(ph * 1.3), height: px(ph) });
        Object.assign(rows.style, { left: px(m + I.left), top: px(top + ph + 12), right: px(m + I.right), bottom: px(m + I.bottom + 96) });
        Object.assign(pressBtn.style, { left: px((v.w - 190) / 2 + 80), top: px(bottom - 84), width: '190px', height: '84px' });
        if (back) Object.assign(back.style, { left: px((v.w - 190) / 2 - 90), top: px(bottom - 84), width: '140px', height: '84px' });
      }
      preview.firstChild?.setAttribute('height', String(Math.round(parseFloat(preview.style.height))));
      paint();
      const svg = preview.firstChild; if (svg) { svg.removeAttribute('width'); svg.style.height = '100%'; svg.style.width = '100%'; }
    },
    enter() {
      build(); paint(); this.relayout();
      const id = free ? 'dz.free' : ch === 5 ? 'c5.e6' : 'dz.album';
      line.textContent = ctx.text(id); ctx.say(id);
      // only the story's own sleeve step is a place to resume; the shelf, the Studio and the rest scene are visits
      if (!free && from === 'story') ctx.setPos({ screen: 'designer', ch });
    },
    destroy() { scene.destroy(); },
    state: () => ({ screen: 'designer', line: line.textContent }),
  };
}
