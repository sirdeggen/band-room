/**
 * Band Room's rules. A pegboard in C major pentatonic, so any tune sounds pleasant.
 * Low notes sit at the bottom, the way a staff reads. Nothing here can be lost:
 * a shorter board only hides the extra beats, and they come back when it grows.
 */

export const STORE_BEATS = 16;
export const BEAT_CHOICES = [8, 12, 16];
export const ROW_COUNT = 6;
export const BAR = 4;

export const TEMPO_MIN = 66;
export const TEMPO_MAX = 100;
export const TEMPO_DEFAULT = 80;

export const GAIN_SOFT = 0.34;
export const GAIN_LOUD = 0.8;
export const GAIN_DEFAULT = 0.45;

/** step is diatonic steps above the treble staff's bottom line (E4 = 0). */
export const PITCHES = [
  { degree: 0, name: 'C', octave: 4, freq: 261.63, step: -2 },
  { degree: 1, name: 'D', octave: 4, freq: 293.66, step: -1 },
  { degree: 2, name: 'E', octave: 4, freq: 329.63, step: 0 },
  { degree: 3, name: 'G', octave: 4, freq: 392.0, step: 2 },
  { degree: 4, name: 'A', octave: 4, freq: 440.0, step: 3 },
  { degree: 5, name: 'C', octave: 5, freq: 523.25, step: 5 },
];

// A consonant note under the melody: octaves, thirds, and fourths, still pentatonic.
const CELLO_FREQ = [130.81, 220.0, 261.63, 329.63, 329.63, 392.0];
// A consonant note above the melody, for the flute.
const FLUTE_FREQ = [329.63, 392.0, 440.0, 523.25, 523.25, 659.25];

export const DRUM_PATTERNS = [
  { id: 'heart', hits: ['strong', 'rest', 'soft', 'rest'] },
  { id: 'walk', hits: ['strong', 'soft', 'strong', 'soft'] },
  { id: 'skip', hits: ['rest', 'soft', 'strong', 'rest'] },
  { id: 'quiet', hits: ['soft', 'rest', 'rest', 'rest'] },
];

export const PLAYERS = [
  { id: 'audrey', instrument: 'marimba', label: 'Marimba' },
  { id: 'daddy', instrument: 'bass', label: 'Upright bass' },
  { id: 'mommy', instrument: 'cello', label: 'Cello' },
  { id: 'mia', instrument: 'flute', label: 'Flute' },
  { id: 'luke', instrument: 'drum', label: 'Hand drum' },
];

const PLAYER_IDS = PLAYERS.map((player) => player.id);

/** Public-domain folk tunes, written on the pentatonic pegs. A half note is two pegs. */
export const TUNES = [
  {
    id: 'star',
    picture: 'star',
    line: 'Twinkle, twinkle, little star.',
    notes: [0, 0, 3, 3, 4, 4, 3, 3],
  },
  {
    id: 'lamb',
    picture: 'lamb',
    line: 'Mary had a little lamb.',
    notes: [2, 1, 0, 1, 2, 2, 2, 2],
  },
  {
    id: 'buns',
    picture: 'bun',
    line: 'Hot cross buns.',
    notes: [2, 1, 0, 0, 2, 1, 0, 0],
  },
  {
    id: 'bell',
    picture: 'bell',
    line: 'Are you sleeping.',
    notes: [0, 1, 2, 0, 0, 1, 2, 0],
  },
];

export function canLose() {
  return false;
}

export function pitchAt(degree) {
  if (!Number.isInteger(degree) || degree < 0 || degree >= ROW_COUNT) return null;
  return PITCHES[degree];
}

export function emptyMelody() {
  return Array.from({ length: STORE_BEATS }, () => null);
}

export function normalizeMelody(melody) {
  const next = emptyMelody();
  if (!Array.isArray(melody)) return next;
  for (let i = 0; i < Math.min(melody.length, STORE_BEATS); i += 1) {
    const note = melody[i];
    const degree = typeof note === 'number' ? note : Number.NaN;
    next[i] = Number.isInteger(degree) && degree >= 0 && degree < ROW_COUNT ? degree : null;
  }
  return next;
}

export function shownBeats(beats) {
  return BEAT_CHOICES.includes(beats) ? beats : BEAT_CHOICES[0];
}

export function cycleBeats(beats) {
  const current = shownBeats(beats);
  const index = BEAT_CHOICES.indexOf(current);
  return BEAT_CHOICES[(index + 1) % BEAT_CHOICES.length];
}

/** The beats on the board right now. Notes past the end stay stored. */
export function visibleMelody(melody, beats) {
  return normalizeMelody(melody).slice(0, shownBeats(beats));
}

/** One peg in a column. Tapping the same hole lifts it. Other beats are left alone. */
export function placePeg(melody, beat, degree) {
  const next = normalizeMelody(melody);
  if (!Number.isInteger(beat) || beat < 0 || beat >= STORE_BEATS) return next;
  if (!Number.isInteger(degree) || degree < 0 || degree >= ROW_COUNT) return next;
  next[beat] = next[beat] === degree ? null : degree;
  return next;
}

export function tuneById(id) {
  return TUNES.find((tune) => tune.id === id) || null;
}

/** Ghost pegs for a tune, as long as the board she is looking at. */
export function ghostFor(tuneId, beats) {
  const tune = tuneById(tuneId);
  const visible = shownBeats(beats);
  const notes = Array.from({ length: visible }, () => null);
  if (!tune) return notes;
  for (let i = 0; i < Math.min(tune.notes.length, visible); i += 1) notes[i] = tune.notes[i];
  return notes;
}

/** Copy one ghost peg onto the board. Her other pegs stay where she put them. */
export function copyPeg(melody, ghost, beat) {
  const next = normalizeMelody(melody);
  if (!Array.isArray(ghost) || !Number.isInteger(beat) || beat < 0 || beat >= next.length) return next;
  const want = ghost[beat];
  if (!Number.isInteger(want)) return next;
  next[beat] = want;
  return next;
}

export function copyTune(melody, tuneId) {
  const tune = tuneById(tuneId);
  const next = normalizeMelody(melody);
  if (!tune) return next;
  for (let i = 0; i < tune.notes.length && i < next.length; i += 1) next[i] = tune.notes[i];
  return next;
}

export function matchesTune(melody, tuneId, beats) {
  const ghost = ghostFor(tuneId, beats);
  if (!tuneById(tuneId)) return false;
  const visible = visibleMelody(melody, beats);
  return ghost.every((note, beat) => visible[beat] === note);
}

/** 0 is the top of the staff picture and 1 is the bottom, with room so a note is not clipped. */
export function staffRatio(step) {
  const raw = (8 - step) / 10;
  return 0.12 + raw * 0.76;
}

/**
 * Where a note sits on a simple treble staff.
 * `ratio` is 0 at the top of the staff picture and 1 at the bottom.
 * The five lines are the even steps from 0 (E4, bottom line) to 8.
 */
export function notePlace(degree) {
  const pitch = pitchAt(degree);
  if (!pitch) return null;
  return {
    degree,
    name: pitch.name,
    octave: pitch.octave,
    step: pitch.step,
    freq: pitch.freq,
    ratio: staffRatio(pitch.step),
    stem: pitch.step >= 4 ? 'down' : 'up',
    ledger: pitch.step <= -2,
  };
}

export function staffNotes(melody, beats) {
  return visibleMelody(melody, beats).map((degree, beat) => {
    if (degree == null) return { beat, rest: true };
    return { beat, rest: false, ...notePlace(degree) };
  });
}

/** Ledger lines under the staff. Middle C (step -2) needs the one line it sits on. */
export function ledgerSteps(step) {
  if (typeof step !== 'number' || step > -2) return [];
  const lines = [];
  for (let cursor = -2; cursor >= step; cursor -= 2) lines.push(cursor);
  return lines;
}

export function clampTempo(bpm) {
  const n = Number(bpm);
  if (!Number.isFinite(n)) return TEMPO_DEFAULT;
  return Math.round(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, n)));
}

/**
 * Median gap of a steady tap, in a gentle walking range.
 * One stray tap, or a gap too short or too long to be a beat, is ignored.
 * Fewer than two steady gaps keeps the tempo she already had.
 */
export function tempoFromTaps(times, fallback = TEMPO_DEFAULT) {
  const kept = clampTempo(fallback);
  if (!Array.isArray(times) || times.length < 3) return kept;
  const gaps = [];
  for (let i = 1; i < times.length; i += 1) {
    const gap = Number(times[i]) - Number(times[i - 1]);
    if (gap >= 380 && gap <= 1600) gaps.push(gap);
  }
  if (gaps.length < 2) return kept;
  gaps.sort((a, b) => a - b);
  const mid = gaps[Math.floor((gaps.length - 1) / 2)];
  return clampTempo(60000 / mid);
}

/** `fromTop` is 0 at the top of the hand slide (a little louder) and 1 at the bottom. */
export function dynamicsGain(fromTop) {
  const y = Number(fromTop);
  if (!Number.isFinite(y)) return dynamicsGain(GAIN_DEFAULT);
  const clamped = Math.min(1, Math.max(0, y));
  return GAIN_LOUD - clamped * (GAIN_LOUD - GAIN_SOFT);
}

export function clampDynamics(fromTop) {
  const y = Number(fromTop);
  if (!Number.isFinite(y)) return GAIN_DEFAULT;
  return Math.min(1, Math.max(0, y));
}

export function patternById(id) {
  return DRUM_PATTERNS.find((pattern) => pattern.id === id) || null;
}

/** A busier tune walks. A sparse tune keeps a heartbeat. Off-beats skip. */
export function patternFor(melody) {
  const notes = Array.isArray(melody) ? melody : [];
  let filled = 0;
  let on = 0;
  let off = 0;
  notes.forEach((degree, beat) => {
    if (degree == null) return;
    filled += 1;
    if (beat % BAR === 1 || beat % BAR === 3) off += 1;
    else on += 1;
  });
  if (!notes.length || filled === 0) return 'quiet';
  const density = filled / notes.length;
  if (density < 0.34) return 'quiet';
  if (off > on) return 'skip';
  if (density < 0.62) return 'heart';
  return 'walk';
}

/** The bass sits on C, or on G when the bar lives up high and never comes home. */
export function barRoot(degrees) {
  const notes = (Array.isArray(degrees) ? degrees : []).filter((degree) => degree != null);
  if (!notes.length) return 0;
  if (notes.some((degree) => degree <= 1)) return 0;
  return Math.min(...notes) >= 3 ? 3 : 0;
}

export function partFreq(instrument, degree) {
  const pitch = pitchAt(degree);
  if (!pitch) return 0;
  if (instrument === 'marimba') return pitch.freq;
  if (instrument === 'bass') return pitch.freq / 2;
  if (instrument === 'cello') return CELLO_FREQ[degree];
  if (instrument === 'flute') return FLUTE_FREQ[degree];
  return 0;
}

function pushNote(events, { beat, instrument, who, degree, dur, gain, hit = null }) {
  const freq = instrument === 'drum' ? (hit === 'strong' ? 140 : 200) : partFreq(instrument, degree);
  events.push({
    beat,
    instrument,
    who,
    degree: degree ?? null,
    freq,
    dur,
    gain,
    hit,
  });
}

/**
 * Parts that fit her melody. The marimba is the tune. The bass holds the bar's root.
 * The cello sits under the note, the flute sits over it, and the drum uses a picture pattern.
 */
export function bandParts(melody, beats, players, drumId) {
  const visible = visibleMelody(melody, beats);
  const on = new Set(Array.isArray(players) ? players.filter((id) => PLAYER_IDS.includes(id)) : []);
  const events = [];

  if (on.has('audrey')) {
    visible.forEach((degree, beat) => {
      if (degree == null) return;
      pushNote(events, { beat, instrument: 'marimba', who: 'audrey', degree, dur: 0.85, gain: 1 });
    });
  }

  if (on.has('daddy')) {
    for (let start = 0; start < visible.length; start += BAR) {
      const slice = visible.slice(start, start + BAR);
      const root = barRoot(slice);
      pushNote(events, {
        beat: start,
        instrument: 'bass',
        who: 'daddy',
        degree: root,
        dur: Math.min(BAR, visible.length - start) * 0.92,
        gain: 0.9,
      });
    }
  }

  if (on.has('mommy')) {
    visible.forEach((degree, beat) => {
      if (degree == null) return;
      pushNote(events, { beat, instrument: 'cello', who: 'mommy', degree, dur: 0.9, gain: 0.62 });
    });
  }

  if (on.has('mia')) {
    visible.forEach((degree, beat) => {
      if (degree == null) return;
      pushNote(events, { beat, instrument: 'flute', who: 'mia', degree, dur: 0.62, gain: 0.48 });
    });
  }

  if (on.has('luke')) {
    const chosen = patternById(drumId) || patternById(patternFor(visible));
    for (let beat = 0; beat < visible.length; beat += 1) {
      const hit = chosen.hits[beat % chosen.hits.length];
      if (hit === 'rest') continue;
      pushNote(events, {
        beat,
        instrument: 'drum',
        who: 'luke',
        degree: null,
        dur: hit === 'strong' ? 0.28 : 0.16,
        gain: hit === 'strong' ? 0.85 : 0.42,
        hit,
      });
    }
  }

  return events;
}

/** Who is sounding on this beat, including a bass note that is still holding. */
export function soundingAt(events, beat) {
  const who = new Set();
  for (const event of events) {
    if (event.beat <= beat && beat < event.beat + event.dur) who.add(event.who);
  }
  return who;
}

export function playerById(id) {
  return PLAYERS.find((player) => player.id === id) || null;
}
