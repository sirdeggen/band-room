import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { floorPath } from '../render/scene-title.js';
import { lettering, titleWords } from '../render/lettering.js';
import { figureEl, placeFigure } from '../render/group.js';
import { frameOf } from '../layout.js';
import { ORDER as FIG_ORDER, titleGeometry, titleView } from '../title-geom.js';
import { CHAPTERS } from '../story.js';
import { PUZZLE_BY_ID } from '../puzzles.js';

import { friendTap } from '../sound-ui.js';
import { shapeSvg } from '../render/ui-art.js';
import { FRIEND_BY_ID } from '../pitch.js';

const ORDER = FIG_ORDER;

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
  const tview = () => titleView(ctx.view());
  let view = tview();
  const host = document.createElement('div'); host.className = 'scene-host';
  const scene = mountScene(host, 'title', tview);
  const discLabel = document.createElement('div'); discLabel.className = 'disc-label';
  discLabel.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="#DF1F78"/><circle r="92" fill="none" stroke="#17120F" stroke-width="2.4"/><circle r="60" fill="none" stroke="#F3E8CE" stroke-width="2" stroke-dasharray="3 6"/><path id="tpath" d="M-74 0A74 74 0 1 1 74 0A74 74 0 1 1 -74 0" fill="none"/><text font-family="Righteous, sans-serif" font-size="19" fill="#17120F" letter-spacing="3"><textPath href="#tpath" startOffset="2%">BAND ROOM  ·  33⅓ RPM  ·  EVERYBODY PLAYS</textPath></text><circle r="22" fill="#F3E8CE"/><circle r="9" fill="#17120F"/></svg>`;
  const figs = document.createElement('div'); figs.className = 'figs';
  const figEls = {}; const hitEls = {};
  const names = { audrey: 'Audrey', daddy: 'Daddy', mommy: 'Mommy', mia: 'Mia', luke: 'Luke' };
  // the friends are drawn in the picture (no tap there); each has its own tap target, which relayout keeps whole in the window
  ORDER.forEach((who, i) => {
    const art = figureEl(who, who === 'audrey' ? 'glad' : 'idle', { cls: 'fig-art' }); art.dataset.who = who; art.setAttribute('aria-hidden', 'true'); art.style.animationDelay = `${-i * 0.7}s`;
    figEls[who] = art; figs.append(art);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fig-hit'; b.dataset.who = who; b.dataset.id = `friend-${who}`; b.setAttribute('aria-label', names[who]);
    hitEls[who] = b; figs.append(b);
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
    view = tview();
    let G = titleGeometry(view, { hasSave: save });
    const L = G.L; const c = G.frame;
    ORDER.forEach((who, i) => placeFigure(figEls[who], view, G.heads[who], 10 + i));
    // lettering svg covers the design space
    const w = view.design.w * c.s; const h = view.design.h * c.s;
    Object.assign(letterHost.style, { left: `${c.ox}px`, top: `${c.oy}px`, width: `${w}px`, height: `${h}px` });
    const px = (e, r) => Object.assign(e.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    px(hold, G.hold);
    letterHost.innerHTML = `<svg viewBox="0 0 ${view.design.w} ${view.design.h}" width="${w}" height="${h}" role="img" aria-label="Band Room" overflow="visible">${lettering(titleWords(view.portrait), 'tl')}</svg>`;
    px(beat, G.beat); beat.hidden = !!view.compact;
    discLabel.hidden = G.disc.hidden; // in portrait the vinyl O of ROOM is the record; a second one half behind Audrey read as a stray shape
    Object.assign(discLabel.style, { width: `${G.disc.d}px`, height: `${G.disc.d}px`, left: `${G.disc.x}px`, top: `${G.disc.y}px` });
    // floor wedge
    const vx0 = -c.ox / c.s; const vy0 = -c.oy / c.s; const vx1 = (view.w - c.ox) / c.s; const vy1 = (view.h - c.oy) / c.s;
    Object.assign(floor.style, { left: '0', top: '0', width: `${view.w}px`, height: `${view.h}px` });
    floor.innerHTML = `<svg viewBox="${-c.ox / c.s} ${-c.oy / c.s} ${view.w / c.s} ${view.h / c.s}" width="${view.w}" height="${view.h}" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="fdots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="1.9" fill="#17120F"/></pattern><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fm"><rect x="${vx0}" y="${view.portrait ? 740 : 580}" width="${vx1 - vx0}" height="${view.portrait ? 90 : 90}" fill="url(#fg)" transform="scale(1,-1) translate(0 ${-2 * (view.portrait ? 785 : 625)})"/></mask></defs><path d="${floorPath(view.portrait, { x0: vx0, x1: vx1, y1: vy1 })}" fill="#17120F"/><path d="${floorPath(view.portrait, { x0: vx0, x1: vx1, y1: vy1 })}" transform="translate(0 -22)" fill="url(#fdots)" mask="url(#fm)" opacity=".9"/></svg>`;
    // buttons
    const B = L.buttons;
    put(bPrimary, B.primary); if (bNew) put(bNew, B.newGame); put(bShelf, B.shelf); put(bStudio, B.studio);
    put(bAbout, L.about); put(bHome, L.home); put(bSound, L.sound);
    // the note: its height depends on how the words wrap here, so measure it and place the friends' targets with the real height
    Object.assign(tab.style, { left: `${G.tab.x}px`, top: `${G.tab.y}px`, width: `${G.tab.w}px`, minHeight: '0' });
    const th = tab.offsetHeight;
    if (th && Math.abs(th - G.tab.h) > 1) G = titleGeometry(view, { hasSave: save, tabH: th });
    Object.assign(tab.style, { left: `${G.tab.x}px`, top: `${G.tab.y}px`, width: `${G.tab.w}px`, minHeight: `${G.tab.h}px` });
    put(bSpeak, G.speak);
    for (const who of ORDER) put(hitEls[who], G.hits[who]);
    el.style.setProperty('--u', view.u);
  }
  const put = (b, r) => Object.assign(b.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });

  return {
    el, relayout,
    enter() { ctx.speak(caption, 'narrator'); },
    destroy() { scene.destroy(); },
    state: () => ({ screen: 'title', line: caption }),
  };
}
