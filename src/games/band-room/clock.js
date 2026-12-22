/**
 * The song clock. Every time here is an AudioContext time in seconds.
 * A frame callback may read `beatAt` to move a picture. It never decides
 * when a note begins, and it never uses the animation frame as a clock.
 */

/** How far ahead of "now" the first beat is placed, so the attack is not late. */
export const LEAD = 0.06;

/** Schedule this many seconds of music before it is due. */
export const LOOKAHEAD = 0.35;

/** How often the scheduler wakes. The audio thread is already ahead of this. */
export const TICK_MS = 25;

/** Seconds in one beat. A bad tempo becomes the room's walking pace. */
export function beatSeconds(tempo) {
  const bpm = Number(tempo);
  const safe = Number.isFinite(bpm) && bpm > 0 ? bpm : 80;
  return 60 / safe;
}

/**
 * Sample times for beats `0 .. beats-1`.
 * `times[i] === origin + i * (60 / tempo)` on the audio clock.
 */
export function beatGrid(origin, tempo, beats) {
  const step = beatSeconds(tempo);
  const start = Number.isFinite(origin) ? origin : 0;
  const count = Number.isInteger(beats) && beats > 0 ? beats : 0;
  const times = new Array(count);
  for (let i = 0; i < count; i += 1) times[i] = start + i * step;
  return { origin: start, step, times };
}

/**
 * Beats whose sample time is inside `(now + ahead)` and not yet scheduled.
 * A beat past the horizon stays out, so a song is not built all at once.
 */
export function takeWindow(grid, now, ahead, scheduled) {
  const times = grid?.times || [];
  const horizon = (Number.isFinite(now) ? now : 0) + (Number.isFinite(ahead) && ahead > 0 ? ahead : 0);
  const has = typeof scheduled?.has === 'function' ? (index) => scheduled.has(index) : () => false;
  const due = [];
  for (let i = 0; i < times.length; i += 1) {
    if (has(i)) continue;
    if (times[i] <= horizon) due.push(i);
  }
  return due;
}

/**
 * Fractional beat at an audio-clock time. Negative before the downbeat.
 * A hitch in the picture does not change this. Only the audio clock does.
 */
export function beatAt(origin, tempo, audioTime) {
  if (!Number.isFinite(audioTime) || !Number.isFinite(origin)) return 0;
  return (audioTime - origin) / beatSeconds(tempo);
}
