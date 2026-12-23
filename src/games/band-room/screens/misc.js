import { button, roundButton } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { figureEl } from '../render/group.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { el, px } from '../board/common.js';
import { resetStory } from '../save.js';
import { GAP } from '../layout.js';

/** S13: "Start the story again?" It asks once, with a picture and the voice. */
export function confirmScreen(ctx) {
  const root = el('section', 'screen confirm'); root.dataset.screen = 'confirm';
  const host = el('div', 'scene-host'); const scene = mountScene(host, 'title', () => ctx.view());
  const dim = el('div', 'dim');
  const card = el('div', 'confirm-card pn');
  const text = ctx.text('t.new');
  card.innerHTML = `<div class="shelf-pic"><svg viewBox="0 0 200 90" aria-hidden="true"><rect x="6" y="64" width="188" height="10" fill="#17120F"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${16 + i * 34}" y="${22 + (i % 2) * 6}" width="26" height="42" fill="${['#0C8087', '#EFAE1F', '#DF1F78', '#0C8087', '#EFAE1F'][i]}" stroke="#17120F" stroke-width="3"/>`).join('')}<path d="M100 8v10M92 14l8 8 8-8" fill="none" stroke="#17120F" stroke-width="3.5" stroke-linecap="round"/></svg></div><p class="confirm-text">${text}</p>`;
  const keep = button({ label: 'Keep playing', icon: 'back', ink: 'teal', w: 230, h: 84, id: 'keepPlaying', aria: 'Keep playing' }, () => ctx.go('title', {}, { wipe: false }));
  const again = button({ label: 'Start again', icon: 'turn', ink: 'magenta', w: 230, h: 84, id: 'confirmNew', aria: 'Start again' }, () => {
    ctx.session = Object.assign(ctx.session, resetStory(ctx.session)); ctx.save(); ctx.go('title', {}, { wipe: false });
  });
  root.append(host, dim, card, keep, again);
  const onKey = (e) => { if (e.key === 'Escape') ctx.go('title', {}, { wipe: false }); };
  window.addEventListener('keydown', onKey);
  return {
    el: root,
    relayout() {
      const v = ctx.view(); const w = Math.min(560, v.w - 40); const h = 360;
      Object.assign(card.style, { left: px((v.w - w) / 2), top: px((v.h - h) / 2 - 40), width: px(w), height: px(h) });
      Object.assign(keep.style, { left: px(v.w / 2 - 230 - GAP / 2), top: px((v.h - h) / 2 - 40 + h - 84 - 24), width: '230px', height: '84px' });
      Object.assign(again.style, { left: px(v.w / 2 + GAP / 2), top: px((v.h - h) / 2 - 40 + h - 84 - 24), width: '230px', height: '84px' });
      if (w < 480) { /* narrow: stack nothing; the two buttons are 190 wide */ keep.style.width = '190px'; again.style.width = '190px'; keep.style.left = px(v.w / 2 - 190 - GAP / 2); }
    },
    enter() { ctx.say('t.new'); },
    destroy() { scene.destroy(); window.removeEventListener('keydown', onKey); },
    state: () => ({ screen: 'confirm', line: text }),
  };
}

/** S12: the grown-ups note. */
export function aboutScreen(ctx) {
  const root = el('section', 'screen about'); root.dataset.screen = 'about';
  const host = el('div', 'scene-host'); const scene = mountScene(host, 'hub', () => ctx.view());
  const panel = el('div', 'about-panel pn');
  panel.innerHTML = `<div class="about-scroll">
    <h1>For grown-ups</h1>
    <h2>What this teaches</h2><p>A steady beat. Rhythm values: ta, ti-ti, rest and ta-a. Layers, and how to give each part its own space. Call and response, ostinato, a five-note (pentatonic) scale, the shape of a tune, simple song form, reading a short rhythm. Underneath it: making room for others and taking turns.</p>
    <h2>Something to talk about</h2><p>"When two friends want to play at once, what could you do so both are heard?"</p>
    <h2>Something to do away from the screen</h2><p>Clap a steady beat together. One of you claps ta, ti-ti, ta, rest and the other claps it back. Then swap who leads.</p>
    <h2>Voice</h2><div class="voice-row"></div><p class="fineprint">${VOICE_CREDIT}</p>
    <h2>Credits</h2><p>Fonts: Righteous and Andika (SIL Open Font Licence). Tunes: Twinkle, Twinkle; Mary Had a Little Lamb; Hot Cross Buns; Are You Sleeping (all traditional). All pictures and sounds are drawn and made by the game itself. Mrs. Wren is an invented character.</p>
    <h2>About the save</h2><p>Everything is kept on this device. Nothing is sent anywhere.</p></div>`;
  const aud = figureEl('audrey', 'glad', { title: 'Audrey', cls: 'about-aud' });
  const close = roundButton({ icon: 'close', label: 'Close', size: 72, aria: 'Close', id: 'close', cls: 'about-close' }, () => ctx.go('title', {}, { wipe: false }));
  const voice = button({ label: ctx.session.settings.voice ? 'Voice on' : 'Voice off', icon: ctx.session.settings.voice ? 'speaker' : 'mute', ink: ctx.session.settings.voice ? 'teal' : 'ink', w: 190, h: 84, id: 'voice', aria: 'Voice' }, () => {
    ctx.session.settings.voice = !ctx.session.settings.voice; ctx.save(); if (!ctx.session.settings.voice) ctx.speech.cancel();
    voice.remove(); const nv = makeVoice(); panel.querySelector('.voice-row').append(nv);
  });
  function makeVoice() { return voice; }
  panel.querySelector('.voice-row').append(voice);
  voice.style.position = 'relative';
  root.append(host, aud, panel, close);
  return {
    el: root,
    relayout() {
      const v = ctx.view(); const m = 20; const I = v.insets;
      const a = Math.round(Math.min(v.portrait ? 300 : 360, v.h * 0.4));
      const w = Math.min(v.w - 2 * m - I.left - I.right - (v.portrait ? 0 : a * 0.55), 780);
      const h = Math.min(v.h - 2 * m - I.top - I.bottom - (v.portrait ? a * 0.62 : 0), 640);
      const left = v.portrait ? (v.w - w) / 2 : m + I.left;
      Object.assign(panel.style, { left: px(left), top: px(I.top + m + 12), width: px(w), height: px(h) });
      Object.assign(close.style, { left: px(left + w - 60), top: px(I.top + m - 16), width: '72px', height: '72px' });
      Object.assign(aud.style, { left: px(v.w - a * 0.865 - 6 - I.right), top: px(v.h - a - 4 - I.bottom), width: px(a * 0.865), height: px(a), zIndex: 0 });
    },
    destroy() { scene.destroy(); },
    state: () => ({ screen: 'about', line: '' }),
  };
}
