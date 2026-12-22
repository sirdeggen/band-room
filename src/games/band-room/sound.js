import { loop } from '../../kit/motion.js';
import { HOLD_MS, withMix } from '../../sound.js';
import {
  LEAD,
  LOOKAHEAD,
  TICK_MS,
  beatAt,
  beatGrid,
  beatSeconds,
  takeWindow,
} from './clock.js';
import { partFreq } from './logic.js';

/**
 * The band, on the shared mixer.
 *
 * Notes are placed on the AudioContext clock, a little ahead of time, so a
 * busy frame cannot make them late. The picture reads that same clock
 * through the kit's loop. Nothing here opens a second context.
 */

const PREVIEW = {
  marimba: [0, 2, 4],
  bass: [0],
  cello: [3, 2, 0],
  flute: [2, 4, 5],
  drum: ['strong', 'soft'],
};

const MAX_LIVE = 10;
let live = 0;

const noiseCache = new WeakMap();
const roomCache = new WeakMap();
let soft = null;

function rateOf(ctx) {
  const rate = ctx?.sampleRate;
  return rate > 0 ? rate : 44100;
}

function noiseBuffer(ctx) {
  const cached = noiseCache.get(ctx);
  if (cached) return cached;
  const length = Math.max(1, Math.floor(rateOf(ctx) * 1));
  const buffer = ctx.createBuffer(1, length, rateOf(ctx));
  const data = buffer.getChannelData(0);
  let seed = 0x6d2b79f5;
  for (let i = 0; i < length; i += 1) {
    seed = Math.imul(seed ^ (seed >>> 15), seed | 1);
    seed ^= seed + Math.imul(seed ^ (seed >>> 7), seed | 61);
    const unit = ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
    data[i] = unit * 2 - 1;
  }
  noiseCache.set(ctx, buffer);
  return buffer;
}

/** A short wooden room: a few early taps, then a warm tail. Built once per context. */
function roomImpulse(ctx) {
  const cached = roomCache.get(ctx);
  if (cached) return cached;
  const rate = rateOf(ctx);
  const seconds = 0.26;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(2, length, rate);
  const noise = noiseBuffer(ctx).getChannelData(0);
  const early = [0.011, 0.019, 0.027];
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    data[0] = 0.5;
    for (const at of early) {
      const index = Math.min(length - 1, Math.floor(at * rate));
      data[index] += channel === 0 ? 0.22 : 0.16;
    }
    for (let i = 1; i < length; i += 1) {
      const t = i / length;
      const n = noise[i % noise.length];
      data[i] += n * Math.exp(-7.2 * t) * 0.28 * (1 - t);
    }
  }
  roomCache.set(ctx, buffer);
  return buffer;
}

function softCurve() {
  if (soft) return soft;
  const n = 256;
  soft = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * 2 - 1;
    soft[i] = Math.tanh(x * 1.25) * 0.92;
  }
  return soft;
}

function env(ctx, time, peak, attack, decay) {
  const amp = ctx.createGain();
  const a = Math.max(0.003, attack);
  const d = Math.max(0.03, decay);
  const p = Math.max(0.0002, peak);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(p, time + a);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + a + d);
  return { amp, until: time + a + d + 0.04 };
}

function osc(ctx, type, freq, time, until, dest, slideTo = 0) {
  const node = ctx.createOscillator();
  node.type = type;
  const from = Math.max(30, freq);
  node.frequency.setValueAtTime(from, time);
  if (slideTo > 0) {
    node.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), Math.min(until - 0.02, time + 0.05));
  }
  node.connect(dest);
  node.start(time);
  node.stop(Math.max(until, time + 0.05));
  return node;
}

/** A few cents, steady for a pitch, so a line is not a machine. */
function warmed(freq, salt) {
  const wobble = ((Math.abs(salt | 0) * 17) % 7) - 3;
  return Math.max(30, freq * (1 + wobble * 0.0007));
}

function marimba(ctx, dest, freq, time, seconds, peak) {
  const nodes = [];
  const fundamental = warmed(freq, Math.round(freq));
  const partials = [
    { ratio: 1, gain: 1, decay: Math.min(1.05, Math.max(0.55, seconds * 1.35)) },
    { ratio: 3.97, gain: 0.2, decay: 0.09 },
    { ratio: 9.18, gain: 0.05, decay: 0.045 },
  ];
  for (const part of partials) {
    const shaped = env(ctx, time, peak * part.gain, 0.004, part.decay);
    shaped.amp.connect(dest);
    const from = part.ratio === 1 ? fundamental * 1.007 : fundamental * part.ratio;
    const to = part.ratio === 1 ? fundamental : 0;
    nodes.push(osc(ctx, 'sine', from, time, shaped.until, shaped.amp, to), shaped.amp);
  }
  const click = ctx.createBufferSource();
  click.buffer = noiseBuffer(ctx);
  const high = ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 1600;
  const shaped = env(ctx, time, peak * 0.16, 0.002, 0.028);
  click.connect(high);
  high.connect(shaped.amp);
  shaped.amp.connect(dest);
  const offset = (fundamental % 700) / 1000;
  click.start(time, Math.min(0.6, offset));
  click.stop(shaped.until);
  nodes.push(click, high, shaped.amp);
  return nodes;
}

function bass(ctx, dest, freq, time, seconds, peak) {
  const nodes = [];
  const note = warmed(freq, 3);
  const shaped = env(ctx, time, peak * 0.9, 0.028, Math.max(0.4, seconds * 0.92));
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 480;
  low.Q.value = 0.5;
  low.connect(shaped.amp);
  shaped.amp.connect(dest);
  const twin = ctx.createGain();
  twin.gain.value = 0.38;
  twin.connect(low);
  nodes.push(
    osc(ctx, 'sine', note, time, shaped.until, low),
    osc(ctx, 'sine', note * 1.004, time, shaped.until, twin),
    twin,
    low,
    shaped.amp,
  );
  const body = ctx.createGain();
  body.gain.value = 0.22;
  body.connect(shaped.amp);
  nodes.push(osc(ctx, 'triangle', note * 2, time, shaped.until, body), body);
  const pluck = ctx.createBufferSource();
  pluck.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'lowpass';
  band.frequency.value = 700;
  const snap = env(ctx, time, peak * 0.28, 0.003, 0.05);
  pluck.connect(band);
  band.connect(snap.amp);
  snap.amp.connect(dest);
  pluck.start(time, 0.15);
  pluck.stop(snap.until);
  nodes.push(pluck, band, snap.amp);
  return nodes;
}

function vibrato(ctx, lfo, freq, time, until, target) {
  if (!lfo || !target?.frequency) return [];
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0.0001, time);
  depth.gain.exponentialRampToValueAtTime(Math.max(0.3, freq * 0.006), time + Math.min(0.32, (until - time) * 0.45));
  lfo.connect(depth);
  depth.connect(target.frequency);
  return [depth];
}

function cello(ctx, dest, freq, time, seconds, peak, lfo) {
  const nodes = [];
  const note = warmed(freq, 5);
  const shaped = env(ctx, time, peak * 0.78, 0.07, Math.max(0.28, seconds * 0.9));
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 2.4;
  filter.frequency.setValueAtTime(Math.max(180, note * 1.5), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(220, note * 3.6), time + 0.14);
  filter.frequency.exponentialRampToValueAtTime(Math.max(160, note * 2.1), time + Math.max(0.2, seconds * 0.8));
  filter.connect(shaped.amp);
  shaped.amp.connect(dest);
  const bow = osc(ctx, 'triangle', note, time, shaped.until, filter);
  const round = ctx.createGain();
  round.gain.value = 0.55;
  round.connect(shaped.amp);
  const body = osc(ctx, 'sine', note, time, shaped.until, round);
  nodes.push(filter, shaped.amp, bow, round, body, ...vibrato(ctx, lfo, note, time, shaped.until, bow));
  const air = ctx.createBufferSource();
  air.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = Math.min(1800, note * 3);
  band.Q.value = 0.8;
  const hiss = env(ctx, time, peak * 0.05, 0.08, Math.max(0.2, seconds * 0.7));
  air.connect(band);
  band.connect(hiss.amp);
  hiss.amp.connect(dest);
  air.start(time, 0.3);
  air.stop(hiss.until);
  nodes.push(air, band, hiss.amp);
  return nodes;
}

function flute(ctx, dest, freq, time, seconds, peak, lfo) {
  const nodes = [];
  const note = warmed(freq, 8);
  const shaped = env(ctx, time, peak * 0.55, 0.055, Math.max(0.2, seconds));
  shaped.amp.connect(dest);
  const fundamental = osc(ctx, 'sine', note, time, shaped.until, shaped.amp);
  const over = ctx.createGain();
  over.gain.value = 0.14;
  over.connect(shaped.amp);
  nodes.push(shaped.amp, fundamental, osc(ctx, 'sine', note * 2, time, shaped.until, over), over);
  nodes.push(...vibrato(ctx, lfo, note, time, shaped.until, fundamental));
  const air = ctx.createBufferSource();
  air.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = Math.min(4200, note * 2.4);
  band.Q.value = 2.2;
  const breath = env(ctx, time, peak * 0.07, 0.06, Math.max(0.16, seconds * 0.85));
  air.connect(band);
  band.connect(breath.amp);
  breath.amp.connect(dest);
  air.start(time, 0.42);
  air.stop(breath.until);
  nodes.push(air, band, breath.amp);
  return nodes;
}

function drum(ctx, dest, time, strong, peak) {
  const nodes = [];
  const shaped = env(ctx, time, peak * (strong ? 1 : 0.62), 0.003, strong ? 0.2 : 0.09);
  shaped.amp.connect(dest);
  const body = ctx.createOscillator();
  body.type = 'sine';
  const startF = strong ? 172 : 236;
  body.frequency.setValueAtTime(startF, time);
  body.frequency.exponentialRampToValueAtTime(strong ? 54 : 88, time + (strong ? 0.15 : 0.07));
  body.connect(shaped.amp);
  body.start(time);
  body.stop(shaped.until);
  const skin = ctx.createBufferSource();
  skin.buffer = noiseBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = strong ? 220 : 460;
  band.Q.value = 0.7;
  const snap = env(ctx, time, peak * (strong ? 0.48 : 0.26), 0.002, strong ? 0.07 : 0.035);
  skin.connect(band);
  band.connect(snap.amp);
  snap.amp.connect(dest);
  skin.start(time, strong ? 0.05 : 0.2);
  skin.stop(snap.until);
  nodes.push(body, shaped.amp, skin, band, snap.amp);
  return nodes;
}

function playEvent(ctx, dest, event, time, level, lfo, step) {
  const peak = Math.max(0.0002, (Number(event.gain) || 0.5) * level);
  const seconds = Math.max(0.08, (Number(event.dur) || 0.4) * step);
  const freq = Math.max(0, Number(event.freq) || 0);
  if (event.instrument === 'marimba') return marimba(ctx, dest, freq, time, seconds, peak);
  if (event.instrument === 'bass') return bass(ctx, dest, freq, time, seconds, peak);
  if (event.instrument === 'cello') return cello(ctx, dest, freq, time, seconds, peak, lfo);
  if (event.instrument === 'flute') return flute(ctx, dest, freq, time, seconds, peak, lfo);
  if (event.instrument === 'drum') return drum(ctx, dest, time, event.hit === 'strong', peak);
  return [];
}

function createBus(ctx, dest, level) {
  const input = ctx.createGain();
  const now = ctx.currentTime || 0;
  input.gain.setValueAtTime(Math.max(0.0001, level), now);
  const nodes = [input];
  let tail = input;
  const link = (node) => {
    tail.connect(node);
    nodes.push(node);
    tail = node;
  };
  try {
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 7400;
    tone.Q.value = 0.4;
    link(tone);
  } catch {
    // The dry path still plays.
  }
  try {
    const shaper = ctx.createWaveShaper();
    shaper.curve = softCurve();
    link(shaper);
  } catch {
    // A missing shaper only skips the soft clip.
  }
  try {
    const dry = ctx.createGain();
    dry.gain.value = 0.9;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    const room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx);
    tail.connect(dry);
    tail.connect(room);
    room.connect(wet);
    dry.connect(dest);
    wet.connect(dest);
    nodes.push(dry, wet, room);
  } catch {
    try { tail.connect(dest); } catch { /* already attached */ }
  }
  return { input, nodes };
}

function indexEvents(events, count) {
  const byBeat = Array.from({ length: count }, () => []);
  if (!Array.isArray(events)) return byBeat;
  for (const event of events) {
    const beat = event?.beat;
    if (Number.isInteger(beat) && beat >= 0 && beat < count) byBeat[beat].push(event);
  }
  return byBeat;
}

/**
 * Play a band part. `onProgress(beatFloat)` follows the audio clock.
 * Returns stop(). If the mixer never wakes, the picture still walks the song.
 */
export function startSong(audio, {
  events = [],
  beats = 0,
  tempo = 80,
  gain = 0.5,
  onBeat,
  onProgress,
  onDone,
} = {}) {
  let stopped = false;
  let finished = false;
  const nodes = [];
  const scheduled = new Set();
  let pumpId = 0;
  let fallbackId = 0;
  let giveUpId = 0;
  let releaseId = 0;
  let stopLoop = () => {};
  let ctxRef = null;
  const count = Number.isInteger(beats) && beats > 0 ? beats : 0;
  const step = beatSeconds(tempo);
  const byBeat = indexEvents(events, count);

  function finish() {
    if (stopped || finished) return;
    finished = true;
    stopLoop();
    clearTimeout(pumpId);
    clearTimeout(fallbackId);
    releaseId = setTimeout(silence, 1600);
    try { onDone?.(); } catch { /* the picture can fail; the notes already rang */ }
  }

  function silence() {
    for (const node of nodes) {
      try { node.stop?.(); } catch { /* already ended */ }
      try { node.disconnect?.(); } catch { /* already gone */ }
    }
  }

  function arm(ctx, dest, time) {
    if (stopped) return;
    ctxRef = ctx;
    const bus = createBus(ctx, dest, Math.max(0.0001, Number(gain) || 0.4) * 0.92);
    nodes.push(...bus.nodes);
    const origin = (Number.isFinite(time) ? time : (ctx.currentTime || 0)) + LEAD;
    const grid = beatGrid(origin, tempo, count);
    let lfo = null;
    try {
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 4.7;
      lfo.start(origin);
      lfo.stop(origin + Math.max(step, count * step) + 0.8);
      nodes.push(lfo);
    } catch {
      lfo = null;
    }

    const scheduleBeat = (beat) => {
      if (scheduled.has(beat) || stopped) return;
      scheduled.add(beat);
      const when = Math.max(grid.times[beat], (ctx.currentTime || 0) + 0.004);
      for (const event of byBeat[beat]) {
        try {
          nodes.push(...playEvent(ctx, bus.input, event, when, 0.18, lfo, grid.step));
        } catch {
          // One note can miss. The rest of the song still plays.
        }
      }
    };

    const pump = () => {
      if (stopped || finished) return;
      const now = ctx.currentTime || 0;
      for (const beat of takeWindow(grid, now, LOOKAHEAD, scheduled)) scheduleBeat(beat);
      if (count === 0 || now >= origin + count * grid.step) {
        finish();
        return;
      }
      pumpId = setTimeout(pump, TICK_MS);
    };
    pump();

    if (onBeat || onProgress) {
      let last = -1;
      stopLoop = loop(() => {
        if (stopped || finished || !ctxRef) return;
        const place = beatAt(origin, tempo, ctxRef.currentTime || 0);
        if (place >= count) {
          finish();
          return;
        }
        const beat = Math.floor(place);
        if (beat !== last && beat >= 0) {
          last = beat;
          try { onBeat?.(beat); } catch { /* a picture must not stop the song */ }
        }
        if (place >= 0) {
          try { onProgress?.(place); } catch { /* same */ }
        }
      });
    }
  }

  withMix(audio, arm);

  giveUpId = setTimeout(() => {
    if (stopped || finished || ctxRef) return;
    let beat = 0;
    const walk = () => {
      if (stopped || finished) return;
      if (beat >= count) {
        finish();
        return;
      }
      try { onBeat?.(beat); } catch { /* picture */ }
      try { onProgress?.(beat); } catch { /* picture */ }
      beat += 1;
      fallbackId = setTimeout(walk, step * 1000);
    };
    walk();
  }, HOLD_MS + 40);

  return function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(pumpId);
    clearTimeout(fallbackId);
    clearTimeout(giveUpId);
    clearTimeout(releaseId);
    stopLoop();
    silence();
  };
}

function once(ms, run) {
  if (live >= MAX_LIVE) return;
  live += 1;
  const release = () => {
    live = Math.max(0, live - 1);
  };
  try {
    run();
  } catch {
    release();
    return;
  }
  setTimeout(release, ms);
}

function wood(ctx, dest, time, freq, peak, decay) {
  const shaped = env(ctx, time, peak, 0.003, decay);
  shaped.amp.connect(dest);
  const body = osc(ctx, 'sine', freq, time, shaped.until, shaped.amp, freq * 0.7);
  const click = ctx.createBufferSource();
  click.buffer = noiseBuffer(ctx);
  const high = ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 900;
  const snap = env(ctx, time, peak * 0.45, 0.002, 0.03);
  click.connect(high);
  high.connect(snap.amp);
  snap.amp.connect(dest);
  click.start(time, 0.1);
  click.stop(snap.until);
  return [body, shaped.amp, click, high, snap.amp];
}

/** One marimba bar, for a peg landing in its hole. */
export function pluck(audio, degree) {
  const freq = partFreq('marimba', degree);
  if (!(freq > 0)) return;
  once(520, () => {
    withMix(audio, (ctx, dest, time) => {
      const when = (Number.isFinite(time) ? time : ctx.currentTime || 0) + 0.012;
      marimba(ctx, dest, freq, when, 0.55, 0.2);
    });
  });
}

/** The little knock of a peg coming back out. */
export function liftWood(audio) {
  once(240, () => {
    withMix(audio, (ctx, dest, time) => {
      const when = (Number.isFinite(time) ? time : ctx.currentTime || 0) + 0.01;
      wood(ctx, dest, when, 210, 0.08, 0.07);
    });
  });
}

/** A baton tap. The same wood, a little higher. */
export function tick(audio) {
  once(180, () => {
    withMix(audio, (ctx, dest, time) => {
      const when = (Number.isFinite(time) ? time : ctx.currentTime || 0) + 0.008;
      wood(ctx, dest, when, 320, 0.1, 0.05);
    });
  });
}

/** A short lick so a tap on an instrument says what it is. */
export function previewInstrument(audio, instrument) {
  const plan = PREVIEW[instrument];
  if (!plan || !audio) return undefined;
  const events = instrument === 'drum'
    ? plan.map((hit, beat) => ({
      beat,
      instrument: 'drum',
      hit,
      gain: hit === 'strong' ? 0.8 : 0.45,
      dur: 0.3,
      freq: 0,
    }))
    : plan.map((degree, beat) => ({
      beat,
      instrument,
      degree,
      freq: partFreq(instrument, degree),
      gain: 0.85,
      dur: instrument === 'bass' ? 1.4 : 0.7,
      hit: null,
    }));
  return startSong(audio, {
    events,
    beats: events.length + 1,
    tempo: 112,
    gain: 0.72,
  });
}
