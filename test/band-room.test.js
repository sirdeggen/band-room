import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAST, SKIN } from '../src/cast.js';
import { personSvg } from '../src/games/band-room/art.js';
import { IPAD_VIEWS, MIN_TAP, bandBox, pegBox } from '../src/games/band-room/layout.js';
import {
  BEAT_CHOICES,
  GAIN_LOUD,
  GAIN_SOFT,
  PITCHES,
  PLAYERS,
  STORE_BEATS,
  TEMPO_DEFAULT,
  TEMPO_MAX,
  TEMPO_MIN,
  TUNES,
  bandParts,
  barRoot,
  canLose,
  copyPeg,
  copyTune,
  cycleBeats,
  dynamicsGain,
  emptyMelody,
  ghostFor,
  ledgerSteps,
  matchesTune,
  notePlace,
  patternFor,
  placePeg,
  soundingAt,
  staffNotes,
  tempoFromTaps,
  visibleMelody,
} from '../src/games/band-room/logic.js';
import { games } from '../src/games/registry.js';
import {
  MAX_SONGS,
  PICTURES,
  addSong,
  draftFromSong,
  freshDraft,
  freshSession,
  loadSession,
  parseSave,
  replaceSong,
  saveSession,
} from '../src/games/band-room/save.js';
import { markup } from '../src/games/band-room/view.js';

const rootDir = new URL('../src/games/band-room/', import.meta.url);
const gameSource = readFileSync(new URL('./game.js', rootDir), 'utf8');
const playSource = readFileSync(new URL('./play.js', rootDir), 'utf8');
const metaSource = readFileSync(new URL('./meta.js', rootDir), 'utf8');
const cssSource = readFileSync(new URL('./game.css', rootDir), 'utf8');

function memory() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

function songOf(notes, beats = 8) {
  const melody = emptyMelody();
  notes.forEach((degree, beat) => {
    melody[beat] = degree;
  });
  return melody;
}

test('the hub lists Band Room once, just before Bakery', () => {
  const hits = games.filter((game) => game.id === 'band-room');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, 'Band');
  assert.equal(hits[0].tone, 'birch');
  assert.match(String(hits[0].load), /band-room\/game\.js/);
  assert.match(metaSource, /viewBox="0 0 160 150"/);
  assert.match(metaSource, /#5E4632/);
  assert.match(metaSource, /#C9A77C/);
  assert.match(metaSource, /#D4A857/);
  assert.doesNotMatch(metaSource, /sparkle|glitter|confetti|unicorn|princess/i);
  assert.match(gameSource, /import\.meta\.env\.DEV/);
  assert.match(gameSource, /band/);
  assert.match(gameSource, /room/);
  assert.match(playSource, /unlockFromGesture/);
  assert.match(playSource, /bindPress/);
  assert.match(playSource, /pointerId/);
  assert.match(playSource, /pointercancel/);
  assert.doesNotMatch(playSource, /streak|perfect|combo|game over|score|timer/i);
  assert.doesNotMatch(playSource, /<input/i);
  assert.match(cssSource, /min-width:\s*84px/);
  assert.match(cssSource, /min-height:\s*84px/);
  assert.match(cssSource, /safe-area-inset/);
  assert.match(cssSource, /touch-action:\s*none/);
  assert.doesNotMatch(cssSource, /pink|#ffd4ec|sparkle|confetti/i);
});

test('pegs map onto a treble staff, and a shorter board does not throw notes away', () => {
  assert.equal(canLose(), false);
  assert.equal(PITCHES.length, 6);
  assert.deepEqual(PITCHES.map((pitch) => pitch.name), ['C', 'D', 'E', 'G', 'A', 'C']);
  const low = notePlace(0);
  const mid = notePlace(2);
  const high = notePlace(5);
  assert.equal(low.step, -2);
  assert.equal(low.ledger, true);
  assert.equal(low.octave, 4);
  assert.equal(mid.step, 0);
  assert.equal(mid.ledger, false);
  assert.equal(mid.name, 'E');
  assert.equal(high.step, 5);
  assert.equal(high.stem, 'down');
  assert.equal(notePlace(4).stem, 'up');
  assert.ok(low.ratio > mid.ratio, 'middle C sits below E on the staff');
  assert.ok(mid.ratio > high.ratio, 'high C sits above E');
  assert.deepEqual(ledgerSteps(-2), [-2]);
  assert.deepEqual(ledgerSteps(-1), []);
  assert.deepEqual(ledgerSteps(0), []);
  assert.equal(notePlace(9), null);

  const melody = emptyMelody();
  assert.equal(melody.length, STORE_BEATS);
  const placed = placePeg(melody, 0, 0);
  assert.equal(melody[0], null, 'placePeg does not mutate');
  assert.equal(placed[0], 0);
  assert.equal(placePeg(placed, 0, 0)[0], null, 'the same hole lifts the peg');
  assert.equal(placePeg(placed, 0, 3)[0], 3, 'one peg in a column');
  assert.equal(placePeg(placed, -1, 1)[0], 0);
  assert.equal(placePeg(placed, 0, 8)[0], 0);

  const later = placePeg(placed, 10, 4);
  assert.equal(visibleMelody(later, 8)[10], undefined);
  assert.equal(visibleMelody(later, 12)[10], 4);
  assert.equal(cycleBeats(8), 12);
  assert.equal(cycleBeats(12), 16);
  assert.equal(cycleBeats(16), 8);
  assert.deepEqual(BEAT_CHOICES, [8, 12, 16]);

  const notes = staffNotes(later, 8);
  assert.equal(notes.length, 8);
  assert.equal(notes[0].rest, false);
  assert.equal(notes[0].name, 'C');
  assert.equal(notes[0].step, -2);
  assert.equal(notes[1].rest, true);
  assert.equal(staffNotes(later, 12)[10].name, 'A');
});

test('a band part follows the melody, and the tempo stays in a gentle range', () => {
  const twinkle = songOf(TUNES[0].notes);
  assert.deepEqual(TUNES.map((tune) => tune.notes.length), [8, 8, 8, 8]);
  for (const tune of TUNES) {
    for (const degree of tune.notes) assert.ok(degree >= 0 && degree < 6, tune.id);
  }

  assert.equal(barRoot([0, 0, 3, 3]), 0);
  assert.equal(barRoot([4, 4, 3, 3]), 3);
  assert.equal(barRoot([null, null, null, null]), 0);
  assert.equal(patternFor(TUNES[0].notes), 'walk');
  assert.equal(patternFor([0, null, null, null, null, null, null, null]), 'quiet');
  assert.equal(patternFor([null, 2, null, 2, null, 2, null, 2]), 'skip');
  assert.equal(patternFor([0, null, 2, null, 0, null, 2, null]), 'heart');
  assert.equal(patternFor([]), 'quiet');

  const melodyOnly = bandParts(twinkle, 8, ['audrey'], 'heart');
  assert.equal(melodyOnly.length, 8);
  assert.deepEqual(melodyOnly.map((event) => event.freq), TUNES[0].notes.map((degree) => PITCHES[degree].freq));
  assert.ok(melodyOnly.every((event) => event.instrument === 'marimba'));

  const bass = bandParts(twinkle, 8, ['daddy'], 'heart').filter((event) => event.instrument === 'bass');
  assert.equal(bass.length, 2);
  assert.equal(bass[0].freq, PITCHES[0].freq / 2);
  assert.equal(bass[1].degree, 3);
  assert.equal(bass[1].freq, PITCHES[3].freq / 2);
  assert.ok(bass[0].dur > 3, 'the bass holds the bar');

  const cello = bandParts(twinkle, 8, ['mommy'], 'heart');
  assert.equal(cello[0].freq, 130.81, 'the cello sits an octave under C');
  assert.equal(cello[2].freq, 329.63, 'G in the tune gets an E under it');
  const flute = bandParts(twinkle, 8, ['mia'], 'heart');
  assert.equal(flute[0].freq, PITCHES[2].freq, 'the flute answers C with E');
  assert.ok(flute.every((event) => event.freq > 0));

  const drum = bandParts(twinkle, 8, ['luke'], 'heart');
  assert.deepEqual(drum.map((event) => event.beat), [0, 2, 4, 6]);
  assert.deepEqual(drum.map((event) => event.hit), ['strong', 'soft', 'strong', 'soft']);
  const walk = bandParts(twinkle, 8, ['luke'], 'walk');
  assert.equal(walk.length, 8);

  const together = bandParts(twinkle, 8, PLAYERS.map((player) => player.id), 'nope');
  assert.ok(together.some((event) => event.instrument === 'drum'), 'an unknown pattern falls back to one that fits');
  assert.equal(bandParts(twinkle, 8, [], 'walk').length, 0);
  assert.equal(bandParts(twinkle, 8, ['nobody'], 'walk').length, 0);

  const heard = soundingAt(bandParts(twinkle, 8, ['audrey', 'daddy', 'luke'], 'heart'), 3);
  assert.equal(heard.has('audrey'), true);
  assert.equal(heard.has('daddy'), true, 'the bass note is still holding');
  assert.equal(heard.has('luke'), false, 'a heart pattern rests on the fourth beat');

  assert.equal(tempoFromTaps([0, 750, 1500, 2250]), 80);
  assert.equal(tempoFromTaps([0, 500, 1000, 1500]), TEMPO_MAX);
  assert.equal(tempoFromTaps([0, 1200, 2400, 3600]), TEMPO_MIN);
  assert.equal(tempoFromTaps([0, 100]), TEMPO_DEFAULT);
  assert.equal(tempoFromTaps([0, 200, 400, 600], 92), 92, 'taps too close together are not a beat');
  assert.equal(tempoFromTaps([0, 700, 1200, 2100]), 86);
  assert.equal(tempoFromTaps('nope', 77), 77);
  assert.equal(dynamicsGain(0), GAIN_LOUD);
  assert.equal(dynamicsGain(1), GAIN_SOFT);
  assert.ok(dynamicsGain(0.5) < GAIN_LOUD && dynamicsGain(0.5) > GAIN_SOFT);
  assert.equal(dynamicsGain(-4), GAIN_LOUD);
  assert.equal(dynamicsGain(3), GAIN_SOFT);
  assert.ok(dynamicsGain('loud') < GAIN_LOUD);

  const ghost = ghostFor('star', 8);
  assert.deepEqual(ghost, TUNES[0].notes);
  assert.equal(ghostFor('nope', 8).every((note) => note == null), true);
  const copied = copyPeg(emptyMelody(), ghost, 3);
  assert.equal(copied[3], 3);
  assert.equal(matchesTune(emptyMelody(), 'star', 8), false);
  assert.equal(matchesTune(copyTune(emptyMelody(), 'star'), 'star', 8), true);
  assert.equal(copyTune(emptyMelody(), 'nope')[0], null);
});

test('the songbook keeps a handful of songs, and junk cannot invent one', () => {
  assert.equal(parseSave('nope').songs.length, 0);
  assert.equal(parseSave(null).draft.band[0], 'audrey');
  assert.deepEqual(parseSave('[]'), freshSession());
  const junk = parseSave(JSON.stringify({
    next: -3,
    draft: {
      melody: [0, 9, 'x', null, 4],
      beats: 7,
      band: ['nope', 'luke', 'luke', 'audrey'],
      drum: 'fanfare',
      tempo: 400,
      dynamics: 4,
      tune: 'nope',
    },
    songs: [
      { picture: 'rocket', melody: [0, 1, 2] },
      { id: 'ok', picture: 'sun', melody: [0, 1, 2, 3, 3, 3, 3, 3], beats: 12, band: ['mia'], drum: 'skip', tempo: 10, dynamics: 0 },
      { id: 'ok', picture: 'moon', melody: [1, 1, 1, 1, 1, 1, 1, 1] },
      'nope',
    ],
  }));
  assert.equal(junk.draft.melody[0], 0);
  assert.equal(junk.draft.melody[1], null);
  assert.equal(junk.draft.melody.length, STORE_BEATS);
  assert.equal(junk.draft.beats, 8);
  assert.deepEqual(junk.draft.band, ['audrey', 'luke']);
  assert.equal(junk.draft.drum, 'heart');
  assert.equal(junk.draft.tempo, TEMPO_MAX);
  assert.equal(junk.draft.dynamics, 1);
  assert.equal(junk.draft.tune, null);
  assert.equal(junk.songs.length, 1);
  assert.equal(junk.songs[0].id, 'ok');
  assert.equal(junk.songs[0].picture, 'sun');
  assert.equal(junk.songs[0].beats, 12);
  assert.deepEqual(junk.songs[0].band, ['mia']);
  assert.equal(junk.songs[0].drum, 'skip');
  assert.equal(junk.songs[0].tempo, TEMPO_MIN);
  assert.equal(junk.songs[0].dynamics, 0);
  assert.equal(junk.next, 2);

  const store = memory();
  let session = freshSession();
  session = {
    ...session,
    draft: {
      ...freshDraft(),
      melody: songOf([0, 2, 4]),
      beats: 8,
      band: ['audrey', 'daddy'],
      drum: 'heart',
      tempo: 90,
      dynamics: 0.2,
    },
  };
  session = addSong(session, 'bird');
  assert.equal(session.songs.length, 1);
  assert.equal(session.songs[0].picture, 'bird');
  assert.equal(session.songs[0].melody[2], 4);
  assert.equal(addSong(session, 'nope').songs.length, 1);
  session = addSong(session, 'moon');
  const loadedDraft = draftFromSong(session.songs[0]);
  assert.equal(loadedDraft.melody[0], 0);
  assert.deepEqual(loadedDraft.band, ['audrey', 'daddy']);
  assert.equal(loadedDraft.tempo, 90);
  assert.equal(draftFromSong({ picture: 'nope' }).band[0], 'audrey');

  session = replaceSong(session, session.songs[0].id, 'leaf');
  assert.equal(session.songs[0].picture, 'leaf');
  assert.equal(session.songs[0].id, 'song-1');
  assert.equal(replaceSong(session, 'missing', 'star').songs[0].picture, 'leaf');

  saveSession(session, store);
  const loaded = loadSession(store);
  assert.equal(loaded.songs.length, 2);
  assert.equal(loaded.songs[0].picture, 'leaf');
  assert.equal(loaded.songs[1].picture, 'moon');
  assert.equal(loaded.draft.tempo, 90);

  let full = freshSession();
  for (let i = 0; i < MAX_SONGS + 2; i += 1) full = addSong(full, PICTURES[i % PICTURES.length]);
  assert.equal(full.songs.length, MAX_SONGS);
  assert.equal(parseSave({ songs: full.songs.concat(full.songs) }).songs.length, MAX_SONGS);
});

test('an iPad can tap an 8-beat peg, and the band cards stay big', () => {
  for (const [width, height, insets] of IPAD_VIEWS) {
    const box = pegBox(width, height, insets, 8);
    assert.ok(box.peg >= 80, `${width}x${height} peg ${box.peg.toFixed(1)}`);
    assert.equal(box.dock, MIN_TAP);
    assert.ok(box.bar >= MIN_TAP);
    const wide = pegBox(width, height, insets, 16);
    assert.ok(wide.peg >= 40, `${width}x${height} wide peg ${wide.peg.toFixed(1)}`);
    const cards = bandBox(width, height, insets, 5);
    assert.ok(cards.card >= MIN_TAP, `${width}x${height} card ${cards.card.toFixed(1)}`);
  }
});

test('the room is pictures and people from the cast, with nothing to win', () => {
  for (const player of PLAYERS) {
    assert.equal(CAST[player.id].name.length > 0, true, player.id);
    const drawn = personSvg(player.id);
    assert.match(drawn, new RegExp(CAST[player.id].hair));
    assert.match(drawn, new RegExp(SKIN));
    assert.match(drawn, /#5E4632/);
  }
  assert.match(personSvg('mommy'), /data-grown="1"/);
  assert.match(personSvg('daddy'), /data-grown="1"/);
  assert.doesNotMatch(personSvg('audrey'), /data-grown/);
  const compose = markup({
    view: 'compose',
    phase: 'ready',
    beat: -1,
    line: 'Tap a peg.',
    melody: songOf(TUNES[0].notes),
    beats: 8,
    tune: 'star',
    band: ['audrey'],
    drum: 'heart',
    tempo: 80,
    dynamics: 0.4,
    songs: [],
  });
  assert.match(compose, /data-view="compose"/);
  assert.match(compose, /bd-hole is-on/);
  assert.match(compose, /bd-note/);
  assert.match(compose, /bd-copy/);
  assert.doesNotMatch(compose, /class="[^"]*score|game over|timer/i);
  const playing = markup({
    view: 'play',
    phase: 'playing',
    beat: 3,
    line: 'The band is playing your song.',
    melody: songOf(TUNES[0].notes),
    beats: 8,
    tune: null,
    band: ['audrey', 'daddy', 'luke'],
    drum: 'heart',
    tempo: 80,
    dynamics: 0.4,
    songs: [],
  });
  assert.match(playing, /is-playing/);
  assert.match(playing, /bd-playhead/);
  assert.match(playing, /aria-label="Rest"/);
  assert.match(playing, /data-player="daddy"/);
});
