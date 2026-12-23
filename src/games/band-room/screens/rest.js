import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { mountFx } from '../render/fx.js';
import { figureEl, placeFigure, setState } from '../render/group.js';
import { listenerSvg } from '../render/cast-art.js';
import { sleeveSvg, discSvg } from '../render/sleeve.js';
import { place, GAP } from '../layout.js';
import { CHAPTERS, puzzlesOf, pickList } from '../story.js';
import { el, px } from '../board/common.js';
import { createBed, sfxFor } from '../sound-ui.js';
import { CAST } from '../../../cast.js';

const ORDER = ['daddy', 'luke', 'mommy', 'mia', 'audrey'];
/** Where the band stands behind the stand at the rest scene (heads in design units; the feet are set from the strip). */
const REST_ROW = {
  4: { land: { daddy: { x: 455, k: 0.86 }, mommy: { x: 575, k: 0.84 }, audrey: { x: 715, k: 1.12 }, mia: { x: 850, k: 0.84 }, luke: { x: 940, k: 0.78 } }, port: { daddy: { x: 110, k: 0.84 }, mommy: { x: 260, k: 0.82 }, audrey: { x: 400, k: 1.1 }, mia: { x: 560, k: 0.82 }, luke: { x: 670, k: 0.8 } } },
  5: { land: { daddy: { x: 440, k: 0.7 }, luke: { x: 540, k: 0.68 }, mommy: { x: 640, k: 0.7 }, mia: { x: 735, k: 0.68 }, audrey: { x: 835, k: 0.95 }, wren: { x: 935, k: 0.8 } }, port: { daddy: { x: 80, k: 0.7 }, luke: { x: 180, k: 0.68 }, mommy: { x: 280, k: 0.7 }, mia: { x: 380, k: 0.68 }, audrey: { x: 500, k: 0.95 }, wren: { x: 650, k: 0.85 } } },
};

/** The resting scene at the end of a chapter: what she made, and equal choices. */
export function restScreen(ctx, { ch }) {
  const story = ctx.session.story;
  const root = el('section', `screen rest ch-${ch}`); root.dataset.screen = 'rest';
  const host = el('div', 'scene-host calm'); const scene = mountScene(host, CHAPTERS[ch].scene, () => ctx.view()); const fx = mountFx(host, `ch${ch}`, () => ctx.view(), { calm: true });
  const figs = el('div', 'figs');
  const fig = {}; const who5 = ch === 5 ? [...ORDER, 'wren'] : ORDER;
  const kept = () => story.choices[ch]?.pick === 'audrey' && !story.choices[ch]?.mended;
  who5.forEach((w, i) => { const f = figureEl(w, kept() && w !== 'audrey' && w !== 'wren' ? 'shy' : 'glad', { title: w === 'wren' ? 'Mrs. Wren' : CAST[w].name }); f.classList.add('idle-sway'); f.style.animationDelay = `${-i * 0.6}s`; fig[w] = f; figs.append(f); });
  // what she made: the chapter's record big on a lit stand with its disc turning slowly, the rest on a bench below
  const sing = puzzlesOf(ch).map((p) => ctx.session.records.find((r) => r.id === `r-${p.id}`)).filter(Boolean);
  const lp = ctx.session.records.find((r) => r.kind === 'lp' && r.ch === ch);
  const featured = lp || sing[sing.length - 1] || null;
  const others = [...sing, ...(lp ? [lp] : [])].filter((r) => r !== featured);
  const stand = el('div', 'rest-stand');
  const lamp = el('i', 'rest-lamp'); const disc = el('div', 'rest-disc', featured ? discSvg(featured) : ''); const feat = el('div', 'rest-feature', featured ? sleeveSvg(featured, { size: 230, peek: false }) : ''); const ledge = el('i', 'rest-ledge');
  stand.append(lamp, disc, feat, ledge);
  const bench = el('div', 'rest-bench');
  others.slice(-4).forEach((r, i) => { const d = el('div', 'rest-sleeve', sleeveSvg(r, { size: 116, peek: false })); d.style.setProperty('--r', `${(i % 3 - 1) * 4}deg`); bench.append(d); });
  const strip = el('div', 'rest-strip');
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); applyBed(); });
  const shelfBtn = roundButton({ icon: 'shelf', label: 'Shelf', aria: 'Shelf', id: 'shelf', cls: 'shelf-btn' }, () => ctx.go('shelf'));
  const line = el('div', 'rest-line pn'); line.setAttribute('aria-live', 'polite');
  const lpBtn = el('button', 'lp-btn', `<span class="lp-disc"></span><span class="lp-word">LP</span>`, { type: 'button', 'aria-label': lp ? 'Change the sleeve of this LP' : 'Design this chapter\'s LP' });
  lpBtn.dataset.id = 'lp'; lpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.go('designer', { ch, from: 'rest' }); });
  const stay = button({ label: 'Stay and look', icon: 'look', ink: 'teal', w: 190, h: 84, id: 'stay', aria: 'Stay and look' }, () => look(true));
  const nextCh = ch < 5 ? button({ label: 'Next chapter', icon: 'next', ink: 'magenta', w: 190, h: 84, id: 'nextChapter', aria: 'Next chapter' }, () => goNext()) : null;
  const again = ch === 5 ? button({ label: 'Play again', icon: 'play', ink: 'magenta', w: 190, h: 84, id: 'playAgain', aria: 'Play a chapter again' }, () => ctx.go('shelf')) : null;
  const free = button({ label: 'Free play', icon: 'free', ink: 'mustard', w: 190, h: 84, id: 'free', aria: 'Free play' }, () => ctx.go('studio'));
  const baton = kept() ? button({ label: 'Hand over the baton', icon: 'baton', ink: 'ink', w: 230, h: 84, id: 'baton', aria: 'Hand over the baton', cls: 'wide-label' }, () => handOver()) : null;
  const back = roundButton({ icon: 'close', label: 'Back', aria: 'Back', id: 'back', cls: 'back-btn' }, () => look(false)); back.hidden = true;
  const pauseCard = el('div', 'pause-card pn'); pauseCard.hidden = true;
  const buttons = [stay, ...(nextCh ? [nextCh] : []), ...(again ? [again] : []), free, ...(baton ? [baton] : [])];
  root.append(host, stand, bench, figs, strip, line, lpBtn, ...buttons, shelfBtn, home, sound, back, pauseCard);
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
    const vars = { A: CAST[friend].name };
    ctx.say('ci.mend', vars); line.textContent = ctx.text('ci.mend', vars);
    for (const w of ORDER) setState(fig[w], w, 'glad');
    // the chosen friend counts the band in: a bubble over their head ticks 1 2 3 4, one number to a beat
    const fb = fig[friend].getBoundingClientRect(); const rb = root.getBoundingClientRect();
    const bub = el('div', 'count-bubble', '<b></b>'); Object.assign(bub.style, { left: px(fb.left - rb.left + fb.width / 2 - 44), top: px(Math.max(100, fb.top - rb.top - 10)) }); root.append(bub);
    const sfx = sfxFor(ctx);
    [1, 2, 3, 4].forEach((n, i) => setTimeout(() => { if (dead) return; bub.firstChild.textContent = String(n); sfx.drum(n === 1); if (n === 4) setTimeout(() => bub.remove(), 700); }, 250 + i * 500));
    setTimeout(() => { if (dead) return; ctx.say('ci.thanks', {}, { who: friend }); line.textContent = ctx.text('ci.thanks'); }, 3000);
  }
  function relayout() {
    const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
    const bw = v.w - 2 * m - I.left - I.right;
    const widths = buttons.map((b) => (b === baton ? 230 : 190)); const tot = widths.reduce((a, c) => a + c, 0) + (buttons.length - 1) * GAP;
    const bh = v.compact ? 68 : 84; // a phone on its side: one row of shorter buttons, the labels a little narrower
    const oneRow = tot <= bw || (v.compact && tot * 0.82 <= bw);
    // on a phone standing up the long "Hand over the baton" has a row of its own; the others go two by two
    let groups;
    if (oneRow) groups = [buttons];
    else if (v.phone && v.portrait && baton) { const others = buttons.filter((b) => b !== baton); groups = []; for (let i = 0; i < others.length; i += 2) groups.push(others.slice(i, i + 2)); groups.push([baton]); }
    else { const perRow = Math.ceil(buttons.length / 2); groups = [buttons.slice(0, perRow), buttons.slice(perRow)]; }
    const rowsN = groups.length;
    const stripH = rowsN * bh + (rowsN - 1) * GAP + 2 * (v.compact ? 10 : 14) + I.bottom + Math.max(0, m - 14);
    const stripTop = v.h - stripH; const rowY = stripTop + (v.compact ? 10 : 14);
    Object.assign(strip.style, { left: '0', right: '0', top: px(stripTop), height: px(stripH) });
    // the band stands behind: smaller than in the story, feet on the strip
    const c = place(v, { x: 0, y: 0, w: 1, h: 1 }); const stripD = (stripTop - c.y) / c.s;
    const row = REST_ROW[ch === 5 ? 5 : 4][v.portrait ? 'port' : 'land'];
    who5.forEach((w, i) => { const hd = row[w] || { x: 900, y: 440, k: 0.8 }; placeFigure(fig[w], v, { ...hd, y: stripD - 236 * hd.k + 6 }, 10 + (w === 'audrey' ? 6 : i)); });
    Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(sound.style, { left: px(v.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(shelfBtn.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(back.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
    const standing = v.phone && v.portrait; // on a phone standing up the words take a row of their own under the buttons
    if (standing) Object.assign(line.style, { left: px(m + I.left), top: px(m + I.top + 80), right: px(m + I.right), height: '84px', fontSize: '20px' });
    else Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right + 168), height: v.phone ? '104px' : '76px', fontSize: v.phone ? '20px' : '' });
    Object.assign(pauseCard.style, { left: px(m + I.left), right: px(m + I.right), top: px(stripTop + 8), height: px(stripH - 16 - I.bottom) });
    // buttons: equal, in one or more rows on the black strip
    groups.forEach((group, r2) => {
      const ws = oneRow ? group.map((b) => (b === baton ? 230 : 190) * Math.min(1, bw / tot)) : group.map(() => (bw - (group.length - 1) * GAP) / group.length);
      const total = ws.reduce((a, c2) => a + c2, 0) + (group.length - 1) * GAP; let x = (v.w - total) / 2;
      group.forEach((b, i) => { Object.assign(b.style, { left: px(x), top: px(rowY + r2 * (bh + GAP)), width: px(ws[i]), height: `${bh}px` }); x += ws[i] + GAP; });
    });
    const bwEach = 0;
    void bwEach;
    // the stand: the chapter's record, big, lit from above; the bench of the other records under it
    const avail = stripTop - (m + I.top + 90) - (standing ? 80 : 0);
    const F = Math.round(Math.max(150, Math.min(230, avail - 150, v.portrait ? v.w * 0.42 : v.w * 0.3)));
    const sx = m + I.left + 28; const sy = m + I.top + 100 + (standing ? 80 : 0);
    Object.assign(stand.style, { left: px(sx), top: px(sy), width: px(F * 1.5), height: px(F + 22) });
    stand.style.setProperty('--F', `${F}px`);
    const bs = Math.min(116, Math.round(F * 0.52));
    bench.style.setProperty('--bs', `${bs}px`);
    Object.assign(bench.style, { left: px(sx - 6), top: px(sy + F + 34), width: px(Math.max(F * 1.5, bs * 3.2)), height: px(bs + 8) });
    lpBtn.style.cssText = '';
    const lpSize = 88;
    Object.assign(lpBtn.style, { left: px(sx + F * 1.5 + 6), top: px(sy + F - lpSize + 6), width: px(lpSize), height: px(lpSize) });
  }
  function showPause() {
    if (ctx.sitting.pauseShown || ctx.sitting.chapters < 3) return;
    ctx.sitting.pauseShown = true;
    pauseCard.hidden = false; root.classList.add('paused'); for (const b of [...buttons, lpBtn]) b.hidden = true; relayout();
    pauseCard.innerHTML = `<svg class="pause-lamp" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6Q48 6 48 24Q48 34 40 40V48H20V40Q12 34 12 24Q12 6 30 6Z" fill="#EFAE1F" stroke="#17120F" stroke-width="3"/></svg><p>${ctx.text('pause.1')}</p><div class="pause-btns"></div>`;
    const rest = button({ label: 'Rest now', icon: 'rest', ink: 'teal', w: 170, h: 84, id: 'restNow', aria: 'Rest now' }, () => ctx.go('title', {}, { wipe: true }));
    const keep = button({ label: 'Keep going', icon: 'next', ink: 'magenta', w: 190, h: 84, id: 'keepGoing', aria: 'Keep going' }, () => { pauseCard.hidden = true; root.classList.remove('paused'); for (const b of [...buttons, lpBtn]) b.hidden = false; relayout(); });
    rest.style.position = 'relative'; keep.style.position = 'relative';
    pauseCard.querySelector('.pause-btns').append(rest, keep);
    ctx.say('pause.1');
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
