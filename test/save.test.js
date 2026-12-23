import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SAVE_KEY, createSaver, freshSession, hasProgress, loadSession, parseSave, resetStory, saveSession, chapterOf } from '../src/games/band-room/save.js';
import { CAPS } from '../src/games/band-room/records.js';
import { PUZZLES } from '../src/games/band-room/puzzles.js';

const v1 = readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8');
const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const solvedAll = (n) => Object.fromEntries(PUZZLES.slice(0, n).map((p) => [p.id, { s: p.solution, at: 5 }]));

test('nothing, junk and the gate payloads give a fresh game and never throw', () => {
  for (const raw of [null, undefined, '', 'not json', '[]', '7', '{"v":99,"x":[1,', '{"v":2,"chapter":"zz","done":7,"progress":null}', '{"v":2}']) {
    const s = parseSave(raw);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(freshSession())), String(raw));
    assert.equal(hasProgress(s), false);
  }
});

test('a newer version is backed up and the game starts fresh', () => {
  const raw = '{"v":99,"story":{}}';
  const store = memory({ [SAVE_KEY]: raw });
  const s = loadSession(store);
  assert.equal(hasProgress(s), false);
  assert.equal(store.getItem(`${SAVE_KEY}:backup`), raw);
});

test('storage that throws on get and set still gives a game', () => {
  const bad = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const s = loadSession(bad);
  assert.equal(hasProgress(s), false);
  assert.equal(saveSession(s, bad), false);
  assert.equal(loadSession(null).v, 2);
});

test('the first Band Room save becomes free records and the original is kept', () => {
  const store = memory({ [SAVE_KEY]: v1 });
  const s = loadSession(store);
  assert.deepEqual(s.records.map((r) => r.title), ['Sun Song', 'Moon Song']);
  assert.equal(s.records.every((r) => r.kind === 'free'), true);
  const sun = s.records[0];
  assert.deepEqual(sun.tracks.map((t) => [t.who, t.ev.length]), [['audrey', 8], ['luke', 4]]);
  const drum = sun.tracks.find((t) => t.who === 'luke').ev;
  assert.deepEqual(drum.map((e) => [e.c, e.hit]), [[0, 'strong'], [4, 'soft'], [8, 'strong'], [12, 'soft']]);
  assert.equal(s.free.draft.bars, 2);
  assert.deepEqual(s.story.solved, {});
  assert.equal(s.story.pos.screen, 'hub');
  assert.equal(hasProgress(s), true);
  assert.equal(store.getItem(`${SAVE_KEY}:v1`), v1);
  assert.deepEqual(parseSave(JSON.stringify(parseSave(v1))), parseSave(v1), 'round trip');
});

test('an untouched first save is a fresh game with no Continue', () => {
  const s = parseSave('{"draft":{"melody":[null,null],"beats":8,"band":["audrey"]},"songs":[],"next":1}');
  assert.equal(hasProgress(s), false);
});

test('a forged solved flag cannot open a chapter', () => {
  const forged = { v: 2, story: { solved: { c1p1: { s: ['ta'], at: 1 }, c1p2: { s: ['rest', 'rest', 'rest', 'rest'], at: 1 } } } };
  const s = parseSave(JSON.stringify(forged));
  assert.deepEqual(s.story.solved, {});
  const good = parseSave(JSON.stringify({ v: 2, story: { solved: solvedAll(4) } }));
  assert.equal(Object.keys(good.story.solved).length, 4);
  assert.equal(good.story.chapter, 2);
  assert.equal(chapterOf(good.story.solved), 2);
});

test('records keep to their caps and drop duplicates and junk', () => {
  const rec = (i) => ({ id: `r-free-${i}`, kind: 'free', title: 'x'.repeat(80), look: { colour: 9, layout: -1, friend: 'nobody', word: 'Sun' }, tracks: [{ who: 'luke', inst: 'drum', ev: [{ c: 0, len: 2, hit: 'strong' }, { c: 999, len: 2 }, { c: 1.5 }] }, { who: 'x' }] });
  const many = Array.from({ length: 40 }, (_, i) => rec(i)).concat([rec(0), null, 5, { kind: 'zz' }]);
  const s = parseSave(JSON.stringify({ v: 2, records: many }));
  assert.equal(s.records.length, CAPS.free);
  assert.equal(s.records[0].title.length, 40);
  assert.deepEqual(s.records[0].look, { colour: 0, layout: 0, friend: 'audrey', word: 'Sun', motif: '' });
  assert.deepEqual(s.records[0].tracks, [{ who: 'luke', inst: 'drum', ev: [{ c: 0, len: 2, hit: 'strong' }] }]);
});

test('a puzzle on the board comes back with its pieces; a board for an unreached puzzle does not', () => {
  const s = parseSave(JSON.stringify({ v: 2, story: { solved: solvedAll(2), pos: { screen: 'puzzle', puzzle: 'c1p3', ch: 1 }, board: { puzzle: 'c1p3', state: { tiles: ['ta', null, null, null] }, hint: 2 } } }));
  assert.equal(s.story.pos.puzzle, 'c1p3');
  assert.deepEqual(s.story.board.state.tiles, ['ta', null, null, null]);
  assert.equal(s.story.board.hint, 2);
  const none = parseSave(JSON.stringify({ v: 2, story: { pos: { screen: 'puzzle', puzzle: 'c3p8' }, board: { puzzle: 'c3p8', state: {} } } }));
  assert.equal(none.story.board, null);
  assert.equal(none.story.pos.screen, 'title');
});

test('autosave: soon waits 200 ms and batches, now writes at once, flush writes what is waiting', () => {
  const store = memory();
  let fire = null; let cleared = 0;
  const s = freshSession();
  const saver = createSaver(() => s, store, { setTimer: (fn, ms) => { assert.equal(ms, 200); fire = fn; return 1; }, clearTimer: () => { cleared += 1; fire = null; } });
  saver.soon(); saver.soon(); saver.soon();
  assert.equal(store.getItem(SAVE_KEY), null);
  fire();
  assert.ok(store.getItem(SAVE_KEY));
  assert.equal(saver.count(), 1);
  s.settings.sound = false;
  saver.soon();
  saver.flush();
  assert.equal(JSON.parse(store.getItem(SAVE_KEY)).settings.sound, false);
  saver.now();
  assert.equal(saver.count(), 3);
  assert.ok(cleared >= 1);
});

test('New game keeps free records, the draft and settings, and clears the story', () => {
  const s = parseSave(JSON.stringify({ v: 2, settings: { voice: false }, story: { solved: solvedAll(4) }, records: [{ id: 'r-free-1', kind: 'free', title: 'Mine' }, { id: 'r-c1p1', kind: 'single', puzzle: 'c1p1', title: 'A' }, { id: 'lp1', kind: 'lp', ch: 1, title: 'LP' }] }));
  assert.equal(s.records.length, 3);
  const r = resetStory(s);
  assert.deepEqual(r.story.solved, {});
  assert.deepEqual(r.records.map((x) => x.id), ['r-free-1']);
  assert.equal(r.settings.voice, false);
});
