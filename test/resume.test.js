import assert from 'node:assert/strict';
import test from 'node:test';
import { freshSession, canContinue } from '../src/games/band-room/save.js';
import { resumeTarget } from '../src/games/band-room/resume.js';
import { PUZZLES } from '../src/games/band-room/puzzles.js';
import { STEPS, entryStep } from '../src/games/band-room/story.js';

const withSolved = (n) => { const s = freshSession(); PUZZLES.slice(0, n).forEach((p) => { s.story.solved[p.id] = { s: p.solution, at: 1 }; }); return s; };

test('after a visit to the shelf or the Studio, Continue goes back into the story', () => {
  for (const screen of ['hub', 'studio']) {
    const s = withSolved(5); s.story.pos = { ...s.story.pos, screen, puzzle: null };
    const [name, params] = resumeTarget(s);
    assert.equal(name, 'story');
    assert.equal(params.ch, PUZZLES[5].ch);
  }
});

test('a migrated save with no story still goes to the shelf', () => {
  const s = freshSession(); s.records.push({ id: 'r1', kind: 'free' }); s.story.pos.screen = 'hub';
  assert.equal(canContinue(s), true);
  assert.deepEqual(resumeTarget(s), ['shelf', {}]);
});

test('free songs alone do not turn Begin into Continue', () => {
  const s = freshSession(); s.records.push({ id: 'r1', kind: 'free' }); s.free.draft.tracks.push({ who: 'audrey', notes: [] });
  assert.equal(canContinue(s), false);
});

test('with no usable position, the story restarts at the lines before the first open puzzle', () => {
  const s = withSolved(0); s.story.seen.chapters = [1];
  const [name, params] = resumeTarget(s);
  assert.equal(name, 'story'); assert.equal(params.step, 0);
  const c2 = PUZZLES.find((p) => p.ch === 2);
  const i = entryStep(c2.id);
  assert.equal(STEPS[2][i].k, 'line');
  assert.equal(STEPS[2][i - 1], undefined);
  assert.ok(STEPS[2].slice(i, STEPS[2].indexOf(STEPS[2].find((x) => x.k === 'puzzle'))).some((x) => x.k === 'choice'));
});
