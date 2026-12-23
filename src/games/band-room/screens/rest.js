import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { mountFx } from '../render/fx.js';
import { GROUPS, figureEl, placeFigure, setState } from '../render/group.js';
import { listenerSvg } from '../render/cast-art.js';
import { sleeveSvg } from '../render/sleeve.js';
import { place, GAP } from '../layout.js';
import { CHAPTERS, puzzlesOf, pickList } from '../story.js';
import { el, px } from '../board/common.js';
import { createBed } from '../sound-ui.js';
import { CAST } from '../../../cast.js';

const ORDER = ['daddy', 'luke', 'mommy', 'mia', 'audrey'];

/** The resting scene at the end of a chapter: what she made, and equal choices. */
export function restScreen(ctx, { ch }) {
  const story = ctx.session.story;
  const root = el('section', `screen rest ch-${ch}`); root.dataset.screen = 'rest';
  const host = el('div', 'scene-host calm'); const scene = mountScene(host, CHAPTERS[ch].scene, () => ctx.view()); const fx = mountFx(host, `ch${ch}`, () => ctx.view(), { calm: true });
  const figs = el('div', 'figs');
  const fig = {}; const who5 = ch === 5 ? [...ORDER, 'wren'] : ORDER;
  const kept = () => story.choices[ch]?.pick === 'audrey' && !story.choices[ch]?.mended;
  who5.forEach((w, i) => { const f = figureEl(w, kept() && w !== 'audrey' && w !== 'wren' ? 'shy' : 'glad', { title: w === 'wren' ? 'Mrs. Wren' : CAST[w].name }); f.classList.add('idle-sway'); f.style.animationDelay = `${-i * 0.6}s`; fig[w] = f; figs.append(f); });
  const records = el('div', 'rest-records');
  const sing = puzzlesOf(ch).map((p) => ctx.session.records.find((r) => r.id === `r-${p.id}`)).filter(Boolean);
  const lp = ctx.session.records.find((r) => r.kind === 'lp' && r.ch === ch);
  [...sing, ...(lp ? [lp] : [])].forEach((r, i) => { const d = el('div', 'rest-sleeve', sleeveSvg(r, { size: 120, peek: false })); d.style.setProperty('--r', `${(i - 2) * 5}deg`); records.append(d); });
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); applyBed(); });
  const shelfBtn = roundButton({ icon: 'shelf', label: 'Shelf', aria: 'Shelf', id: 'shelf', cls: 'shelf-btn' }, () => ctx.go('shelf'));
  const line = el('div', 'rest-line pn'); line.setAttribute('aria-live', 'polite');
  const lpBtn = el('button', 'lp-btn', `<span class="lp-disc"></span><span class="lp-word">LP</span>`, { type: 'button', 'aria-label': lp ? 'Change the sleeve of this LP' : 'Design this chapter\'s LP' });
  lpBtn.dataset.id = 'lp'; lpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.go('designer', { ch, from: 'rest' }); });
  const stay = button({ label: 'Stay and look', icon: 'look', ink: 'teal', w: 190, h: 84, id: 'stay', aria: 'Stay and look' }, () => look(true));
  const nextCh = ch < 5 ? button({ label: 'Next chapter', icon: 'next', ink: 'magenta', w: 190, h: 84, id: 'nextChapter', aria: 'Next chapter' }, () => goNext()) : null;
  const free = button({ label: 'Free play', icon: 'free', ink: 'mustard', w: 190, h: 84, id: 'free', aria: 'Free play' }, () => ctx.go('studio'));
  const baton = kept() ? button({ label: 'Hand over the baton', icon: 'baton', ink: 'ink', w: 230, h: 84, id: 'baton', aria: 'Hand over the baton', cls: 'wide-label' }, () => handOver()) : null;
  const back = roundButton({ icon: 'close', label: 'Back', aria: 'Back', id: 'back', cls: 'back-btn' }, () => look(false)); back.hidden = true;
  const pauseCard = el('div', 'pause-card pn'); pauseCard.hidden = true;
  const buttons = [stay, ...(nextCh ? [nextCh] : []), free, ...(baton ? [baton] : [])];
  root.append(host, records, figs, line, lpBtn, ...buttons, shelfBtn, home, sound, back, pauseCard);
  let bed = null; let lookMode = false; let dead = false;
  function applyBed() { bed?.stop(); bed = createBed(ctx.audio, `ch${ch}`, { on: ctx.session.settings.sound }); }
  function look(on) {
    lookMode = on; root.classList.toggle('looking', on); back.hidden = !on;
    for (const b of [line, lpBtn, ...buttons, shelfBtn]) b.hidden = on;
  }
  function goNext() {
    ctx.sitting.chapters = ctx.sitting.chapters;
    ctx.setPos({ screen: 'opening', ch: ch + 1, step: 0 }); ctx.go('story', { ch: ch + 1, step: 0 });
  }
  function handOver() {
    const c = story.choices[ch]; const friend = pickList(story.led).friends[0];
    story.choices[ch] = { ...c, mended: true, by: friend }; story.led[friend] = Math.min(9, (story.led[friend] || 0) + 1);
    for (const r of ctx.session.records) if (r.kind === 'single' && puzzlesOf(ch).some((p) => `r-${p.id}` === r.id) || (r.kind === 'lp' && r.ch === ch)) r.credits = { countedIn: ['audrey', friend] };
    ctx.save();
    baton.hidden = true;
    ctx.say('ci.mend'); line.textContent = ctx.text('ci.mend');
    for (const w of ORDER) setState(fig[w], w, 'glad');
    setTimeout(() => { if (dead) return; ctx.say('ci.thanks', {}, { who: friend }); line.textContent = ctx.text('ci.thanks'); }, 2600);
  }
  function relayout() {
    const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
    const grp = GROUPS.stage[v.portrait ? 'port' : 'land'];
    who5.forEach((w, i) => {
      let head = grp[w] || { x: 880, y: 470, k: 1.1 };
      if (ch === 5) head = v.portrait ? ({ daddy: { x: 90, y: 560, k: 0.85 }, luke: { x: 190, y: 600, k: 0.8 }, mommy: { x: 290, y: 610, k: 0.85 }, mia: { x: 470, y: 620, k: 0.85 }, audrey: { x: 380, y: 550, k: 1.15 }, wren: { x: 640, y: 600, k: 0.95 } }[w]) : ({ daddy: { x: 90, y: 505, k: 0.95 }, luke: { x: 215, y: 530, k: 0.9 }, mommy: { x: 335, y: 510, k: 0.95 }, mia: { x: 455, y: 530, k: 0.92 }, audrey: { x: 620, y: 475, k: 1.35 }, wren: { x: 870, y: 455, k: 1.1 } }[w]);
      placeFigure(fig[w], v, { ...head, y: head.y - 30 }, 10 + (w === 'audrey' ? 6 : i));
    });
    const bar = 84 + 2 * 16; const rowY = v.h - m - I.bottom - 84;
    Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(sound.style, { left: px(v.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(shelfBtn.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(back.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right + 168), height: '76px' });
    const n = buttons.length; const bw = (v.w - 2 * m - I.left - I.right - (n - 1) * GAP);
    const widths = buttons.map((b) => (b === baton ? 230 : 190)); const tot = widths.reduce((a, b) => a + b, 0) + (n - 1) * GAP;
    const scaleW = Math.min(1, bw / tot);
    let x = (v.w - tot * scaleW) / 2;
    buttons.forEach((b, i) => { const w = widths[i] * scaleW; Object.assign(b.style, { left: px(x), top: px(rowY), width: px(w), height: '84px' }); x += w + GAP; });
    const lpSize = 104;
    Object.assign(lpBtn.style, { left: px(v.portrait ? v.w - lpSize - m - I.right : v.w - m - I.right - lpSize - 4), top: px(v.portrait ? rowY - lpSize - 22 : rowY - lpSize - 24), width: px(lpSize), height: px(lpSize) });
    const rs = place(v, v.portrait ? { x: 40, y: 780, w: 680, h: 120 } : { x: 60, y: 580, w: 520, h: 120 });
    Object.assign(records.style, { left: px(rs.x), top: px(Math.min(rs.y, rowY - 140)), width: px(rs.w), height: '130px' });
    void bar;
  }
  function showPause() {
    if (ctx.sitting.pauseShown || ctx.sitting.chapters < 3) return;
    ctx.sitting.pauseShown = true;
    pauseCard.hidden = false;
    pauseCard.innerHTML = `<svg class="pause-lamp" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6Q48 6 48 24Q48 34 40 40V48H20V40Q12 34 12 24Q12 6 30 6Z" fill="#EFAE1F" stroke="#17120F" stroke-width="3"/></svg><p>${ctx.text('pause.1')}</p><div class="pause-btns"></div>`;
    const rest = button({ label: 'Rest now', icon: 'rest', ink: 'teal', w: 200, h: 84, id: 'restNow', aria: 'Rest now' }, () => ctx.go('title', {}, { wipe: true }));
    const keep = button({ label: 'Keep going', icon: 'next', ink: 'magenta', w: 200, h: 84, id: 'keepGoing', aria: 'Keep going' }, () => { pauseCard.hidden = true; });
    rest.style.position = 'relative'; keep.style.position = 'relative';
    pauseCard.querySelector('.pause-btns').append(rest, keep);
    ctx.say('pause.1');
    for (const b of [...buttons, lpBtn, shelfBtn]) b.dataset.dim = '1';
  }
  return {
    el: root, relayout,
    enter() {
      applyBed(); relayout();
      ctx.setPos({ screen: 'rest', ch, step: 0 });
      line.textContent = ctx.text('rest.text'); ctx.say('rest.text');
      const key = `rest${ch}`;
      if (!ctx.sitting[key]) { ctx.sitting[key] = true; ctx.sitting.chapters += 1; }
      setTimeout(() => { if (!dead) showPause(); }, 1200);
    },
    destroy() { dead = true; bed?.stop(); fx.destroy(); scene.destroy(); },
    pause() { bed?.stop(); }, resume() { applyBed(); },
    state: () => ({ screen: pauseCard.hidden ? 'rest' : 'pause', line: line.textContent, chapter: ch }),
  };
  void lookMode; void CHAPTERS;
}
