import { PUZZLES } from './puzzles.js';
import { hasStoryProgress } from './save.js';
import { entryStep } from './story.js';

/**
 * Where Continue goes, as [screen, params]. The shelf and the Studio are visits: they never move
 * the story position, so Continue after one still lands in the story. Only a migrated save with
 * no story at all goes to the shelf.
 */
export function resumeTarget(session) {
  const st = session.story; const pos = st.pos;
  const first = PUZZLES.find((p) => !st.solved[p.id]);
  const story = hasStoryProgress(session);
  const target = (() => {
    switch (pos.screen) {
      case 'puzzle': return pos.puzzle ? ['puzzle', { id: pos.puzzle }] : null;
      case 'opening': case 'choice': return ['story', { ch: pos.ch, step: pos.step }];
      case 'press': return pos.puzzle && st.solved[pos.puzzle] ? ['press', { id: pos.puzzle }] : null;
      case 'rest': return ['rest', { ch: pos.ch }];
      case 'designer': return ['designer', { ch: pos.ch }];
      case 'hub': return story ? null : ['shelf', {}];
      case 'studio': return story ? null : ['studio', {}];
      default: return null;
    }
  })();
  if (target) return target;
  if (!first) return ['rest', { ch: 5 }];
  return ['story', { ch: first.ch, step: entryStep(first.id) }];
}
