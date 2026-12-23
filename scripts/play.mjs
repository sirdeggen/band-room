// Plays Band Room with real pointer input, for the studio gate (qa/gate.mjs).
// It reads window.__sparkleTest (never changes it), and it never taps Home.
export async function play({ page, shot, reload, assert, tap, drag, viewport = { width: 1024, height: 768 } }) {
  const S = () => page.evaluate(() => window.__sparkleTest.state());
  const T = () => page.evaluate(() => window.__sparkleTest.targets());
  const until = async (fn, what, ms = 20000) => {
    const t0 = Date.now();
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}`);
      await page.waitForTimeout(120);
    }
  };
  const target = async (name) => (await until(async () => (await T())[name], `the ${name} button`));
  const idle = () => until(async () => { const s = await S(); return !s.busy; }, 'the screen to settle');
  const press = async (name) => { await idle(); const t = await target(name); await tap(t.x, t.y); };
  const fit = async (where) => { const f = await page.evaluate(() => window.__sparkleTest.fit()); assert(f.filter((x) => x.problem !== 'small').length === 0, `${where}: layout problems ${JSON.stringify(f.slice(0, 4))}`); };
  let shots = 0; const seen = new Set();
  const once = async (label) => { if (shots < 8 && !seen.has(label)) { seen.add(label); shots += 1; await shot(label); } };
  const pick = (s) => `${s.screen}:${s.puzzleId || ''}:${s.line}`;

  await until(async () => (await S()).screen === 'title', 'the title');
  await page.waitForTimeout(300);
  await shot('title'); await fit('title');
  let solved = 0;
  await press('begin');

  // click through the story until a puzzle opens
  const advance = async () => {
    for (let i = 0; i < 80; i += 1) {
      await idle();
      const s = await S();
      if (s.screen === 'puzzle') return s;
      if (s.screen === 'opening') { await once('story'); const before = pick(s); await press('next'); await until(async () => { const n = await S(); return pick(n) !== before || n.screen !== 'opening'; }, 'the next line', 8000); await page.waitForTimeout(380); } else if (s.screen === 'choice') { await once('choice'); await press('choice0'); await page.waitForTimeout(500); } else if (s.screen === 'rest') { await once('rest'); return s; } else await page.waitForTimeout(250);
    }
    throw new Error('the story did not reach a puzzle');
  };
  const solve = async (id) => {
    for (let i = 0; i < 40; i += 1) {
      const s = await S();
      if (s.ready) return;
      const steps = await page.evaluate(() => window.__sparkleTest.plan());
      assert(steps.length > 0, `${id}: no plan though not solved`);
      const st = steps[0];
      if (st.op === 'drag') await drag(st.from.x, st.from.y, st.to.x, st.to.y); else await tap(st.at.x, st.at.y);
      await page.waitForTimeout(280);
    }
    throw new Error(`${id} did not solve in 40 steps`);
  };
  const pressRecord = async () => {
    await until(async () => (await S()).ready, 'the puzzle to be solved');
    await shot(`solved-${(await S()).puzzleId}`);
    await press('press'); await until(async () => (await S()).screen === 'press', 'the pressing room');
    await press('colourway0'); await page.waitForTimeout(400);
    await press('pressIt');
    await until(async () => (await S()).screen !== 'press', 'to leave the pressing room', 30000);
    solved += 1;
  };

  let s = await advance();
  assert(s.screen === 'puzzle', 'a puzzle opened');
  await solve(s.puzzleId); await pressRecord();
  s = await advance(); await solve(s.puzzleId); await pressRecord();
  s = await advance();
  const third = s.puzzleId;
  // one piece, then a reload in the middle of the puzzle
  const steps = await page.evaluate(() => window.__sparkleTest.plan());
  const st = steps[0];
  await drag(st.from.x, st.from.y, st.to.x, st.to.y);
  await until(async () => (await S()).placed === 1, 'one piece on the board');
  await page.waitForTimeout(300);
  await reload();
  await until(async () => (await S()).screen === 'title', 'the title after reload');
  const t = await S();
  assert(t.canContinue, 'Continue is offered after a reload');
  await shot('continue');
  await press('continue');
  s = await until(async () => { const n = await S(); return n.screen === 'puzzle' && n; }, 'the puzzle to come back');
  assert(s.puzzleId === third, `the same puzzle came back (${s.puzzleId} vs ${third})`);
  assert(s.placed === 1, `the board was restored (${s.placed} pieces)`);
  await solve(third); await pressRecord();
  await shot('end');
  await reload();
  await until(async () => (await S()).screen === 'title', 'the title');
  // the shelf is a visit, not a move: Story still goes back into the story, and the record player can be closed
  await press('shelf'); await until(async () => (await S()).screen === 'shelf', 'the shelf'); await idle();
  await page.waitForTimeout(500); await fit('shelf'); await shot('shelf');
  const onShelf = await T(); const recId = Object.keys(onShelf).filter((k) => k.startsWith('rec-')).pop();
  assert(recId, 'her records stand on the shelf');
  await tap(onShelf[recId].x, onShelf[recId].y);
  await until(async () => (await S()).overlay === 'player', 'the record player');
  await page.waitForTimeout(400);
  const cl = (await T()).close;
  assert(cl && cl.x > 0 && cl.y > 0 && cl.x < viewport.width && cl.y < viewport.height, `Close is on screen in the record player ${JSON.stringify(cl)}`);
  await fit('player'); await shot('player');
  await press('close'); await until(async () => (await S()).overlay === 'wall', 'the shelf wall again');
  // a solved puzzle can be played again from its chapter poster, on an empty board; her place in the story stays put
  const before = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('sparkle-band-room')).story.pos));
  await press('poster-1'); await until(async () => (await S()).overlay === 'chapter', 'the chapter picker'); await page.waitForTimeout(300);
  await shot('chapter-picker');
  const again = Object.keys(await T()).find((k) => k.startsWith('again-'));
  assert(again, 'the picker lists a puzzle she has solved');
  await press(again);
  const rp = await until(async () => { const n = await S(); return n.screen === 'puzzle' && n; }, 'the replayed puzzle');
  assert(rp.placed === 0, `the replayed board starts empty (${rp.placed})`);
  await solve(rp.puzzleId);
  await press('press'); await until(async () => (await S()).screen === 'press', 'the pressing room again');
  await press('colourway0'); await page.waitForTimeout(400); await press('pressIt');
  await until(async () => (await S()).screen === 'shelf', 'the shelf after pressing again', 30000);
  const after = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('sparkle-band-room')).story.pos));
  assert(after === before, `playing a chapter again leaves the story place alone (${before} vs ${after})`);
  await idle();
  await press('story');
  const back = await until(async () => { const n = await S(); return n.screen !== 'shelf' && n.screen !== 'title' && n; }, 'the story after the shelf');
  assert(['opening', 'choice', 'puzzle', 'rest'].includes(back.screen), `Story after the shelf lands in the story, not ${back.screen}`);
  await reload();
  await until(async () => (await S()).screen === 'title', 'the title');
  await press('newGame');
  await until(async () => (await S()).screen === 'confirm', 'the confirm card');
  await press('confirmNew');
  const f = await until(async () => { const n = await S(); return n.screen === 'title' && n; }, 'the title after New game');
  assert(f.progress.solved.length === 0, 'New game cleared the story');
  assert(!f.canContinue || f.progress.solved.length === 0, 'fresh');
  return { solved, continued: true, reset: true };
}
