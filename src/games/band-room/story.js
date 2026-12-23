import { CAST } from '../../cast.js';
import { FRIEND_IDS } from './pitch.js';
import { PUZZLES, PUZZLE_BY_ID } from './puzzles.js';
import { LINES } from './lines.js';

/**
 * The story's shape (docs/DESIGN.md section 2): five chapters, each a list of steps. A step is a
 * line to hear, a puzzle, the "who counts us in" choice, the muddle that ends chapter one, the
 * concert that ends chapter five, or the resting scene.
 */

export const cast = CAST;
export const CHAPTERS = {
  1: { title: 'Everybody at Once', short: 'Morning', place: 'The Band Room', hour: 'morning', scene: 'ch1' },
  2: { title: 'Room to Breathe', short: 'Rain', place: 'The Stage', hour: 'afternoon', scene: 'ch2' },
  3: { title: 'Question and Answer', short: 'Steps', place: 'The Back Steps', hour: 'evening', scene: 'ch3' },
  4: { title: 'The Night Tram', short: 'Tram', place: 'The Night Tram', hour: 'night', scene: 'ch4' },
  5: { title: 'Maple House', short: 'Concert', place: 'The Sunroom', hour: 'lamplight', scene: 'ch5' },
};

const L = (...ids) => ids.map((id) => ({ k: 'line', id }));
const P = (id) => ({ k: 'puzzle', id });

export const STEPS = {
  1: [...L('c1.o1', 'c1.o2', 'c1.o3', 'c1.o4', 'c1.o5', 'c1.o6', 'c1.o7', 'c1.o8'), ...L('c1.p1.in'), P('c1p1'), ...L('c1.p2.in'), P('c1p2'), ...L('c1.p3.in'), P('c1p3'), ...L('c1.p4.in'), P('c1p4'), { k: 'muddle' }, ...L('c1.e3', 'c1.e4'), { k: 'rest' }],
  2: [...L('c2.o1', 'c2.o2', 'c2.o3', 'c2.o4', 'c2.o5', 'c2.o6', 'c2.o7'), { k: 'choice' }, P('c2p5'), P('c2p6'), P('c2p7'), ...L('c2.e1', 'c2.e2', 'c2.e3'), { k: 'rest' }],
  3: [...L('c3.o1', 'c3.o2', 'c3.o3', 'c3.o4', 'c3.o5'), { k: 'choice' }, P('c3p8'), ...L('c3.b1'), P('c3p9'), ...L('c3.b2'), P('c3p10'), ...L('c3.e1', 'c3.e2', 'c3.e3'), { k: 'rest' }],
  4: [...L('c4.o1', 'c4.o2', 'c4.o3', 'c4.o4', 'c4.o5'), { k: 'choice' }, P('c4p11'), ...L('c4.b1'), P('c4p12'), ...L('c4.b2'), P('c4p13'), ...L('c4.e1', 'c4.e2'), { k: 'rest' }],
  5: [...L('c5.o1', 'c5.o2', 'c5.o3', 'c5.o4', 'c5.o5'), { k: 'choice' }, P('c5p14'), ...L('c5.b1'), P('c5p15'), ...L('c5.b2'), P('c5p16'), { k: 'concert' }, ...L('c5.e3', 'c5.e4', 'c5.e5', 'c5.e6'), { k: 'designer' }, { k: 'rest' }],
};

export const stepsOf = (ch) => STEPS[ch] || [];
export const puzzlesOf = (ch) => PUZZLES.filter((p) => p.ch === ch);
export const stepOfPuzzle = (id) => { const ch = PUZZLE_BY_ID[id]?.ch; return stepsOf(ch).findIndex((s) => s.k === 'puzzle' && s.id === id); };

/** The first step of the run-up to a puzzle: the lines and the choice before it, after the last puzzle or the muddle. */
export function entryStep(id) {
  const ch = PUZZLE_BY_ID[id]?.ch; const steps = stepsOf(ch); let i = stepOfPuzzle(id);
  if (i < 0) return 0;
  while (i > 0 && (steps[i - 1].k === 'line' || steps[i - 1].k === 'choice')) i -= 1;
  return i;
}

/** Who speaks a line, and the backdrop of its chapter. Mrs. Wren's lines carry her name in the text. */
export function speakerOf(id) {
  const t = LINES[id]?.text || '';
  if (t.startsWith('Mrs. Wren:')) return 'wren';
  const who = LINES[id]?.who || 'narrator';
  return who === 'narrator' ? null : who;
}
/** Lines that begin "Mrs. Wren:" show the name on a caption; the voice reads them in full. */
export const captionOf = (id) => { const t = LINES[id]?.text || id; const m = t.match(/^(Mrs\. Wren): (.*)$/); return m ? { name: m[1], text: m[2] } : { name: null, text: t }; };

/** The friend each puzzle belongs to, for hints and portraits. */
export const helperOf = (puzzleId) => { const p = PUZZLE_BY_ID[puzzleId]; return p && FRIEND_IDS.includes(p.who) ? p.who : 'audrey'; };

/** The two friends who have had the fewest turns (ties go to the order of the band), then Audrey. */
export function pickList(led) {
  const order = ['luke', 'mia', 'mommy', 'daddy'];
  const l = led || {};
  const sorted = order.map((id, i) => ({ id, n: l[id] || 0, i })).sort((a, b) => a.n - b.n || a.i - b.i);
  const mins = sorted.filter((f) => f.n === sorted[0].n);
  const pick = sorted.slice(0, 2).map((f) => f.id);
  return { friends: pick, all: mins.length === 4 && sorted[0].n > 0, owed: pick.filter((id) => (l[id] || 0) === sorted[0].n), audrey: 'audrey' };
}
/** The line that names who has not had a turn. */
export function choiceLine(led) {
  const { friends } = pickList(led);
  const l = led || {};
  const a = friends[0]; const b = friends[1];
  const nameOf = (id) => CAST[id].name;
  const minN = Math.min(...['luke', 'mia', 'mommy', 'daddy'].map((id) => l[id] || 0));
  if (minN > 0) return { id: 'ci.all', vars: {} };
  const fresh = ['luke', 'mia', 'mommy', 'daddy'].filter((id) => (l[id] || 0) === 0);
  if (fresh.length === 1) return { id: 'ci.one', vars: { A: nameOf(fresh[0]) } };
  return { id: 'ci.two', vars: { A: nameOf(a), B: nameOf(b) } };
}
