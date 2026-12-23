import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  LEAD,
  LOOKAHEAD,
  beatAt,
  beatGrid,
  beatSeconds,
  takeWindow,
} from '../src/games/band-room/clock.js';
import { TUNES } from '../src/games/band-room/pitch.js';
import { toEvents, tracksOf } from '../src/games/band-room/arrange.js';
import { PUZZLE_BY_ID } from '../src/games/band-room/puzzles.js';
import { solutionState } from '../src/games/band-room/rules.js';
import { startSong } from '../src/games/band-room/sound.js';

const rootDir = new URL('../src/games/band-room/', import.meta.url);

test('the song clock is sample times on the audio clock', () => {
  const tempo = 80;
  const step = 60 / tempo;
  assert.equal(beatSeconds(tempo), step);
  assert.equal(beatSeconds(0), 60 / 80);
  const grid = beatGrid(1.25, tempo, 4);
  for (let i = 0; i < 4; i += 1) {
    assert.ok(Math.abs(grid.times[i] - (1.25 + i * step)) < 1e-12, grid.times[i]);
  }
  const scheduled = new Set();
  assert.deepEqual(takeWindow(grid, 1.25, 0.2, scheduled), [0]);
  scheduled.add(0);
  assert.deepEqual(takeWindow(grid, 1.25, 0.2, scheduled), []);
  const next = takeWindow(grid, 1.25 + step, 0.2, scheduled);
  assert.deepEqual(next, [1]);

  const origin = 1;
  const audioTime = 3;
  const heard = beatAt(origin, tempo, audioTime);
  assert.ok(Math.abs(heard - ((audioTime - origin) / step)) < 1e-12);
  assert.equal(beatAt(origin, tempo, audioTime), heard, 'a stalled picture does not move the beat');
  assert.equal(beatAt(Number.NaN, tempo, audioTime), 0);
});

test('a song schedules on the audio clock, inside the lookahead, through the shared mixer', () => {
  const soundSource = readFileSync(new URL('./sound.js', rootDir), 'utf8');
  const clockSource = readFileSync(new URL('./clock.js', rootDir), 'utf8');
  assert.match(soundSource, /withMix/);
  assert.match(soundSource, /from '\.\.\/\.\.\/sound\.js'/);
  assert.doesNotMatch(soundSource, /requestAnimationFrame/);
  assert.doesNotMatch(clockSource, /requestAnimationFrame/);
  assert.doesNotMatch(soundSource, /new AudioContext|webkitAudioContext/);

  const starts = [];
  const currentTime = 20;
  function param() {
    return {
      value: 0,
      setValueAtTime() {},
      exponentialRampToValueAtTime() {},
      linearRampToValueAtTime() {},
      setTargetAtTime() {},
      cancelScheduledValues() {},
    };
  }
  function node() {
    const base = {
      connect() { return base; },
      disconnect() {},
      start(t) { if (Number.isFinite(t)) starts.push(t); },
      stop() {},
      frequency: param(),
      gain: param(),
      Q: param(),
    };
    return new Proxy(base, {
      get(target, key) {
        if (key in target) return target[key];
        return undefined;
      },
      set(target, key, value) {
        target[key] = value;
        return true;
      },
    });
  }
  function buffer(channels, length) {
    const data = Array.from({ length: Math.max(1, channels) }, () => new Float32Array(Math.max(1, length)));
    return { getChannelData: (index) => data[index] || data[0] };
  }
  const ctx = {
    currentTime,
    sampleRate: 44100,
    createGain: node,
    createOscillator: node,
    createBiquadFilter: node,
    createBufferSource: node,
    createConvolver: node,
    createWaveShaper: node,
    createDelay: node,
    createBuffer: (channels, length) => buffer(channels, length),
  };
  const audio = {
    play(fn) {
      fn(ctx, node(), ctx.currentTime);
      return Promise.resolve({ played: true });
    },
  };
  const p = PUZZLE_BY_ID.c2p7;
  const events = toEvents(tracksOf(p, solutionState(p)));
  const stop = startSong(audio, {
    events,
    cells: 16,
    tempo: 72,
    gain: 0.5,
    onCell() {},
    onProgress() {},
  });
  stop();
  const origin = currentTime + LEAD;
  assert.ok(starts.length >= 1, `scheduled attacks ${starts.length}`);
  for (const time of starts) {
    assert.ok(Math.abs(time - origin) < 1e-9, `attack ${time} left the downbeat ${origin}`);
    assert.ok(time < currentTime + LOOKAHEAD + 0.001 || Math.abs(time - origin) < 1e-9);
  }
  const later = origin + 60 / 144;
  assert.equal(starts.some((time) => Math.abs(time - later) < 1e-6), false);
});
