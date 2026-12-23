import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { floorPath } from '../render/scene-title.js';
import { lettering, titleWords } from '../render/lettering.js';
import { GROUPS, figureEl, placeFigure } from '../render/group.js';
import { cover, titleLayout, place } from '../layout.js';
import { CHAPTERS } from '../story.js';
import { PUZZLE_BY_ID } from '../puzzles.js';

import { friendTap } from '../sound-ui.js';
import { shapeSvg } from '../render/ui-art.js';
import { FRIEND_BY_ID } from '../pitch.js';

const ORDER = ['daddy', 'luke', 'mommy', 'mia', 'audrey'];

/** Where Continue would take her, in words. */
export function whereWords(session) {
  const s = session.story;
  const migrated = !Object.keys(s.solved).length && session.records.length > 0 && !s.seen.chapters.length;
  if (migrated) return 'Your songs are on the shelf';
  const ch = Math.min(5, s.chapter);
  const ps = PUZZLE_BY_ID[s.pos.puzzle];
  if (ps && s.pos.screen === 'puzzle') return `Chapter ${ps.ch}: ${ps.name}`;
  const open = Object.keys(s.solved).length;
  if (open >= 16) return 'Live at Maple House';
  const next = [...Object.keys(PUZZLE_BY_ID)].find((id) => !s.solved[id]);
  const np = PUZZLE_BY_ID[next];
  return np ? `Chapter ${np.ch}: ${np.name}` : `Chapter ${ch}: ${CHAPTERS[ch].title}`;
}

export function titleScreen(ctx) {
  const el = document.createElement('section');
  el.className = 'screen title';
  el.dataset.screen = 'title';
  const save = ctx.hasSave();
  let view = ctx.view();
  const host = document.createElement('div'); host.className = 'scene-host';
  const scene = mountScene(host, 'title', () => ctx.view());
  const discLabel = document.createElement('div'); discLabel.className = 'disc-label';
  discLabel.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="#DF1F78"/><circle r="92" fill="none" stroke="#17120F" stroke-width="2.4"/><circle r="60" fill="none" stroke="#F3E8CE" stroke-width="2" stroke-dasharray="3 6"/><path id="tpath" d="M-74 0A74 74 0 1 1 74 0A74 74 0 1 1 -74 0" fill="none"/><text font-family="Righteous, sans-serif" font-size="19" fill="#17120F" letter-spacing="3"><textPath href="#tpath" startOffset="2%">BAND ROOM  ·  33⅓ RPM  ·  EVERYBODY PLAYS</textPath></text><circle r="22" fill="#F3E8CE"/><circle r="9" fill="#17120F"/></svg>`;
  const figs = document.createElement('div'); figs.className = 'figs';
  const figEls = {};
  const names = { audrey: 'Audrey', daddy: 'Daddy', mommy: 'Mommy', mia: 'Mia', luke: 'Luke' };
  ORDER.forEach((who, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'figure fig-btn'; b.dataset.who = who; b.setAttribute('aria-label', names[who]); b.style.animationDelay = `${-i * 0.7}s`;
    b.innerHTML = figureEl(who, who === 'audrey' ? 'glad' : 'idle').innerHTML; b.dataset.state = who === 'audrey' ? 'glad' : 'idle';
    figEls[who] = b; figs.append(b);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); friendTap(ctx, who); });
  });
  // the band's sounds as five big shapes, printed in their friends' inks, that light up one after another in time
  const beat = document.createElement('div'); beat.className = 'beat-strip'; beat.setAttribute('aria-hidden', 'true');
  ['luke', 'daddy', 'mommy', 'mia', 'audrey'].forEach((w, i) => { const f = FRIEND_BY_ID[w]; const d = document.createElement('i'); d.innerHTML = shapeSvg(f.shape, f.ink, f.tint, { w: 80, h: 80, id: `t${w}` }); d.style.animationDelay = `${i * 0.5}s`; beat.append(d); });
  const lettr = document.createElement('svg');
  const letterHost = document.createElement('div'); letterHost.className = 'lettering';
  const floor = document.createElement('div'); floor.className = 'floor';
  // a one-second press on the game's name opens the grown-ups note
  const hold = document.createElement('div'); hold.className = 'letter-hit'; let holdTimer = 0;
  hold.addEventListener('pointerdown', () => { clearTimeout(holdTimer); holdTimer = setTimeout(() => ctx.go('about', {}, { wipe: false }), 1000); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) hold.addEventListener(t, () => clearTimeout(holdTimer));
  const tab = document.createElement('div'); tab.className = 'tab-note';
  const tabText = save ? whereWords(ctx.session) : '';
  tab.innerHTML = `${save ? `<div class="where"></div>` : ''}<div class="caption"><span class="cap-text"></span></div>`;
  if (save) tab.querySelector('.where').textContent = tabText;
  const caption = ctx.text(save ? 't.continue' : 't.begin');
  tab.querySelector('.cap-text').textContent = caption;

  const bPrimary = button({ label: save ? 'Continue' : 'Begin', icon: save ? 'play' : 'begin', ink: 'magenta', w: 300, h: 84, id: save ? 'continue' : 'begin', cls: 'primary' }, () => go());
  const bNew = save ? button({ label: 'New game', icon: 'plus', ink: 'ink', w: 200, h: 84, id: 'newGame' }, () => ctx.go('confirm')) : null;
  const bShelf = button({ label: 'Shelf', icon: 'shelf', ink: 'teal', w: 150, h: 84, id: 'shelf' }, () => ctx.go('shelf'));
  const bStudio = button({ label: 'Studio', icon: 'studio', ink: 'mustard', w: 150, h: 84, id: 'studio' }, () => ctx.go('studio'));
  const bAbout = roundButton({ icon: 'grownups', label: 'Grown-ups', size: 72, aria: 'Grown-ups', id: 'about', cls: 'about-btn' }, () => ctx.go('about', {}, { wipe: false }));
  const bHome = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const bSound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => {
    ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); ctx.applySound?.();
    bSound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC');
  });
  const bSpeak = roundButton({ icon: 'speaker', label: 'Hear', size: 64, aria: 'Hear it again', id: 'speaker', cls: 'speak-btn' }, () => ctx.speak(caption, 'narrator'));
  bSpeak.classList.add('title-speak');
  el.append(host, discLabel, beat, letterHost, hold, figs, floor, tab, bPrimary, ...(bNew ? [bNew] : []), bShelf, bStudio, bAbout, bHome, bSound, bSpeak);

  function go() {
    const s = ctx.session.story;
    if (!save) { ctx.setPos({ screen: 'opening', ch: 1, step: 0 }); ctx.go('story', { ch: 1, step: 0 }); return; }
    const p = s.pos;
    ctx.resumeStory();
  }

  function relayout() {
    view = ctx.view();
    const L = titleLayout(view, { hasSave: save });
    const c = cover(view.design, view.w, view.h);
    const grp = view.portrait ? GROUPS.title.port : GROUPS.title.land;
    ORDER.forEach((who, i) => placeFigure(figEls[who], view, grp[who], 10 + i));
    // lettering svg covers the design space
    const w = view.design.w * c.s; const h = view.design.h * c.s;
    Object.assign(letterHost.style, { left: `${c.ox}px`, top: `${c.oy}px`, width: `${w}px`, height: `${h}px` });
    const lb = view.portrait ? { x: 70, y: 96, w: 560, h: 290 } : { x: 116, y: 20, w: 520, h: 250 };
    Object.assign(hold.style, { left: `${c.ox + lb.x * c.s}px`, top: `${c.oy + lb.y * c.s}px`, width: `${lb.w * c.s}px`, height: `${lb.h * c.s}px` });
    letterHost.innerHTML = `<svg viewBox="0 0 ${view.design.w} ${view.design.h}" width="${w}" height="${h}" role="img" aria-label="Band Room" overflow="visible">${lettering(titleWords(view.portrait), 'tl')}</svg>`;
    const bs = place(view, view.portrait ? { x: 380, y: 500, w: 340, h: 70 } : { x: 600, y: 112, w: 400, h: 86 });
    Object.assign(beat.style, { left: `${bs.x}px`, top: `${bs.y}px`, width: `${bs.w}px`, height: `${bs.h}px` });
    const dc = view.portrait ? { x: 440, y: 575 } : { x: 640, y: 365 };
    discLabel.hidden = view.portrait; // in portrait the vinyl O of ROOM is the record; a second one half behind Audrey read as a stray shape
    const dd = 190 * c.s;
    Object.assign(discLabel.style, { width: `${dd}px`, height: `${dd}px`, left: `${c.ox + dc.x * c.s - dd / 2}px`, top: `${c.oy + dc.y * c.s - dd / 2}px` });
    // floor wedge
    const vx0 = -c.ox / c.s; const vy0 = -c.oy / c.s; const vx1 = (view.w - c.ox) / c.s; const vy1 = (view.h - c.oy) / c.s;
    Object.assign(floor.style, { left: '0', top: '0', width: `${view.w}px`, height: `${view.h}px` });
    floor.innerHTML = `<svg viewBox="${-c.ox / c.s} ${-c.oy / c.s} ${view.w / c.s} ${view.h / c.s}" width="${view.w}" height="${view.h}" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="fdots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="1.9" fill="#17120F"/></pattern><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fm"><rect x="${vx0}" y="${view.portrait ? 740 : 580}" width="${vx1 - vx0}" height="${view.portrait ? 90 : 90}" fill="url(#fg)" transform="scale(1,-1) translate(0 ${-2 * (view.portrait ? 785 : 625)})"/></mask></defs><path d="${floorPath(view.portrait, { x0: vx0, x1: vx1, y1: vy1 })}" fill="#17120F"/><path d="${floorPath(view.portrait, { x0: vx0, x1: vx1, y1: vy1 })}" transform="translate(0 -22)" fill="url(#fdots)" mask="url(#fm)" opacity=".9"/></svg>`;
    // buttons
    const B = L.buttons;
    const put = (b, r) => Object.assign(b.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    put(bPrimary, B.primary); if (bNew) put(bNew, B.newGame); put(bShelf, B.shelf); put(bStudio, B.studio);
    put(bAbout, L.about); put(bHome, L.home); put(bSound, L.sound);
    // caption tab sits under the lettering on the teal block
    const t = place(view, view.portrait ? { x: 40, y: 374, w: 490, h: 100 } : { x: 44, y: 258, w: 340, h: 100 });
    Object.assign(tab.style, { left: `${t.x}px`, top: `${t.y}px`, width: `${Math.min(t.w, view.w - t.x - 90)}px` });
    Object.assign(bSpeak.style, { left: `${t.x + Math.min(t.w, view.w - t.x - 90) - 76}px`, top: `${t.y + (save ? 38 : 4)}px` });
    if (view.phone) {
      // on a phone the caption rides the black band above the buttons, where it covers no face
      const m = Math.round(12 * view.u); const tw = view.w - 2 * m;
      Object.assign(tab.style, { left: `${m}px`, width: `${tw}px`, top: '0px' });
      const th = tab.offsetHeight; const ty = Math.max(0, B.primary.y - th - 8);
      tab.style.top = `${ty}px`;
      Object.assign(bSpeak.style, { left: `${m + tw - 76}px`, top: `${ty + (save ? 36 : 4)}px` });
    }
    el.style.setProperty('--u', view.u);
  }

  return {
    el, relayout,
    enter() { ctx.speak(caption, 'narrator'); },
    destroy() { scene.destroy(); },
    state: () => ({ screen: 'title', line: caption }),
  };
}
