/**
 * Band Room's notes. Six steps of a C pentatonic scale, so any mix of them sounds pleasant:
 * a pitch can never be wrong, only a rule can be unmet. Degrees 0..5 are C D E G A C.
 */
export const DEGREES = 6;
export const PITCHES = [
  { degree: 0, name: 'C', octave: 4, freq: 261.63 },
  { degree: 1, name: 'D', octave: 4, freq: 293.66 },
  { degree: 2, name: 'E', octave: 4, freq: 329.63 },
  { degree: 3, name: 'G', octave: 4, freq: 392.0 },
  { degree: 4, name: 'A', octave: 4, freq: 440.0 },
  { degree: 5, name: 'C', octave: 5, freq: 523.25 },
];

// A consonant note under the melody (the cello) and over it (the flute).
const CELLO_FREQ = [130.81, 220.0, 261.63, 329.63, 329.63, 392.0];
const FLUTE_FREQ = [329.63, 392.0, 440.0, 523.25, 523.25, 659.25];

export const TEMPO = 72;
export const TEMPO_FREE = [66, 72, 84];
export const BAR = 4;

export const FRIENDS = [
  { id: 'audrey', inst: 'marimba', label: 'Marimba', shape: 'pill', ink: 'magenta', tint: true, gain: 0.9 },
  { id: 'daddy', inst: 'bass', label: 'Upright bass', shape: 'circle', ink: 'teal', tint: false, gain: 0.9 },
  { id: 'mommy', inst: 'cello', label: 'Cello', shape: 'arch', ink: 'mustard', tint: false, gain: 0.62 },
  { id: 'mia', inst: 'flute', label: 'Flute', shape: 'diamond', ink: 'teal', tint: true, gain: 0.48 },
  { id: 'luke', inst: 'drum', label: 'Hand drum', shape: 'square', ink: 'magenta', tint: false, gain: 0.85 },
];
export const RAIN = { id: 'rain', inst: 'rain', label: 'Rain', shape: 'dashes', ink: 'ink', tint: true, gain: 0.5 };
export const FRIEND_BY_ID = Object.freeze(Object.fromEntries([...FRIENDS, RAIN].map((f) => [f.id, f])));
export const FRIEND_IDS = FRIENDS.map((f) => f.id);

export function pitchAt(degree) {
  return Number.isInteger(degree) && degree >= 0 && degree < DEGREES ? PITCHES[degree] : null;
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

export const DRUM_PATTERNS = [
  { id: 'heart', hits: ['strong', 'rest', 'soft', 'rest'] },
  { id: 'walk', hits: ['strong', 'soft', 'strong', 'soft'] },
  { id: 'skip', hits: ['rest', 'soft', 'strong', 'rest'] },
  { id: 'quiet', hits: ['soft', 'rest', 'rest', 'rest'] },
];
export const patternById = (id) => DRUM_PATTERNS.find((p) => p.id === id) || null;

/** A busier tune walks. A sparse tune keeps a heartbeat. Off-beats skip. */
export function patternFor(melody) {
  const notes = Array.isArray(melody) ? melody : [];
  let filled = 0; let on = 0; let off = 0;
  notes.forEach((degree, beat) => {
    if (degree == null) return;
    filled += 1;
    if (beat % BAR === 1 || beat % BAR === 3) off += 1; else on += 1;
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
  const notes = (Array.isArray(degrees) ? degrees : []).filter((d) => d != null);
  if (!notes.length) return 0;
  if (notes.some((d) => d <= 1)) return 0;
  return Math.min(...notes) >= 3 ? 3 : 0;
}

/** Public-domain tunes (all traditional), eight crotchets each. */
export const TUNES = [
  { id: 'star', picture: 'star', name: 'Twinkle', notes: [0, 0, 3, 3, 4, 4, 3, 3] },
  { id: 'lamb', picture: 'lamb', name: 'Mary', notes: [2, 1, 0, 1, 2, 2, 2, 2] },
  { id: 'buns', picture: 'bun', name: 'Buns', notes: [2, 1, 0, 0, 2, 1, 0, 0] },
  { id: 'bell', picture: 'bell', name: 'Sleeping', notes: [0, 1, 2, 0, 0, 1, 2, 0] },
];
