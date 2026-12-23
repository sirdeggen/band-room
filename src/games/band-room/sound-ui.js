import { withMix } from '../../sound.js';
import { once, synth, startSong } from './sound.js';
import { partFreq } from './pitch.js';

/**
 * The small sounds of the interface and the quiet beds of the five rooms (docs/DESIGN.md 7.2, 7.3).
 * All of it is synthesized on the shared mixer. Nothing is ever loud: the loudest event in the
 * game is the solve chord at 0.35.
 */

const { env, osc, noiseBuffer, marimba, bass, flute, drip } = synth;
const t0 = (ctx, time) => (Number.isFinite(time) ? time : ctx.currentTime || 0) + 0.01;

function noiseHit(ctx, dest, time, freq, q, peak, dur, type = 'bandpass') {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const e = env(ctx, time, peak, 0.002, dur);
  src.connect(f); f.connect(e.amp); e.amp.connect(dest);
  src.start(time, Math.random() * 0.5); src.stop(e.until);
}

/** Lift a piece: a noise tick and a wooden sine. */
export function tick(audio) {
  once(120, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    noiseHit(ctx, dest, t, 1800, 4, 0.12, 0.012);
    const e = env(ctx, t, 0.12, 0.003, 0.03); e.amp.connect(dest); osc(ctx, 'sine', 900, t, e.until, e.amp);
  }));
}
/** Land a piece. Slot index nudges the pitch so a bar is a tiny rising scale. */
export function thock(audio, slot = 0, peak = 0.16) {
  once(200, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    const e = env(ctx, t, peak, 0.003, 0.09); e.amp.connect(dest);
    osc(ctx, 'sine', 160 * (1 + 0.03 * slot), t, e.until, e.amp, 90 * (1 + 0.03 * slot));
    noiseHit(ctx, dest, t, 1200, 0.7, peak * 0.4, 0.006, 'lowpass');
  }));
}
export function knock(audio) {
  once(260, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    for (const dt of [0, 0.06]) { const e = env(ctx, t + dt, 0.1, 0.003, 0.07); e.amp.connect(dest); osc(ctx, 'sine', 120, t + dt, e.until, e.amp, 70); }
  }));
}
export function tock(audio) {
  once(140, () => withMix(audio, (ctx, dest, time) => { const t = t0(ctx, time); const e = env(ctx, t, 0.1, 0.003, 0.06); e.amp.connect(dest); osc(ctx, 'sine', 220, t, e.until, e.amp, 140); }));
}
/** A wish card is met: marimba G4 then C5. */
export function cardMet(audio) {
  once(700, () => withMix(audio, (ctx, dest, time) => { const t = t0(ctx, time); marimba(ctx, dest, 392, t, 0.4, 0.2); marimba(ctx, dest, 523.25, t + 0.04, 0.5, 0.2); }));
}
/** Solved: marimba C E G plus flute C5, the loudest sound in the game. */
export function solvedChord(audio) {
  once(1600, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    for (const f of [261.63, 329.63, 392]) marimba(ctx, dest, f, t, 1.2, 0.35 / 1.6);
    flute(ctx, dest, 523.25, t, 1.2, 0.35 / 1.6, null);
  }));
}
export function barFull(audio) {
  once(500, () => withMix(audio, (ctx, dest, time) => { bass(ctx, dest, 65.4, t0(ctx, time), 0.4, 0.12); }));
}
export function hintTone(audio) {
  once(700, () => withMix(audio, (ctx, dest, time) => { const t = t0(ctx, time); flute(ctx, dest, 440, t, 0.3, 0.1, null); flute(ctx, dest, 523.25, t + 0.28, 0.4, 0.1, null); }));
}
/** A tile or pitch tile sounds as its friend's instrument. */
export function notePlay(audio, inst, degree, scale = 0.55) {
  const f = partFreq(inst === 'drum' ? 'marimba' : inst, degree);
  if (!(f > 0)) return;
  once(800, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    if (inst === 'bass') bass(ctx, dest, f, t, 0.5, 0.2 * scale * 1.6);
    else if (inst === 'flute') flute(ctx, dest, f, t, 0.4, 0.2 * scale, null);
    else marimba(ctx, dest, f, t, 0.55, 0.2 * scale * 1.2);
  }));
}
export function drumHit(audio, strong = true) {
  once(300, () => withMix(audio, (ctx, dest, time) => { synth.drum(ctx, dest, t0(ctx, time), strong, 0.2); }));
}
/** Needle drop and the crackle bed that sits under a record. */
export function needleDrop(audio) {
  once(1400, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    noiseHit(ctx, dest, t, 2500, 1.2, 0.12, 0.12);
    crackle(ctx, dest, t + 0.1, 1.2, 40, 0.03);
  }));
}
function crackle(ctx, dest, t, seconds, rate, peak) {
  const n = Math.floor(seconds * rate);
  for (let i = 0; i < n; i += 1) {
    const at = t + (i / rate) + Math.random() / rate * 0.8;
    const fade = 1 - (at - t) / seconds;
    noiseHit(ctx, dest, at, 3000 + Math.random() * 3000, 1, peak * fade * (0.4 + Math.random()), 0.004, 'highpass');
  }
}
export function crackleBed(audio, seconds = 3) { once(seconds * 1000 + 200, () => withMix(audio, (ctx, dest, time) => crackle(ctx, dest, t0(ctx, time), seconds, 25, 0.02))); }
/** The block wipe: eight marimba notes and a sweep. */
export function wipeSound(audio) {
  once(900, () => withMix(audio, (ctx, dest, time) => {
    const t = t0(ctx, time);
    [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25].forEach((f, i) => marimba(ctx, dest, f, t + i * 0.05, 0.25, 0.1 * 1.2));
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2000, t + 0.52);
    const e = env(ctx, t, 0.05, 0.1, 0.42); src.connect(f); f.connect(e.amp); e.amp.connect(dest); src.start(t); src.stop(e.until);
  }));
}
/** A tap on a friend: their instrument plays degree 2. */
export function friendTap(ctx, who) {
  const inst = { audrey: 'marimba', daddy: 'bass', mommy: 'cello', mia: 'flute', luke: 'drum' }[who];
  if (!inst) return;
  if (inst === 'drum') drumHit(ctx.audio, true); else notePlay(ctx.audio, inst === 'cello' ? 'marimba' : inst, 2, 1.1);
  const fact = `f.${who}`;
  if (!ctx.sitting.facts.has(who)) { ctx.sitting.facts.add(who); ctx.say(fact); }
}

/* ------------------------------------------------------------------ beds (7.3) */

/** A quiet bed for one room. Returns { stop, duck(db, ms) }. The bed fades in over 1.5 s. */
export function createBed(audio, room, { on = true } = {}) {
  let master = null; let ctxRef = null; let stopped = false; const timers = []; const nodes = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const later = (fn, ms) => { const id = setTimeout(() => { if (!stopped) fn(); }, ms); timers.push(id); };
  function loopEvery(fn, lo, hi) { const go = () => { if (stopped) return; try { fn(); } catch { /* a bed must not break the game */ } later(go, rnd(lo, hi) * 1000); }; later(go, rnd(lo, hi) * 1000); }
  const noiseLayer = (ctx, type, f, q, peak, f2 = 0) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx); src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = type; filt.frequency.value = f; filt.Q.value = q;
    const g = ctx.createGain(); g.gain.value = peak;
    src.connect(filt); let tail = filt;
    if (f2) { const f3 = ctx.createBiquadFilter(); f3.type = 'lowpass'; f3.frequency.value = f2; filt.connect(f3); tail = f3; }
    tail.connect(g); g.connect(master); src.start(); nodes.push(src, filt, g);
    return { filt, g };
  };
  if (on) {
    withMix(audio, (ctx, dest) => {
      if (stopped) return;
      ctxRef = ctx;
      master = ctx.createGain(); master.gain.setValueAtTime(0.0001, ctx.currentTime); master.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5); master.connect(dest); nodes.push(master);
      const at = () => ctx.currentTime + 0.02;
      if (room === 'ch1') {
        noiseLayer(ctx, 'lowpass', 400, 0.5, 0.015);
        loopEvery(() => { for (let i = 0; i < 3; i += 1) { const e = env(ctx, at() + i * 0.09, 0.01, 0.01, 0.07); e.amp.connect(master); osc(ctx, 'sine', 3200 + Math.random() * 1600, at() + i * 0.09, e.until, e.amp); } }, 7, 15);
      } else if (room === 'ch2') {
        noiseLayer(ctx, 'highpass', 1000, 0.4, 0.03, 7000);
        loopEvery(() => drip(ctx, master, at(), 0.05), 0.4, 1.2);
      } else if (room === 'ch3') {
        const w = noiseLayer(ctx, 'bandpass', 700, 0.8, 0.025);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15; const d = ctx.createGain(); d.gain.value = 200; lfo.connect(d); d.connect(w.filt.frequency); lfo.start(); nodes.push(lfo, d);
        loopEvery(() => noiseHit(ctx, master, at(), 3500, 0.5, 0.01, 0.2, 'highpass'), 6, 6.5);
      } else if (room === 'ch4') {
        const wheel = () => { const t = at(); for (const dt of [0, 0.5, 0.67]) { const tt = t + dt * (60 / 72) * 2; const e = env(ctx, tt, 0.03, 0.004, 0.06); e.amp.connect(master); osc(ctx, 'sine', 80, tt, e.until, e.amp); noiseHit(ctx, master, tt, 2000, 1, 0.01, 0.005); } };
        const id = setInterval(() => { if (!stopped && !bed.muted) wheel(); }, (60 / 72) * 2 * 1000); timers.push(id);
      } else if (room === 'ch5') {
        noiseLayer(ctx, 'lowpass', 350, 0.5, 0.012);
        loopEvery(() => { for (const f of [2900, 3700]) { const e = env(ctx, at(), 0.02, 0.003, 0.15); e.amp.connect(master); osc(ctx, 'sine', f, at(), e.until, e.amp); } }, 12, 25);
        loopEvery(() => marimba(ctx, master, 196, at(), 1.5, 0.03 * 1.2), 55, 65);
      }
    });
  }
  const bed = {
    muted: false,
    duck(db = 6, ms = 600) { if (!master || stopped) return; const g = Math.pow(10, -db / 20); const t = ctxRef.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(g, t, 0.08); later(() => { if (master) master.gain.setTargetAtTime(1, ctxRef.currentTime, 0.4); }, ms); },
    mute(m) { bed.muted = m; if (master && ctxRef) master.gain.setTargetAtTime(m ? 0.15 : 1, ctxRef.currentTime, 0.1); },
    stop() {
      if (stopped) return; stopped = true;
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      try { if (master && ctxRef) { master.gain.cancelScheduledValues(ctxRef.currentTime); master.gain.setTargetAtTime(0.0001, ctxRef.currentTime, 0.4); } } catch { /* ended */ }
      setTimeout(() => nodes.forEach((n) => { try { n.stop?.(); } catch { /* ended */ } try { n.disconnect?.(); } catch { /* gone */ } }), 1800);
    },
  };
  return bed;
}

/** Everything a screen plays, behind the sound switch. */
export function sfxFor(ctx) {
  const on = () => ctx.session.settings.sound !== false;
  const w = (fn) => (...a) => { if (on()) fn(ctx.audio, ...a); };
  return { tick: w(tick), thock: w(thock), knock: w(knock), tock: w(tock), cardMet: w(cardMet), barFull: w(barFull), hint: w(hintTone), wipe: w(wipeSound), needle: w(needleDrop), solved: (...a) => solvedChord(ctx.audio, ...a), note: (...a) => notePlay(ctx.audio, ...a), drum: (s) => drumHit(ctx.audio, s) };
}
void startSong;
