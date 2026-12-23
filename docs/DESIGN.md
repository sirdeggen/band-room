# Band Room: design document

Binding sources: `sparkle-studio/docs/BIBLE.md` and the `## band-room` section of `BRIEFS.md`. This document turns them into one build. Where it says "must" the engineer has no choice; where it gives a number, use that number.

**One-line game.** Audrey's five-piece band all play at once and nobody can be heard. She learns to write rhythm, make room, take turns and pass a tune on, until the band can play a concert for the people of Maple House. Everything she makes is pressed as a record, and the records live on a shelf in the Band Room.

**Virtue:** cooperation and taking turns. It is never said as a rule. It is the verb of the game: *make room so that every friend is heard*, and *hand the turn on*.

**Look:** a 1950s-60s jazz record sleeve. Three flat inks (teal, mustard, hot magenta) plus black, printed on cream paper, deliberately off-register, with overprint where inks cross. Every sound is a graphic shape. Fonts: Righteous (display and labels) and Andika (everything she reads).

**Format of this document.** Two blocks are machine-read by `docs/verify-puzzles.mjs` (the puzzle JSON in section 4, the dialogue tables in section 2). Run `node docs/verify-puzzles.mjs docs/DESIGN.md`. It checks every stored solution, counts all solutions, checks that the lazy first guess fails, and checks line lengths. Keep the document and the script in step; the engineer turns the script into `rules.js` and a test.

---

## 0. Vocabulary used everywhere

- **Cell**: half a beat. A bar has 4 beats and 8 cells (0..7). All hit positions are integers in cells.
- **Tile** (rhythm): `ta` = one beat, one hit at the start. `titi` = one beat, two hits (cells 0 and 1 of the beat). `rest` = one beat, no hit. `taa` = two beats, one hit at the start (it sounds for both beats). Teaching syllables are the Kodaly ones: *ta*, *ti-ti*, *ta-a*, and a rest which is written as a hollow block and said "rest".
- **Pitch**: six pentatonic degrees, numbered 0..5: C4 D4 E4 G4 A4 C5. Home is C (degree 0 or 5). Any mix of these notes sounds pleasant, so a pitch can never be "wrong"; only a rule can be unmet.
- **Stamp**: a fixed rhythm pattern of hits inside one 8-cell bar loop, which she slides left or right (wrapping round the end). Used for layering.
- **Clash**: two lanes with a hit in the same cell. It is drawn as a knot (section 3) and it is never punished.
- **Wish card**: a small card above the board that says one rule in words and a picture. It is hollow while unmet and filled when met. This is the control of error for every puzzle type.
- **Friend**: Daddy (upright bass), Mommy (cello), Mia (flute), Luke (hand drum), Audrey (marimba). Names, pronouns and hair come from `src/cast.js`. The care-home friend is the new, invented Mrs. Wren (she is a made-up character and has no personal details).

---

## 1. Audit of the current build

I built and played `3904526`. Screens seen: title (five peg people in a beige room with a window), compose (6x8 hole board, five dock buttons), band picker (five tall cards), play (one peg person at a marimba, a staff, a baton), portrait. I read all of `src/games/band-room/`.

What the current game is: a free pentatonic composer. The player pokes pegs into a 6x8 board, picks who plays, and presses play. Parts for the other four friends are generated automatically. There is a songbook of six songs and four public-domain tunes to copy. There is no story, no puzzle, no goal and nothing to understand; the "band" is a toggle.

Audit against the Montessori and calm rules:

| Piece | Verdict | Why |
|---|---|---|
| Wood-toy look, peg people, cream rounded buttons, Fredoka | **Go** | The look the bible says to leave. Also fails the "brief is unmistakably different" rule. |
| 6x8 peg board with holes | **Go** | One big abstract grid; no isolated difficulty; no feedback beyond sound. Pitch-by-hole hides the idea of a beat. |
| Auto-generated band parts (`bandParts`) | **Go as a player feature, stay as the engine of free play** | In the story each part must be made by her, otherwise she is not cooperating, only pressing "band". Free play keeps an "autoplay helper" (section 5). |
| Dynamics hand-slider, tempo taps, 8/12/16 length cycle | **Go** | Three abstract controls with no teaching purpose. Tempo is fixed per puzzle (72 bpm, a walking pace). |
| Staff view | **Go from the main board; stays as one idea** | A treble staff is too abstract at five. Reading arrives as tile notation in chapter 5 (puzzle 14), then as a printed "score card" on the shelf. |
| Song picture sleeve (8 pictures) | **Adapt** | The idea of a shelf of kept songs stays. It becomes the sleeve designer and the shelf (section 5). |
| "Learn a tune" ghost pegs (Twinkle, Mary, buns, bell) | **Go** | Copy-the-ghost has no thinking in it. The tunes remain as free-play stamps (section 5). |
| Pentatonic scale in C, degrees 0..5, `PITCHES`, `partFreq`, `barRoot`, `patternFor` | **Stay** (move to `pitch.js`) | Correct, and it makes every melody safe. |
| `sound.js`: marimba, bass, cello, flute, drum synths, room reverb, bus, scheduler | **Stay, extended** | Good instruments with their own character. Add the sounds in section 7. |
| `clock.js` | **Stay** | Audio-clock scheduling with lookahead is right. Tests stay. |
| `speech.js`, `createVoice` use | **Stay** | Narrator `band-room` voice F3 already exists in `speakers.js`. |
| Save key `sparkle-band-room`, 6-song cap, sanitising `parseSave` | **Stay as a pattern; payload changes (section 8)** | |
| `kit/wood.js`, `view.js`, `art.js`, `game.css`, `play.js`, `layout.js` | **Go** | Wood look. `kit/motion.js`, `kit/touch.js`, `press.js` stay. |
| Fredoka font, `OFL.txt` for it | **Go** | Replaced by Righteous and Andika. |

Why the new design suits the calm rules: no timers, no score, no streak. She is never judged on timing. The playback is a reward she asks for, not a test. Every state is reversible with Undo. A tangle is information, not failure. The hint button costs nothing.

---

## 2. Story bible

### 2.1 Shape

Five chapters. Each has its own place, hour and weather. Each adds exactly one musical idea and one social idea.

| Ch | Title | Place, hour, weather | Musical idea | Social idea | Puzzles |
|---|---|---|---|---|---|
| 1 | Everybody at Once | The Band Room, Saturday morning, bright sun | the beat, ta, ti-ti, rest, ta-a | one friend at a time | 4 |
| 2 | Room to Breathe | The Band Room stage, afternoon, steady rain | layers, clash, groove, tutti | make room for each voice | 3 |
| 3 | Question and Answer | The back steps, golden hour, a warm wind with leaves | call and response, home, passing a tune | taking turns | 3 |
| 4 | The Night Tram | A tram to Maple House, blue night, snowing | ostinato, pattern length, contour | patience, keeping a steady part for others | 3 |
| 5 | Maple House | The Maple House sunroom, early evening, snow at the windows, lamplight | reading rhythm, form, the whole band | everyone heard, in the right order | 3 |

How the virtue shows in play (all three at once, never lectured):

1. **The mechanic is the virtue.** In chapters 2 and 5 she wins nothing by making her own part louder; the only way to be done is to slide parts so that every friend's shapes are clear. Making room for others is the whole move.
2. **Turns are literal.** Chapter 3 is call and response and passing a tune bar by bar; the board spotlights one friend at a time and the others wait with their instruments down.
3. **A real, safe choice in chapters 2 to 5: "Who counts us in?"** The narrator always names who has not had a turn yet. She can pick a friend, or pick herself. Nothing is penalised. If she keeps the baton herself, the friends say "Okay. Maybe next time?" and look at the floor (the characters show the *thinking/shy* state for the whole chapter). At the chapter's resting scene a fourth, equal-size picture button appears, **Hand over the baton**. Pressing it is the mending: the friend plays a special count-in and says thanks, their face turns glad, and the LP credits read "Counted in by Audrey and Luke". Not pressing it is also allowed; the credit then reads "Counted in by Audrey". The story never forces it and never reminds more than once (the next chapter's choice line again names who has not had a turn, which is the only reminder).

### 2.2 Ending

The concert at Maple House. She builds the big finish (everyone lands together on the star, nothing else tangled) and then the programme (who plays when). The concert plays out as the arrangement she built: the camera moves along the sunroom, each friend's turn is spotlit in order, then all five play as one while Mrs. Wren taps her cane in time. A care-home neighbour hums. The last picture is the record of the night pressed and put on the shelf as the fifth LP, "Live at Maple House". Then the resting scene: stay and look at the shelf, free play, or (if she wishes) replay any chapter. There is no "end screen", only the resting scene.

### 2.3 Pacing rules (calm)

- A chapter never starts by itself. It ends at its resting scene (the shelf wall with that chapter's records and the LP designer). Buttons of equal size: **Stay and look**, **Next chapter**, **Free play** (and **Hand over the baton** only if she kept it).
- After the third chapter *finished in one sitting* the resting scene shows the pause card once (line `pause.1`): **Rest now** (returns to the title) or **Keep going**. A sitting is one page load; the counter is not saved.
- No chapter shows a locked future chapter. Only reached chapters appear on the poster board.

### 2.4 Dialogue and narration: final wording

Rules for every line: 12 words or fewer, one idea. Every line is shown as text and spoken by `speech.speak(text, who)` (`who` = cast id, `narrator`, or for Mrs. Wren `narrator`, with her name shown on the caption). `{A}` and `{B}` are replaced by names. The verifier reads these tables.

**Title, shelf, general**

| id | who | line |
|---|---|---|
| t.begin | narrator | Band Room. Everybody wants to play at once. |
| t.continue | narrator | Welcome back to the Band Room. |
| t.new | narrator | Start the story again? Your own songs stay on the shelf. |
| sh.open | narrator | Your records. Tap one to play it. |
| sh.lp | narrator | A long-playing record spins about thirty-three times a minute. |
| sh.groove | narrator | A record's sound is a wiggly groove. A needle reads it. |
| fp.open | narrator | Your own songs. Add parts and slide them where you like. |
| fp.press | narrator | Press it as a record when you are happy. |
| rest.text | narrator | You made this. Stay and look, or choose what is next. |
| pause.1 | narrator | That was a lot of music. Rest your ears for a while? |
| press.1 | narrator | Pick the colours, then press it. |
| dz.album | narrator | Design the sleeve for this album. |
| dz.free | narrator | Design the sleeve for your song. |
| press.2 | narrator | Pressed and put on the shelf. |
| f.audrey | narrator | Marimba: wooden bars you hit with mallets. |
| f.daddy | narrator | Upright bass: the biggest string player. Daddy plucks it. |
| f.mommy | narrator | Cello: bowed, and held between the knees. |
| f.mia | narrator | Flute: you blow across the hole to make a note. |
| f.luke | narrator | Hand drum: played with bare hands. |

**Help, in every puzzle** (templates; the engine fills the blanks from the solver)

| id | who | line |
|---|---|---|
| h1.clash | narrator | Look at the tangle on beat {n}. |
| h1.gap | narrator | Look at the empty place on beat {n}. |
| h1.done | narrator | This part is done. Try the other tab. |
| h1.rule | narrator | Look at the wish card that is still hollow. |
| h2.layer | narrator | Try sliding {A} {n} {places} {dir}. |
| h2.fill | narrator | Try a {tile} on beat {n}. |
| h2.rest | narrator | Take the note out of slot {n}. It is a rest. |
| h2.pitch | narrator | Try the note {A} in slot {n}. |
| h2.form | narrator | Try the {A} card in place {n}. |
| h3.show | narrator | Watch. I will place one piece. |
| h3.last | narrator | The last piece is yours. |
| listen | narrator | Press play to hear it. |

**Chapter 1: Everybody at Once**

| id | who | line |
|---|---|---|
| c1.o1 | narrator | Saturday morning. Sunlight fills the Band Room. |
| c1.o2 | narrator | Audrey's band is practising for a party at Maple House. |
| c1.o3 | mommy | Ready? One, two, three, four! |
| c1.o4 | narrator | Everybody plays at once. Nobody can hear anybody. |
| c1.o5 | mia | I can't even hear my own flute! |
| c1.o6 | luke | Was that a song? It sounded like falling pots. |
| c1.o7 | daddy | Let us start small. One friend at a time. |
| c1.o8 | narrator | A beat is a steady pulse, like a heartbeat. |
| c1.p1.in | luke | I walk to the beat. Left, right, left, right. |
| c1.p2.in | mia | My turn! Birds sing quick. |
| c1.p3.in | daddy | Even I need to breathe. |
| c1.p4.in | mommy | Now something long and slow. |
| c1.e1 | narrator | Now all four friends play their bars together. |
| c1.e2 | narrator | Everybody at once, again. It is a muddle. |
| c1.e3 | audrey | Each of us sounds good alone. Together we crash. |
| c1.e4 | daddy | Then we must make room for everyone. |

**Chapter 2: Room to Breathe**

| id | who | line |
|---|---|---|
| c2.o1 | narrator | Afternoon. Rain taps on the tall windows. |
| c2.o2 | daddy | Rain has a rhythm too. We must fit with it. |
| c2.o3 | luke | I played hard, but nobody heard my drum. |
| c2.o4 | audrey | That is not fair. Everyone should be heard. |
| c2.o5 | mommy | Then give each sound its own space. |
| c2.o6 | narrator | Each sound makes a shape. Two on one beat tangle. |
| c2.o7 | narrator | That tangle is a clash. Slide parts until shapes stand apart. |
| c2.e1 | narrator | Rain, drum, flute and bass. Everyone is heard. |
| c2.e2 | luke | I can hear me. And I can hear you! |
| c2.e3 | mommy | That is what careful listening makes. |

**Chapter 3: Question and Answer**

| id | who | line |
|---|---|---|
| c3.o1 | narrator | Evening. The rain has gone. Gold light fills the back steps. |
| c3.o2 | mia | Let us talk using only music. |
| c3.o3 | narrator | Mia plays a question. It goes up and waits. |
| c3.o4 | narrator | Then someone answers. That is call and response. |
| c3.o5 | luke | Taking turns is the whole trick! |
| c3.b1 | mommy | Now you write both sides, Audrey. |
| c3.b2 | daddy | Four friends can share one tune. Pass it round. |
| c3.e1 | narrator | The wind lifts the leaves. The steps are full of music. |
| c3.e2 | daddy | Nobody played over anybody. |
| c3.e3 | audrey | It is like talking. You wait, then you answer. |

**Chapter 4: The Night Tram**

| id | who | line |
|---|---|---|
| c4.o1 | narrator | Night. The band rides the tram to Maple House. |
| c4.o2 | narrator | Snow drifts past the windows. The wheels go clack-a-clack. |
| c4.o3 | luke | Clack-a-clack, clack-a-clack. It never stops! |
| c4.o4 | daddy | A pattern that repeats like that is an ostinato. |
| c4.o5 | mia | Stubborn music! I like it. |
| c4.b1 | narrator | The snow thickens. The carriage edges disappear. |
| c4.b2 | mommy | Now a tune can float on top. |
| c4.e1 | narrator | The tram glides on through the snow. |
| c4.e2 | mia | I can see lamps. We are nearly there! |

**Chapter 5: Maple House**

| id | who | line |
|---|---|---|
| c5.o1 | narrator | Maple House. The sunroom is warm. Snow presses at the glass. |
| c5.o2 | narrator | Mrs. Wren: Oh, you are the band! Come in, come in. |
| c5.o3 | narrator | Mrs. Wren: I used to play piano. I will listen carefully. |
| c5.o4 | mommy | Deep breath, everyone. We know what to do. |
| c5.o5 | narrator | Mrs. Wren hums a rhythm to start them off. |
| c5.b1 | narrator | Mrs. Wren: Lovely! Now play me a whole song. |
| c5.b2 | daddy | Last job. The big finish, then the programme. |
| c5.e1 | narrator | The lamps glow. The band plays for Maple House. |
| c5.e2 | narrator | Each friend takes a turn. Then all five play as one. |
| c5.e3 | narrator | Mrs. Wren: Every part was clear. How lovely. |
| c5.e4 | audrey | Everyone was heard because everyone made room. |
| c5.e5 | narrator | Together, they made more than any one alone. |
| c5.e6 | narrator | Live at Maple House. Now design the sleeve. |

**Who counts us in** (chapters 2 to 5; the friend named is the one picked, `{A}` and `{B}` are the friends who have had the fewest turns; pick-list is always two such friends and Audrey)

| id | who | line |
|---|---|---|
| ci.one | narrator | Who counts us in? {A} has not counted in yet. |
| ci.two | narrator | Who counts us in? {A} and {B} have not counted in yet. |
| ci.all | narrator | Who counts us in? Everyone has had a turn. |
| ci.go | narrator | One, two, three, four! |
| ci.me | narrator | Audrey keeps the baton. The others look at the floor. |
| ci.maybe | narrator | Okay. Maybe next time? |
| ci.mend | narrator | Audrey hands the baton to {A}. The room feels brighter. |
| ci.thanks | narrator | Really? Thank you, Audrey! |

Per-puzzle lines (`ask`, `word`, `clue`, `done`, `react`) live in the puzzle JSON in section 4 and are also length-checked. `word` is spoken once, the first time that idea appears (the idea is then not repeated); `ask` is spoken every time the puzzle opens; `done` and `react` follow a solve; `clue` is spoken as hint level 1 (before the generic one).

**Voice notes.** Lines are synthesised on the device and cached; the build makes no audio clips. Call `voice.prepare()` for a whole chapter's lines when it opens. Respell for the model, never on screen: `ostinato` -> "ostin-ah-toe", `tutti` -> "too-tee", `taa` -> "tah-ah", `titi` -> "tee-tee", `Wren` -> "Ren". Never await voice; the gate aborts the model and the game must be fully playable and not stall in silence.

---
## 3. Core interaction

### 3.1 The sleeve board

Every puzzle is played on one screen, the **sleeve board**: a strip of big printed blocks that she builds with her hands, and a tray of pieces below it. She is never asked to tap in time. Sound is a reward she asks for with **Play** (84 px, the one big button).

Screen regions (landscape 1024x768; every number scales with `layout.js`, safe-area insets added to the outer margin):

```
+----------------------------------------------------------------------+
| (Home 72) [ instruction line, Andika 700 26px, speaker 64 ]  [snd 64] |  y 0..92
+--------------------------------------------------------+--------------+
| wish cards row (each 64 high)                          |              |
| lane label | cell grid ........................        |  right rail  |
| lane label | ...                                       |  Play  84    |
| lane label | ...                                       |  Hint  84    |
| lane label | ...                                       |  Undo  72    |
+--------------------------------------------------------+  Press  84   |
| Audrey bust (180) | TRAY of pieces (tiles/stamps/cards)|  (appears)   |
+--------------------------------------------------------+--------------+
```

- Landscape: board x from 16 to W-128, y from 100 to 548. Right rail 112 wide holds Play, Hint, Undo, and (only when rules are met) Press. Tray y 556..H-16.
- Portrait 768x1024: instruction row 92 high; wish cards under it (64); board y 170..740; tray y 750..920 with Audrey's bust at the left; action row y 930..1008 holds Play, Hint, Undo, Press side by side (84 each, 16 gap).
- Cells are at least 64 px wide everywhere: landscape 8 cells = (W-128-16-label 96) / 8 = 97 px at 1024. Portrait: (768-32-80)/8 = 82 px. At 390x844: the board becomes one bar high and scrolls by page (bars are tabs: tap the bar tag to switch); tiles 64 px; Play/Hint/Undo 64. At 1366x1024 everything scales by `min(W/1024, H/768)` up to 1.3 with the same structure.
- Lane label: a 72-px portrait of the friend (head and shoulders, cropped in a square, off-register outline) and the instrument shape key.
- Audrey bust (tray corner): she reacts (section 6.5). Her bust is at least 180 px high wherever the board allows (landscape and portrait both). Tapping her speaks the instruction line again.
- Home is always at top-left, 72 px, safe-area aware. It returns through `onHome`. It is the only way off the game.
- Instruction line is plain text, 26 px Andika 700, up to two lines, never clipped; tap it (or the speaker) to hear it again.

### 3.2 Pieces, shapes and sounds

Every sound makes a graphic shape. Shape, ink and instrument are tied together so that colour is never the only cue:

| Friend | Instrument | Shape (hit) | Ink | Sound character |
|---|---|---|---|---|
| Luke | hand drum | square block | magenta, solid | dry thud, two heights |
| Daddy | upright bass | big circle | teal, solid | round, low |
| Mommy | cello | half-disc (arch) | mustard, solid | bowed swell |
| Mia | flute | thin diamond | teal, 50% halftone | breathy, bright |
| Audrey | marimba | rounded bar (pill) | magenta, 50% halftone | wooden, short ring |
| Rain | rain | three short vertical dashes | black, 40% halftone | drips (fixed part) |

A hit's shape fills its cell (the cell is a square of `cellW x laneH`; a shape is 78% of the smaller side). A long note (`taa`, bass holds) is a stretched version of the shape across its cells. Pitch is shown by height: the shape sits higher in its slot for a higher note (6 levels, see 3.5) and carries the letter name (C D E G A C) in Righteous 18px in cream on the shape.

### 3.3 Move vocabulary (same for every puzzle type)

All three ways work in every puzzle and are exposed through one controller, `board.js`:

1. **Drag.** Pointer events. A piece lifts on `pointerdown` (it scales to 1.08, throws a larger off-register shadow 6 px down-right, and a soft wooden *tick* plays). The drop target under the finger's centre is the nearest valid slot within 56 px (generous snapping). Valid slots glow (a cream outline and a slow 1.2 s breathing). On drop the piece slides into place in 140 ms with a 4 px overshoot and the *thock* sound.
2. **Tap, tap.** Tap a piece (in the tray, or already on the board): it is lifted (same look as drag, held), and every valid slot glows. Tap a slot to put it there. Tap the same piece again, or an empty tray area, to put it down again. This is how a grown-up's finger and a switch user can play too.
3. **Tap to return.** Tapping a placed piece lifts it (and moves into mode 2). Tapping the tray with a lifted piece returns it. A piece is never lost; it always has a place in the tray.

Rules that make it forgiving: slots accept replacement (dropping a pitch tile on an occupied slot sends the old tile back to the tray); the piece that would not fit hops back to where it came from with a soft knock; nothing ever disappears; **Undo** (72 px, curved-arrow icon + the word "Undo") steps back one change, up to 50 steps; **Clear** is not offered (it is destructive and a mistake costs nothing because Undo exists). A long press on Undo (700 ms) is not used.

### 3.4 Each puzzle type: pieces, slots, control of error

**fill** (rhythm tiles into bars; puzzles 1 to 4)
- Pieces: tiles `ta` `titi` `rest` `taa`, in the tray with their counts shown as a small number on a tab. A tile is exactly as wide as its beats: one beat = 2 cells, `taa` = 4 cells. Each tile is a block of its friend's colour with its syllable printed on it ("ta", "ti-ti", "rest", "ta-a") and its shape(s) inside.
- Board: bars are rows (bar 1 above bar 2). Under each bar, the beat numbers 1 2 3 4 in Righteous 18px. A bar is a row of four beat slots; a `taa` spans two. Tiles snap to beat edges only.
- Control of error: a tile cannot overhang the end of the bar: it will not stay, and the empty gap glows once ("this is too small") with a soft knock. A bar meter under each row is four dots which fill as beats are covered; a full bar gives one low chime. Wish cards state the rule (section 4 gives each puzzle's cards). If the bar is full but a card is hollow, nothing else happens; she can still press Play to hear it.

**layer** (stamps on lanes; puzzles 5, 6, 7 and the finale's first stage)
- Pieces: each friend has a lane with their stamp already on it (the whole pattern is the draggable piece). Lanes marked *fixed* (Luke in 5, the Rain in 6) have a small pin icon and do not move; they will wiggle if touched ("I stay").
- Slide: dragging along a lane moves the stamp in whole steps (`step` 2 = whole beats, `step` 1 = half beats). The stamp wraps round the loop: the part that leaves the right edge appears at the left in the same ink (a visible ghost shows both while she drags). Tap-tap: tap the stamp (lifts), tap the cell where its **first** drawn hit should go; also two arrow buttons (64 px) appear beside a selected lane to nudge one step.
- The bar is a loop and plays twice when she presses Play, with a repeat sign. A **star** cell (tutti) is drawn as a large black star burst on the cell column.
- Control of error, the *knot*: where two lanes have a hit in the same cell (and the cell is not a tutti star), the two shapes are drawn on top of each other, off-register by 5 px, in overprint (CSS multiply): the colour where they meet turns near-black (teal x magenta #0A1040, mustard x magenta #D1150F, teal x mustard #0B5710). A scribble glyph (a small black tangle of three loops, 28 px) sits above the cell column. The two shapes wobble once for 400 ms, then are still. Aria-live says "Luke and Mia are on top of each other on beat 3." Playing a knot sounds like exactly what it is: the two parts hit together and drown each other (the one with the lower `gain` loses 40% of its level and gets a soft low-pass), so she can hear who has vanished. There is no red, no X, no buzzer. When every knot is gone the column glow of each lane lights in its own ink and one bright chord plays.
- `keepFree` cells (finale) are drawn as paper-white "breaths" with a dashed outline; a hit placed on one makes a knot-like crease.

**callresp, chain, contour, loop** (pitch tiles into slots; puzzles 8 to 13)
- Pieces: six pitch tiles, unlimited copies, in the tray: marimba-bar tiles of increasing height labelled C D E G A C, in the ink of the lane's instrument. Tapping a tray tile picks up a copy.
- Slots: tall columns (cell height 64 x 6 shelves, but the column is one drop target; the placed tile draws itself at the height of its pitch within the column, with a faint 6-line ladder so the height is readable). Empty slot = a rest, shown as a hollow ring.
- Skyline: all placed tiles in a phrase are joined by a thin black line, so the contour shows as a skyline she can read.
- callresp board: the call phrase on the left half, the answer on the right half, each 4 slots; a given phrase is printed (not draggable). chain: only the active bar is large; the other three are thumbnails (tap to open) with a ribbon from the end of each bar to the start of the next: taut and coloured when the two notes match, slack and dashed when not. contour: 8 slots, the fixed ostinato lane is a thin row under the melody; a melody tile on the same pitch as the lane beneath it gets a small knot (a "same note" clash). The shape card is drawn above the melody as a staircase of arrows (U up, D down, S flat).
- loop: carriages: 12 slots in rows of 6 (portrait) or one row (landscape). Carriage seams are drawn as thick black verticals, for puzzle 11. In puzzle 12 the seams are hidden under snow (cream scribble dots along the seams). Each slot after the first carriage shows a faint ghost of the first carriage's note, which reveals the repeat. When a carriage matches the first, its coupling (the hook between carriages) turns from open to closed.
- Control of error: wish cards plus the physical echo of the shape: gaps, knots, slack ribbons, open couplings. Pitches are never "wrong".

**dictate** (puzzle 14)
- Pieces: the four tiles, unlimited, with standard rhythm notation printed on each (a black note head with stem, a beamed pair, a rest sign, a note with an open head), next to the syllable.
- The pattern is heard, not shown: a big **Listen** button (84) plays Mrs. Wren's hum (flute) as often as she likes. Above each beat of her bar is a small round lamp. When she presses **Play**, the board plays her bar, and each lamp lights if that beat sounds the same as the hum; lamps for different beats stay dark (they are drawn as dashed rings, shape-coded). No loss, just information.

**form** (puzzles 15, 16 stage 2)
- Pieces: section cards (sleeves): verse `V` (teal), chorus `C` (magenta, loud), bridge `B` (mustard) in 15; Audrey's tune `A`, duet `B`, drum break `C`, bass walk `D`, everybody `E` in 16. Tapping a card plays four beats of its music; its picture shows who plays and a loudness mark (a small speaker with one or three bars; also a word, "quiet" or "loud").
- Slots: a row of 6 sleeves slots (landscape: in one row; portrait: two rows of 3). Counts are on the cards (a card runs out). Wish cards state each rule.
- Control of error: wish cards, plus the **seam** between two neighbouring sleeves lights teal when the pair obeys the neighbour rules and shows a small tangle glyph when it breaks one.

**concert** (puzzle 16): two stages in one screen with a tab strip (1 "Big finish" and 2 "Programme"). Stage 2 opens when stage 1 is met, and she can go back to stage 1. Solved when both are met.

### 3.5 Feedback

- **Placing a piece**: tick on lift, thock on land. A pitch tile also plays its own note on the instrument of that lane (marimba for Audrey) at 55% level, so she hears what she chose.
- **A wish card is met**: it fills with its ink in 240 ms with a soft marimba glissando of two notes; if it becomes unmet again it empties without a sound.
- **All cards met** = solved (the moment the board state satisfies the rules, not when playback ends): a three-note chord, the board's frame gets a cream outline, Audrey's bust goes *glad*, the friend of the puzzle says `react`, narrator says `done`, and **Press** (84 px, a record icon and the word "Press") appears in the rail. Solved is saved at once.
- **Play**: plays the board once (layer puzzles twice). The playhead is a black vertical bar travelling over the board, driven by the audio clock only. Each friend's bust bobs when their lane sounds. A wall-clock fallback finishes playback after (bars x 4 x 60/72 + 0.4) seconds in case audio is suspended.
- **Press** opens the pressing screen: the board slides away; a turntable fills the screen; she picks one of three colourways of the sleeve (big tiles, 140 px; the first is preselected); **Press it** (84) lowers the needle (cut) and the record appears on the shelf with the label (puzzle name). The solved state does not depend on Press; leaving the screen before pressing keeps the puzzle solved and the record is pressed automatically in the first colourway.
- **Reduced motion**: no wobble, no sliding; changes are cross-fades of 120 ms and the playhead steps per beat.

### 3.6 Hint ladder (no penalty, no count, no record of use)

The **Hint** button (84, a lamp icon and the word "Hint") cycles through levels each time it is pressed; the level resets when the board changes meaningfully (a piece placed). The solver in `rules.js` chooses the target by taking the stored solution with the fewest differences from the current board.

1. **Look here.** The puzzle's `clue` line is spoken and shown, then a template (`h1.clash`, `h1.gap`, `h1.rule`). A spotlight (a mustard halftone cone from above, 800 ms in, 3 s pulse) rests on the place that needs attention (the clashing column, the first empty slot, or the first hollow wish card).
2. **A partial step.** A ghost of the right piece (60% alpha, off-register) floats above the right slot and the helper friend of the puzzle points at it (arm pose). Spoken: `h2.*` template with the answer's name or direction.
3. **Show me.** The helper friend places one correct piece for real (a slow slide). Each press places one more piece, except that **the helper never places the last piece**: the final press says `h3.last` and only ghosts it. She always puts in the last piece.

**Quiet wiggle.** After 25 seconds without input (and not during playback) the helper friend of the puzzle does one soft shake of their instrument and the Hint button breathes once. After that nothing, and a second wiggle never happens before her next input. Never spoken.

### 3.7 Speaking

Every instruction is spoken and shown (section 2.4). The speaker button (64) is in the top bar; a voice switch lives in the same corner (long-press 600 ms on the speaker toggles voice off and shows a crossed-through speaker with the word "Voice off"; a visible toggle labelled "Voice" is also in the grown-ups corner). Silent play is complete: the line is text, tiles are labelled, wish cards are pictures with words.

---

## 4. The puzzles

### 4.1 Data

Sixteen designed puzzles in five chapters. The block below is the single source of truth; `src/games/band-room/puzzles.js` is this JSON turned into a module. Fields: `kind` picks the rule set (`rules.js`); `rules` are the wish cards; `solution` is the stored solution (the hint ladder and the test use it); `start` is the starting shift of each movable stamp; `ask`, `word`, `clue`, `done`, `react` are the lines of section 2.4's second table; `d` is difficulty 1 to 10; `idea` is the one new idea.

Data conventions: pitches are degrees 0..5 (C D E G A C); `null` is a rest. `fill` solutions list tiles from beat 0 in order across bars. `layer` shifts are in cells, applied to the stamp as drawn and wrapped mod 8. `loop.known` maps slot index (string) to a degree and `period` is the carriage length or `"hidden"`. `contour.under` is a fixed lane. `dictate.target` is the heard pattern. `form.cards.*.loud` or `.quiet` set loudness marks (A and V and B in puzzle 15 are medium).

```json puzzles
[
 {"id":"c1p1","ch":1,"name":"Walk with Luke","who":"luke","d":1,"idea":"the beat: one ta per step","kind":"fill","bars":1,"rack":{"ta":4},"rules":[],"solution":["ta","ta","ta","ta"],"ask":"Help Luke walk. Put a ta on every beat.","word":"Ta is one step. One ta fills one beat.","clue":"Look at the empty beats.","done":"Luke is walking. The beat is steady.","react":"Left, right, left, right!"},
 {"id":"c1p2","ch":1,"name":"Mia's Birdsong","who":"mia","d":2,"idea":"ti-ti: two quick sounds in one beat","kind":"fill","bars":1,"rack":{"ta":2,"titi":2},"rules":[{"r":"at","beat":3,"tile":"ta"}],"solution":["titi","titi","ta","ta"],"ask":"Mia chirps like a bird. End the bar on a ta.","word":"Ti-ti is two quick sounds in one beat.","clue":"The last beat wants a ta.","done":"Two quick sounds fit inside one beat.","react":"Tweet, tweet, tweet!"},
 {"id":"c1p3","ch":1,"name":"Daddy Takes a Breath","who":"daddy","d":2,"idea":"the rest: a silent beat that still counts","kind":"fill","bars":1,"rack":{"ta":2,"titi":1,"rest":1},"rules":[{"r":"at","beat":0,"tile":"hit"},{"r":"at","beat":3,"tile":"hit"}],"solution":["ta","rest","titi","ta"],"ask":"Daddy plays first and last. He breathes in the middle.","word":"A rest is a silent beat. It still counts.","clue":"The quiet tile goes in the middle.","done":"A rest is quiet, but it keeps time.","react":"Ahh. Good breath."},
 {"id":"c1p4","ch":1,"name":"Mommy's Long Note","who":"mommy","d":3,"idea":"ta-a: one sound lasting two beats","kind":"fill","bars":2,"rack":{"taa":2,"ta":2,"titi":2},"rules":[{"r":"perBar","tile":"taa","n":1},{"r":"last","tile":"taa"},{"r":"taaOnStrong"}],"solution":["titi","ta","taa","ta","titi","taa"],"ask":"One ta-a in each bar. Finish on a ta-a.","word":"Ta-a is one long sound. It lasts two beats.","clue":"A ta-a is as wide as two beats.","done":"Long and low, the cello sings.","react":"Mmm, lovely and slow."},
 {"id":"c2p5","ch":2,"name":"Room for Mia","who":"mia","d":3,"idea":"layers: two parts share one bar without tangling","kind":"layer","cells":8,"lanes":[{"who":"luke","stamp":[0,4],"fixed":true},{"who":"mia","stamp":[0,1],"step":2}],"rules":[],"start":{"mia":0},"solution":{"mia":2},"ask":"Luke's beat stays. Slide Mia's birdsong to where it fits.","word":"Layers are sounds stacked in time, each in its own place.","clue":"Look where the two shapes tangle.","done":"Everyone fits. Every shape stands clear.","react":"Now I can hear my drum!"},
 {"id":"c2p6","ch":2,"name":"Three in the Rain","who":"daddy","d":4,"idea":"a groove: layers that interlock like a jigsaw","kind":"layer","cells":8,"lanes":[{"who":"rain","stamp":[1,4,6],"fixed":true},{"who":"luke","stamp":[0,2],"step":1},{"who":"mia","stamp":[0,1],"step":1},{"who":"daddy","stamp":[0],"step":1}],"rules":[],"start":{"luke":0,"mia":0,"daddy":0},"solution":{"luke":3,"mia":7,"daddy":2},"ask":"The rain will not move. Fit the band around it.","word":"A groove is layers that fit so well you sway.","clue":"Eight holes, eight sounds. Every hole is used.","done":"Rain and band, a perfect jigsaw.","react":"Listen, we are all in there."},
 {"id":"c2p7","ch":2,"name":"Everybody on the Star","who":"luke","d":5,"idea":"tutti: everyone together, and only there","kind":"layer","cells":8,"lanes":[{"who":"luke","stamp":[2,6],"step":1},{"who":"daddy","stamp":[1,4],"step":1},{"who":"mia","stamp":[0,1,3],"step":1},{"who":"mommy","stamp":[0,5],"step":1}],"rules":[{"r":"tutti","cells":[0]}],"start":{"luke":0,"daddy":0,"mia":0,"mommy":0},"solution":{"luke":2,"daddy":4,"mia":7,"mommy":3},"ask":"Everybody lands on the star together. Nothing else tangles.","word":"Tutti is Italian for all. It means everyone together.","clue":"One sound from each part must reach the star.","done":"Tutti! All together, and every other shape clear.","react":"Boom! Right on the star!"},
 {"id":"c3p8","ch":3,"name":"Mia Asks","who":"mia","d":5,"idea":"call and response: one asks, one answers","kind":"callresp","call":[2,3,null,4],"rules":[{"r":"sameRhythm"},{"r":"endsOn","who":"answer","degrees":[0,5]},{"r":"differs","min":2}],"solution":{"call":[2,3,null,4],"answer":[0,1,null,0]},"ask":"Mia asks. Answer in her rhythm, ending on C.","word":"In call and response, one friend asks and another answers.","clue":"Match the shapes. Rests stay rests.","done":"Mia asked. Audrey answered. Music can talk.","react":"You heard me!"},
 {"id":"c3p9","ch":3,"name":"Question and Answer","who":"mommy","d":6,"idea":"home: a question leaves home, an answer returns","kind":"callresp","call":["free","free","free","free"],"rules":[{"r":"minNotes","who":"call","n":3},{"r":"minNotes","who":"answer","n":3},{"r":"rises"},{"r":"notHome"},{"r":"falls"},{"r":"endsOn","who":"answer","degrees":[0,5]},{"r":"sameRhythm"}],"solution":{"call":[0,2,3,4],"answer":[4,3,2,0]},"ask":"Build a question that climbs, and an answer that falls home.","word":"Home is the note a tune wants to end on. Here, it is C.","clue":"A question climbs and stops before home.","done":"A question leaves home. The answer comes back.","react":"That felt like a sentence."},
 {"id":"c3p10","ch":3,"name":"Pass It On","who":"daddy","d":7,"idea":"turns: each player starts where the last one stopped","kind":"chain","bars":[[2,null,3,4],null,null,null],"rules":[{"r":"link"},{"r":"minNotes","n":3},{"r":"noRepeatNote"},{"r":"allDifferent"},{"r":"barFalls","bar":2},{"r":"endsOn","degrees":[0,5]}],"solution":[[2,null,3,4],[4,null,3,1],[1,null,2,0],[0,1,3,5]],"ask":"Pass the tune round. Each friend starts where the last stopped.","word":"Taking turns can turn four voices into one tune.","clue":"A turn begins on the note the last turn ended on.","done":"Four turns. One tune. Nobody was left out.","react":"I caught it!"},
 {"id":"c4p11","ch":4,"name":"Clack-a-Clack","who":"luke","d":7,"idea":"ostinato: a short pattern that keeps repeating","kind":"loop","n":12,"period":3,"known":{"1":2,"4":2,"6":0,"10":2,"11":3},"solution":[0,2,3,0,2,3,0,2,3,0,2,3],"ask":"Every carriage holds the same three notes. Fill the gaps.","word":"Ostinato is Italian for stubborn. A pattern that will not stop.","clue":"Look across the carriages: every one holds the same three.","done":"The tram keeps its pattern. Clack-a-clack!","react":"Clack-a-clack, clack-a-clack!"},
 {"id":"c4p12","ch":4,"name":"Snow on the Carriages","who":"mommy","d":8,"idea":"finding the length of a pattern","kind":"loop","n":12,"period":"hidden","known":{"0":0,"2":3,"5":2,"7":2,"8":0,"11":2},"solution":[0,2,3,2,0,2,3,2,0,2,3,2],"ask":"Snow hides the carriage edges. Find how long the pattern is.","word":"Every pattern has a length. Find the length first.","clue":"Look for the same note coming round again.","done":"Four notes, over and over. Found it!","react":"Four! Four notes in a carriage."},
 {"id":"c4p13","ch":4,"name":"A Tune over the Tram","who":"audrey","d":8,"idea":"contour: the shape of a tune","kind":"contour","under":[0,2,3,2,0,2,3,2],"rules":[{"r":"shape","moves":"UUUDDUD"},{"r":"endsOn","degrees":[0,5]},{"r":"apart"},{"r":"peakAt","slot":3}],"solution":[1,3,4,5,1,0,1,0],"ask":"Play the tune's shape. Never land on the tram's note.","word":"Contour is a tune's shape. It rises, falls, or stays.","clue":"Climb for three steps. The top is the fourth note.","done":"A tune floats above the wheels.","react":"We are flying through the snow."},
 {"id":"c5p14","ch":5,"name":"Write It Down","who":"mia","d":8,"idea":"reading: written rhythm can be played by anyone","kind":"dictate","bars":2,"target":["ta","titi","taa","titi","ta","rest","ta"],"solution":["ta","titi","taa","titi","ta","rest","ta"],"ask":"Listen to Mrs. Wren's hum. Write it down with tiles.","word":"Written down, a rhythm can be played by anyone, any day.","clue":"Listen for the long note first.","done":"Written down. Now anyone can play it.","react":"Ta, ti-ti, ta-a. I can read it!"},
 {"id":"c5p15","ch":5,"name":"Song Shape","who":"audrey","d":9,"idea":"form: verse, chorus and bridge","kind":"form","slots":6,"cards":{"V":{"count":2},"C":{"count":3,"loud":true},"B":{"count":1}},"rules":[{"r":"first","cards":["V"]},{"r":"last","cards":["C"]},{"r":"noSameNeighbour"},{"r":"between","card":"B","sides":["C"]}],"solution":["V","C","V","C","B","C"],"ask":"Build the song. Follow the wish cards.","word":"A bridge is a new part that makes the chorus feel fresh.","clue":"The bridge sits between two choruses.","done":"Verse, chorus, bridge. A song with a shape.","react":"It has a beginning, middle and end."},
 {"id":"c5p16","ch":5,"name":"The Maple House Concert","who":"audrey","d":10,"idea":"cooperation: every friend heard, then in the right order","kind":"concert","layer":{"cells":8,"lanes":[{"who":"luke","stamp":[0,6],"step":1},{"who":"daddy","stamp":[0,4],"step":1},{"who":"mommy","stamp":[0,7],"step":1},{"who":"mia","stamp":[0,5],"step":1},{"who":"audrey","stamp":[0,1,3],"step":1}],"rules":[{"r":"tutti","cells":[0]},{"r":"keepFree","cells":[7]}],"start":{"luke":5,"daddy":3,"mommy":6,"mia":1,"audrey":2}},"form":{"slots":6,"cards":{"A":{"count":2},"B":{"count":1,"quiet":true},"C":{"count":1,"loud":true},"D":{"count":1,"quiet":true},"E":{"count":1,"loud":true}},"rules":[{"r":"first","cards":["B","D"]},{"r":"last","cards":["E"]},{"r":"noSameNeighbour"},{"r":"noTwoLoud"},{"r":"noTwoQuiet"},{"r":"before","a":"C","b":"D"}]},"solution":{"layer":{"luke":2,"daddy":0,"mommy":1,"mia":3,"audrey":5},"form":["B","A","C","D","A","E"]},"ask":"Two things first: a big finish, then the programme.","word":"Cooperation is making room, so every friend is heard.","clue":"Not every part lands on the star with its first sound.","done":"Every friend heard. The concert is ready.","react":"Maple House, here we come!"}
]
```

### 4.2 Verification (run `node docs/verify-puzzles.mjs docs/DESIGN.md`)

All 16 stored solutions pass their own rules; every puzzle has the exact solution count below; the lazy first guess ("everyone at once": every stamp at its start, or no tiles placed) fails for every layer puzzle and for the finale's stage 1; no puzzle starts solved.

| # | id | name | kind | d | solutions |
|---|---|---|---|---|---|
| 1 | c1p1 | Walk with Luke | fill | 1 | 1 |
| 2 | c1p2 | Mia's Birdsong | fill | 2 | 3 |
| 3 | c1p3 | Daddy Takes a Breath | fill | 2 | 6 |
| 4 | c1p4 | Mommy's Long Note | fill | 3 | 12 |
| 5 | c2p5 | Room for Mia | layer | 3 | 2 |
| 6 | c2p6 | Three in the Rain | layer | 4 | 2 |
| 7 | c2p7 | Everybody on the Star | layer | 5 | 4 |
| 8 | c3p8 | Mia Asks | callresp | 5 | 70 |
| 9 | c3p9 | Question and Answer | callresp | 6 | 72,000 |
| 10 | c3p10 | Pass It On | chain | 7 | more than 200,000 (count stopped at the cap) |
| 11 | c4p11 | Clack-a-Clack | loop | 7 | 1 |
| 12 | c4p12 | Snow on the Carriages | loop | 8 | 1 (only a 4-slot carriage fits the clues) |
| 13 | c4p13 | A Tune over the Tram | contour | 8 | 38 |
| 14 | c5p14 | Write It Down | dictate | 8 | 1 (by ear) |
| 15 | c5p15 | Song Shape | form | 9 | 2 |
| 16 | c5p16 | The Maple House Concert | concert | 10 | 2 x 3 (stage 1 has two, the bass stamp is symmetric) |

Unique-by-design puzzles (1, 11, 12, 14) are the ones where the idea is to *discover the one thing* (the beat, the repeat, the length, the heard rhythm). The others have several solutions so she can discover her own.

### 4.3 What each puzzle is and what is new

For every puzzle: wish cards in the exact words on the card (max 6 words each), what she sees at the start, and the one new idea. Tempo is 72 for every puzzle.

**Chapter 1, tiles.** Each puzzle is one friend's bar, and the instrument is theirs.

1. **Walk with Luke** (d1). Start: four empty beat slots; the tray has four `ta` blocks. Cards: "Fill four beats". New: the **beat**. A `ta` is one step; four make a walk. Playing it: drum, strong on 1 and 3, soft on 2 and 4. Also introduces the interaction (drag, tap-tap, Undo). Luke's bust taps his foot on the beat while playing.
2. **Mia's Birdsong** (d2). Tray: two `ta`, two `ti-ti`. Cards: "Fill four beats", "Last beat is ta". New: **ti-ti**, two quick sounds inside one beat. Three solutions (the last beat is ta; the other three beats hold a ta and two ti-ti in any order). Flute: a hit on both halves of a `ti-ti` beat, A4 then C5.
3. **Daddy Takes a Breath** (d2). Tray: two `ta`, one `ti-ti`, one `rest`. Cards: "Fill four beats", "Play on beat 1", "Play on beat 4". New: the **rest**, silence that still takes a beat. Six solutions (rest on 2 or 3, and the three orders of the others). Bass: C2-ish, long.
4. **Mommy's Long Note** (d3). Two bars (rows). Tray: two `ta-a`, two `ta`, two `ti-ti`. Cards: "Fill both bars", "One ta-a in each bar", "End on ta-a", "Ta-a starts on beat 1 or 3". New: **ta-a**, one sound for two beats. Twelve solutions. Cello swells through the two beats.

Chapter close: the four bars are pressed as four singles and played together as `c1.e1`/`c1.e2`: all four at once in **muddle** mode (see 7.4): each at a slightly different tempo (66, 70, 75, 81 bpm), with extra notes added by the engine, so it genuinely sounds like a muddle, with all shapes drawn piled in the middle of the screen. It lasts 7 seconds and she can stop it by tapping anywhere.

**Chapter 2, layers.** Lanes loop a single bar. Cards always include "No tangles".

5. **Room for Mia** (d3). Luke's heartbeat `{0,4}` is fixed. Mia's `{0,1}` (ti-ti) starts on top of him. Slide Mia in whole beats (step 2). Solutions: shifted by 2 or by 6. New: **layers**; two parts can share a bar if their shapes stand apart.
6. **Three in the Rain** (d4). The Rain `{1,4,6}` is fixed (it will not move). Luke `{0,2}`, Mia `{0,1}`, Daddy `{0}` all start at 0 (a pile at the beginning) and slide by half beats. Every one of the eight cells ends up used, so no hit is spare: a **groove** is a jigsaw. Two solutions: Luke 3/Mia 7/Daddy 2 and Luke 5/Mia 2/Daddy 0.
7. **Everybody on the Star** (d5). A star on cell 0 means all four hit together there and nowhere else. Luke `{2,6}`, Daddy `{1,4}`, Mia `{0,1,3}`, Mommy `{0,5}`; four solutions. New: **tutti**, the one place where overlap is wanted. Non-obvious step: Luke and Daddy have no hit on cell 0 as drawn, and Mia's and Mommy's hit there is in the way of others, so in every solution at least one stamp lands on the star with a hit that is not its first.

**Chapter 3, turns and pitch.** The marimba tiles appear. The lane instrument of the call is Mia's flute; answers are marimba unless said.

8. **Mia Asks** (d5). Call `E G (rest) A`, fixed. Answer slots empty. Cards: "Same rhythm as Mia", "End on C", "Change two notes". 70 solutions. New: **call and response**.
9. **Question and Answer** (d6). She builds both. Cards: "Question ends higher", "Question stops before home" (does not end on C), "Answer ends lower", "Answer ends on C", "Same rhythm both", "Three notes or more" (both). 72,000 solutions. New: **home**; a question leaves home, an answer returns.
10. **Pass It On** (d7). Four bars of four slots, one per friend (Daddy bass, Mia flute, Mommy cello, Audrey marimba). Daddy's bar is given: E (rest) G A. Cards: "Each turn starts where the last stopped", "Three notes or more in each turn", "No note twice running", "No two turns the same", "Turn three ends lower", "End on C". New: **turns**; the ribbons between bars show the hand-over. The spotlight moves from bar to bar on Play. Non-obvious: bar 3 must fall and its first note is already fixed by bar 2, so bar 2's last note limits what bar 3 can do.

**Chapter 4, patterns.**

11. **Clack-a-Clack** (d7). Twelve slots in four carriages of three. Seven slots are given (C E G in the first carriage, partially in the others). She fills five. Card: "Every carriage the same". One solution. New: **ostinato**. The tram-wheel sound plays under it at all times in this chapter.
12. **Snow on the Carriages** (d8). Twelve slots; six given: slots 0 C, 2 G, 5 E, 7 E, 8 C, 11 E. The seams are hidden. Card: "Every carriage the same". Only length 4 is consistent with the clues (length 2 fails at slots 0 and 2; length 3 fails at slots 5 and 8; length 6 fails at slots 2 and 8). New: **the length of a pattern**. Non-obvious step: she must find the repeat before she can fill.
13. **A Tune over the Tram** (d8). The tram ostinato C E G E C E G E is fixed under eight slots. Cards: "Shape: up, up, up, down, down, up, down", "Highest note is note four", "Never the tram's note", "End on C". 38 solutions. New: **contour**.

**Chapter 5.**

14. **Write It Down** (d8). Mrs. Wren hums a rhythm of two bars: `ta ti-ti ta-a | ti-ti ta rest ta`. It is not shown. She rebuilds it from the unlimited tiles (notation printed on each). Card: "Sounds like Mrs. Wren's hum". One solution, found by ear. New: **reading**, written rhythm is what others can play. After solving, the card for the bar is printed on a score card kept on the shelf.
15. **Song Shape** (d9). Six sleeve slots. Cards on the table: two verse `V`, three chorus `C` (loud), one bridge `B`. Wish cards: "Start with a verse", "End on a chorus", "No part twice in a row", "The bridge sits between choruses". Two solutions: V C V C B C and V C B C V C. New: **form**. Non-obvious: counts force verse-chorus alternation, then the bridge can only go where a chorus is on both sides, which excludes the first and last slot and leaves exactly two places.
16. **The Maple House Concert** (d10). Stage 1, "Big finish": five lanes (Luke `{0,6}`, Daddy `{0,4}`, Mommy `{0,7}`, Mia `{0,5}`, Audrey `{0,1,3}`), star on cell 0 for all, cell 7 kept free, no other tangles. Stage 2, "Programme": six slots, cards A (Audrey's tune) twice, B duet (quiet), C Luke's drum break (loud), D Daddy's walk (quiet), E Everybody (loud). Wish cards: "Start quietly", "End with Everybody", "Never loud then loud", "Never quiet then quiet", "Luke's break before Daddy's walk", "Never the same twice running". Three solutions. New: the whole idea, **everyone heard, in the right order**.
   - Non-obvious step, stage 1: every stamp is drawn with a hit on cell 0, so at the start all five already land on the star, but the other hits pile up (and Mommy's last hit sits on the kept-free cell 7). Moving any stamp to clear its tangle takes its star hit away, so the only way is to slide a stamp until a *later* hit of the stamp takes over the star: Luke by 2 (his second hit), Mommy by 1 (second), Mia by 3 (second), Audrey by 5 (her third); Daddy stays. She has to understand that the star is a place, not a stamp's first sound.
   - Non-obvious step, stage 2: Daddy's walk D must come after Luke's break C, so D cannot open the programme; "start quietly" then forces B first. E is last, so C cannot sit next to it (slot 5 is E, slot 4 is not C). B is first, so D cannot sit next to it (slot 1 is not D). The two A cards cannot touch. Those four deductions leave exactly three orders. Both stages are hard to see at once; the stage tabs let her work on one at a time.

Hint ladder ends at "the last piece is yours" for these too.

### 4.4 Default pitches and sounds for lane hits (layer and finale)

A layer lane plays its hits with this pitch pattern (cycling by the hit index within the loop): Daddy bass `[0, 3]`; Mommy cello `[2, 0, 3]`; Mia flute `[4, 5]`; Audrey marimba `[3, 2, 4]`; Luke drum strong when the cell is a multiple of 4 else soft; Rain: a noise drip. Fill puzzles play their friend's instrument with the pitch `[0,2,3,2]` (bass, cello) or `[4,5,4,3]` (flute) cycling per hit, drum as above.

---

## 5. What she builds: records, the shelf, and free play

### 5.1 The shelf (the hub screen, "The Band Room")

She builds a **shelf of records with sleeves she designs**. Every solved puzzle presses a 7-inch single; every finished chapter presses an LP; free play presses her own records. All of them live on one wall in the Band Room and can be visited at any time from the title (picture button **Shelf**) and from the top bar of every resting scene (a record icon, 72 px).

Three kinds of record:

| Kind | Made by | Sleeve | Cap |
|---|---|---|---|
| single | solving a puzzle (pressed with a colourway choice, section 3.5) | auto-composed from her solution, colourway of her choice | 16 (one per puzzle; solving again replaces) |
| LP | finishing a chapter: the LP designer at the resting scene | **designed by her**: four choices | 5 (one per chapter) |
| free | free play "Press it" | designed by her, the same four choices | 24; when full, she taps one to replace it |

**The sleeve designer** (LP and free records): one screen, a big live preview of the sleeve (landscape: left 46%; portrait: top 46%), and four rows of big picture tiles (84 px minimum, two to six tiles each):
1. **Colours**: four colourways. *Blue Note* (teal ground, mustard and magenta shapes, black). *Sunset* (magenta ground, mustard and teal). *Mustard Street* (mustard ground, teal and magenta). *Midnight* (black ground, teal, magenta and mustard; cream lettering).
2. **Layout** (six): *Staircase* (the shapes of her song as a diagonal staircase), *Columns* (each friend a vertical strip), *Sunburst* (hits as rays from a disc), *Bands* (horizontal stripes), *Rings* (concentric record rings), *Skyline* (the pitch skyline of her melody as city blocks).
3. **Cover friend** (five portraits): that friend's face is cropped on the cover (nose to hairline visible, half the head cut by the sleeve edge).
4. **Title word**: three words with pictures. LP words by chapter: 1 *Morning / Muddle / Beat*; 2 *Rain / Room / Groove*; 3 *Answer / Steps / Gold*; 4 *Tram / Snow / Clack*; 5 *Maple / Concert / Together*. Free records: *Sun, Moon, Bird, Leaf, House, Boat, Star, Flower* (the old eight pictures; they carry over).

Every choice changes the preview at once with a 200 ms slide. **Press** (84) ends it. All four choices have a default, so she can press at once.

**How the sleeve is drawn from her music** (`sleeve.js`, deterministic from the record so the same record always looks the same):
- Input: the record's `tracks` (section 8), the four choices, a serial number `BR-0nn` in Righteous at the sleeve corner.
- Each hit is a shape (section 3.2) placed by the layout (for *Staircase*: x = time, y = lane index, then sheared 14 degrees), size = 0.8 of the layout cell, ink by the colourway's rotation of (teal, mustard, magenta), overprinted. A tangle in her arrangement is visible on her sleeve as a dark knot, which is honest and rather beautiful. A solved puzzle has none.
- A 55% black vinyl disc peeks out of the sleeve at the right (the label is a circle in the colourway's accent, with a dot hole).
- The cover friend is drawn with the character recipe (section 6.5), cropped at one corner.
- Title word in Righteous, 14% of the sleeve height, cream or ink, with a magenta off-register copy 3 px down-right. Never overlapping the cover friend's face (the layout reserves the corner).
- Back of the sleeve (shown when she turns the record over): the track list (puzzle name and friends' names), "Counted in by ..." from her choice (section 2.1), and for puzzle 14 the notated rhythm on a score line.

**Visiting.** The shelf wall (section 6.4) shows three crates (Singles, Albums, My own) with the nearest records in view. Tapping a crate opens a grid of sleeves (84 px faces, 8 per page landscape, 6 portrait, with paging arrows). Tapping a sleeve lifts the record onto the turntable: the disc spins at its true 33 rpm (one turn per 1.8 s), the tonearm swings on, and the arrangement plays once (tempo 72). A first visit speaks `sh.open`; later opening says `sh.lp` and `sh.groove` alternately (the facts rotate, never repeat in one sitting). From here she can: turn over (back of sleeve), **Play again**, **Make it again** (opens the puzzle with her stored solution on the board, so she can change it; the record is updated only if she presses again), and **Close**. Nothing is deleted from the shelf except by replacing in free play.

**The wall grows.** The wall starts with an empty shelf (three boards, a bare crate, a turntable). Each chapter's poster appears on the poster board when that chapter is first opened (the board shows only reached chapters). Each pressed record stands in its crate with the sleeve facing out. After chapter 5 the room has a lamp lit (a mustard halftone glow) as the only "completion" cue.

### 5.2 Free play: the Studio

Open from the start (title button **Studio**, and the resting scenes). All five friends are available from the first minute. The Studio is the same sleeve board, but open:

- **Lanes**: five, one per friend, 16 beats long, shown as two bars at a time (page with the arrows 72 px). Rest of the beats are empty (rests).
- **Tray**: row one, four rhythm tiles (`ta`, `ti-ti`, `rest`, `ta-a`); row two, six pitch tiles (the *current pitch* chip shows the chosen one; drum lane shows two tiles, *strong* and *soft*). Dropping a rhythm tile on a lane puts a beat there with the current pitch. Dropping a pitch tile on a placed beat changes its pitch. `ti-ti` plays the current pitch twice. Same drag and tap-tap as the story.
- **Ask a friend**: a small portrait button on each lane (64): the friend suggests a fitting part and puts it in the lane (bass: the root of each bar, from `barRoot`; drum: the pattern from `patternFor` of the melody; cello: the melody a third lower; flute: the melody a third above, same logic as the old `bandParts`). Tapping it again removes it. All undoable. This is the old auto-band, now an act of asking.
- **Ready tunes**: four public-domain tunes as stamps for Audrey's lane: Twinkle, Twinkle (0 0 3 3 4 4 3 3); Mary Had a Little Lamb (2 1 0 1 2 2 2 2); Hot Cross Buns (2 1 0 0 2 1 0 0); Are You Sleeping (0 1 2 0 0 1 2 0). Each is eight `ta`s on the pitch degrees shown (the tiny pictures from the old game: star, lamb, bun, bell, redrawn in the jazz style).
- **Tangles**: shown as in the story (knots), never counted, never a rule.
- **Pace**: three picture buttons (turtle 66, walk 72, rabbit 84).
- **Keep**: **Press it as a record** (84) opens the sleeve designer, and the record goes into the *My own* crate. The Studio always keeps today's draft automatically (one draft; **New song** (72) clears it after the one-line check *Start a new song? Your old one stays if you pressed it.*). A new line, `fp.open`, speaks on entry.

---

## 6. Art specification

### 6.1 Palette (print inks, overprint, tints)

Everything on screen is built from these. No other colours exist except `SKIN` and hair colours from `src/cast.js`.

| Name | Hex | Use |
|---|---|---|
| paper | `#F3E8CE` | page, cream, "knocked-out" light. Never beige-brown: it is a warm printed cream with a faint green-yellow cast |
| paper-deep | `#E4D3AA` | paper in shade, sleeve edges, shelf inner |
| ink (black key) | `#17120F` | keylines, type, shadows, floors |
| teal | `#0C8087` | ground, shirts, drum rings |
| mustard | `#EFAE1F` | light, lamps, windows, cello |
| magenta | `#DF1F78` | accents, buttons, drum, cheeks |
| overprint teal x mustard (bottle green) | `#0B5710` | plant, deep leaves, clash of bass and cello |
| overprint magenta x mustard (vermilion) | `#D1150F` | warm clash, sunsets |
| overprint teal x magenta (midnight) | `#0A1040` | night sky, Mrs. Wren's cardigan, the knot colour of bass and drum |
| all three | `#090B08` | knot centre |
| teal 50% tint | `#7FB4AA` | halftone result at distance, UI wash |
| mustard 50% tint | `#F1CB76` | |
| magenta 50% tint | `#E983A3` | |
| highlight cream | `#FFF6DC` | gleams, snow, stars (only used over dark plates at normal blend) |

Contrast rules (measured): ink on paper 15.3:1, paper on midnight 14.9:1, ink on mustard 9.5:1, so small text uses only those pairs. Paper on teal is 3.9:1 and ink on magenta 4.1:1, so teal and magenta are **never** the ground of text under 24 px: button labels sit on a cream label sticker (see 6.6). Large lettering (24 px and above, bold) may be paper on teal or magenta (3:1 needed).

### 6.2 Fonts

- Display and labels: **Righteous** 400, `@fontsource/righteous@5.3.1`, file `files/righteous-latin-400-normal.woff2` -> `public/fonts/righteous-latin-400-normal.woff2`.
- Reading text: **Andika** 400 and 700, `@fontsource/andika@5.3.1`, files `andika-latin-400-normal.woff2` and `andika-latin-700-normal.woff2` -> `public/fonts/`. (Andika is made for early readers: single-storey a and g, distinct I, l, 1.)
- Obtain with `npm pack @fontsource/righteous @fontsource/andika` in a temp folder, take the `package/files/*.woff2` above and the `package/LICENSE` of each as `public/fonts/OFL-righteous.txt` and `public/fonts/OFL-andika.txt`. Latin subset only (these files are).
- `public/sw.js` REQUIRED: remove `/fonts/fredoka-700.woff2` and add the three font paths above. Delete `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt`; remove the `@font-face` for Fredoka in `src/style.css` and every `Fredoka` reference; add three `@font-face` rules (`font-display: swap`).
- Sizes: story and instruction text Andika 700 26 px (24 px minimum); wish cards Andika 700 18 px; tile syllables Righteous 22 px; button labels Righteous 18 px, uppercase, letter-spacing 0.06em; titles Righteous 48 to 190 px; letter names on shapes Righteous 18 px. Nothing is under 15 px.
- Lettering effect (for titles and large words): draw the word three times: ink offset (+4, +4) px; magenta offset (+2, -2) px at `mix-blend-mode: multiply`; cream or mustard face on top. This is the print misregistration.

### 6.3 Rendering technique (concrete recipes)

The world is printed in four plates. A scene is four stacked canvases on a paper div:

```
<div class="scene paper">          background #F3E8CE
  <canvas class="plate teal">      mix-blend-mode: multiply; transform: translate(0,0)
  <canvas class="plate mustard">   mix-blend-mode: multiply; transform: translate(-3px, 2px)
  <canvas class="plate magenta">   mix-blend-mode: multiply; transform: translate(3px, -2px)
  <canvas class="plate ink">       mix-blend-mode: multiply; transform: translate(0, 0)
  <div class="grain">              multiply, opacity .5 (paper grain tile)
  <canvas class="fx">              normal blend: snow, dust, rain, leaves (animated)
  ...characters (inline SVG), board, UI
```

Crossing inks overprint exactly to the colours in 6.1 because of `multiply`. Every plate is drawn once by `plates.js` when the scene mounts or the viewport changes (debounced 200 ms) and then left alone; only the small `fx` canvas and the characters animate, which keeps 60 fps on an iPad. Canvas size: `dpr = min(devicePixelRatio, 2)`, then reduced so that `w*h*dpr*dpr <= 2.2e6` per plate (1024x768 gives dpr about 1.67). Draw in a design space of 1000x750 (landscape) or 750x1000 (portrait), scaled to *cover* the screen; the unsafe margins (6% each side) hold nothing important.

Recipes (all in `plates.js`, seeded by a string id so a scene is the same every time):

1. **Rough edge (`rough(path, amp)`)**: take a polygon or flattened path, subdivide every 5 design px, offset each point along its normal by 1D value noise (period 24 px, amplitude `amp`: 0.9 px for colour plates, 0.6 px for ink), then fill. Add a 0.4 px "ink gain" stroke in the same colour. This is the cut-paper-and-print edge.
2. **Registration**: the offsets in the table above are the misregistration. The ink plate is never moved, so keylines look clean and colour slips under them. In a scene, add a second misregistration on *large* flat shapes: draw the mustard shape 4 px lower right than its keyline.
3. **Halftone (`halftone(ctx, clipPath, {angle, pitch, coverage(x,y)})`)**: grid rotated by `angle` (teal 15, mustard 75, magenta 45, ink 45 degrees), `pitch` 7 design px, a filled circle of radius `pitch*0.5*sqrt(coverage)` at each node whose coverage is above 0.04, clipped to the shape. Used for: light shafts (mustard, coverage falls linearly along the beam), floors (ink 30%), vignettes (ink 25% to 0 over the outer 15%), skin shading (ink 20%, on the lower-right of a face), glows round lamps (mustard coverage `(1-r/R)^1.5`), fog (ink 14% bands, 3 per scene).
4. **Paper grain (`grain()`)**: once per page, make a 256x256 canvas tile: base `#F3E8CE`, per-pixel noise +-8 on every channel (seeded), then 220 short fibres (length 6 to 20 px, alpha 0.06, random angle, colour `#D8C79C`). Use it as a repeating background of `.grain` with `mix-blend-mode: multiply; opacity: .5`. It darkens everything a little, which is what real ink on paper does.
5. **Ink dropouts**: after filling a large flat area on any plate, cut about 1 speck per 4000 design px squared with `destination-out`, radius 0.5 to 1.6 px, so cream flecks show through. Also cut a 2-px "scratch" line now and then.
6. **Overprint knots** (clashes) are real overprint: the two shapes are drawn into their own plates; no special rendering.
7. **Light**: one source per scene, always a *shape*: a disc (sun, lamp, moon) plus a halftone cone or fan of rays in mustard, and the ink plate shadows cast away from it as flat parallelograms with 30% ink halftone. No gradients except halftone. Light shafts and lamps may be knocked out of the dark plates so the paper shows through as the brightest value.
8. **Atmosphere** (the `fx` canvas, normal blend): dust motes in the morning (cream dots, 60, drift 6 px/s), rain (900 ms loop tile of 2-px cream streaks at 12 degrees, alpha .35, translate 520 px/s), leaves (12 leaves in mustard, magenta and teal, sine drift), snow (80 cream discs radius 1.5 to 3.5, fall 28 px/s with sway), tram lamps (mustard discs streaking by with 3x parallax). Every loop pauses when `document.hidden` and when `prefers-reduced-motion` (then a single static frame).
9. **Foreground / middle / background**: each scene lists its layers back to front; the back is the lightest halftone, the foreground the darkest ink, and at least one large cropped foreground shape frames the edge (a chair back, a music stand, a stair rail, a window frame).
10. **Characters** are inline SVG (6.5), normal blend, so they stay crisp; each has the offset keyline and a 20% ink halftone shadow so they sit in the print world.

Look-and-improve schedule for the build (the bible asks for four rounds): (1) plates and one scene working with misregistration; (2) characters in all states in the title scene; (3) all five backdrops with their atmosphere and the board skin; (4) the sleeve generator and designer; then a fifth for every viewport and a sixth for the text/button fit check. Screenshot and look each time; commit each round's set separately.

### 6.4 Scenes: composition, landscape and portrait

Design space and cropping as in 6.3. Boxes are in design units (landscape 1000x750, portrait 750x1000), `x,y,w,h`. UI that always sits on top: Home 72 px at (16+inset, 14+inset); sound toggle 64 px top-right; instruction bar y 92 high. Characters are described by the box of their bust-and-instrument art.

**S1 Title: the cover.** *Landscape*: back: teal block `0,0,330,750` full height; mustard vinyl disc centre `(640,350)`, r 300, with black grooves (concentric ink rings every 9 px at 30% halftone) and a magenta label `r 90` ; behind disc: magenta block `560,420,440,330`. Lettering built into the teal block: "BAND" Righteous 190 px at `(112,40)` and "ROOM" at `(112,215)`, cream face, ink and magenta offsets; the A in BAND and the O in ROOM are replaced by little records (the O is a disc with a dot, the A has a drumstick as crossbar). Middle: friends cropped at the waist along the bottom, overlapping like a group photo: Daddy `20,360,250,390` (bass neck across), Mommy `230,330,260,420` (cello), **Audrey front and centre** `380,250,300,500` (marimba across the bottom, head top at y 250: she is 67% of the height with instrument), Mia `640,330,250,420`, Luke `790,380,210,370`. Foreground: black wedge floor `0,640,1000,110` and the button strip. Light: spot cone from top-right `(980,0)` falling to `(620,500)` in mustard halftone, shadows to the left. Faces never touched by letters or buttons. Buttons on the black strip (84 high, 16 gap): **Continue** (or **Begin**) 300 wide in magenta, **New game** 200 (shown only with a save), **Shelf** 150, **Studio** 150, all with icons; **Grown-ups** 64 px circle button top-right beside sound. With a save the first line under the title is "Chapter 2: Room for Mia" in Andika 700 24 px on a cream tab. *Portrait*: teal block `0,0,750,500`; "BAND" at `(60,40)` size 200 and "ROOM" at `(60,230)`; disc `(420,560)` r 330 partially behind friends; friends staggered: Audrey `220,420,330,470` big front; Mommy `20,500,260,300`; Daddy `0,360,230,300` behind; Mia `500,480,250,330`; Luke `560,380,190,260`; black strip `0,780,750,220` with two rows: Continue/Begin 500 x 84, then New game, Shelf, Studio in a row (3 x 220).

**S2 to S6 chapter backdrops** (used for the opening panels, behind the puzzle board in the top 140 design units and as the rest scene; during puzzles the lane area is painted over by the board skin 6.6 so the backdrop reads at the edges).

*Chapter 1, Morning Hall (clear, morning).* Landscape: teal wall `0,0,1000,520`; three tall arched windows (paper white, mustard sun halftone, ink cross frames) at `80,60,180,320`, `410,60,180,320`, `740,60,180,320`; sun beams: mustard halftone parallelograms from each window falling diagonally to the floor; floor ink halftone 30% boards `0,520,1000,230` with lines converging; magenta rug `180,580,640,150` (rough-edged rectangle with a black border and cream tassel ticks); mid: music stands (black lines) at `120,430` and `860,440`; fore: a bass-case end and chair back cropped at the bottom-left `0,600,180,150` in ink. Light: sun upper left. Atmosphere: dust. Portrait: one large arched window on the teal wall `150,60,450,420` with the same sun and beams; floor from y 640; rug `100,720,550,180`.

*Chapter 2, Rain Hall (steady rain, afternoon).* Ink and teal heavy. Landscape: back wall midnight (`#0A1040`) `0,0,1000,500`, tall windows with teal rain-streak plates and cream streak fx; two hanging lamps (mustard discs r 40 at `250,110` and `750,110`, with halftone glow R 160 and cords) are the only warm light; magenta stage curtain on the left `0,0,150,520` (fold stripes in ink 25%); floor ink 45% with a teal puddle reflection `380,610,300,60` (mirrored lamp glow); a bucket (mustard) under a drip at `860,560,70,80` and drip fx; fore: stage-edge black. Light from the lamps. Portrait: one window top, curtain left, lamps at `200,120` and `560,120`, puddle bottom.

*Chapter 3, Back Steps (golden hour, warm wind).* Landscape: sky mustard `0,0,1000,360` with a magenta halftone gradient at the horizon and a huge magenta sun disc r 190 at `(760,300)` half hidden by roofs; roof silhouettes in ink `0,300,1000,90`; brick wall (teal, with brick lines in ink 25%) `0,380,1000,200` with two cream posters; steps: four ink-halftone steps `100,540,800,210` rising to the left, each with a mustard top edge; clothesline with pennants in the three inks across `0,120,1000,60`; fx: leaves. Light low from the right: long shadows to the left as ink 30% parallelograms. Portrait: sun `(540,300)`, roofs at y 380, wall `0,470,750,230`, steps `0,700,750,300`.

*Chapter 4, Night Tram (blue night, snow).* Landscape: tram interior; ceiling strip ink `0,0,1000,70` with five mustard lamp discs; three windows `60,100,280,330`, `360,100,280,330`, `660,100,280,330`, ink frames, each showing night: midnight with teal halftone and **knocked-out cream** snow dots and passing street lamps (mustard disc, fx); magenta bench `0,430,1000,140` with a rough buttoned back; floor black with mustard hand-rail pole `110,70,18,680`; tick marks at the bottom edge that jump left each beat (clack). Portrait: two windows `70,100,290,420`, `390,100,290,420`; bench `0,570,750,170`. Light from the lamps above: halftone cones.

*Chapter 5, Sunroom (lamplight, snow outside).* Landscape: mustard wall `0,0,1000,540`; three arched windows (teal curtains each side, deep night midnight with cream snow knockouts); two floor lamps with mustard halftone glow; upright piano (black key plate with cream keys) at left `20,330,230,260`; three armchairs in magenta with listeners seen from behind or the side, ink silhouettes with cream hair `450,430,160,180`, `640,440,160,170`, and Mrs. Wren in front `800,400,190,250` with a cane; floor teal halftone with a mustard rug. Light: lamp warm glow. Portrait: windows stacked two `120,60,220,300`, `410,60,220,300`; piano bottom-left; chairs row at `y 640`.

**S7 Hub: the shelf wall.** Landscape: teal slatted wall; three shelf boards (ink with mustard front edge) at `y 200, 360, 520`, each `40,..,640` wide; the first holds the five LPs (standing at an angle, 120 px faces), the second the singles (84 px faces), the third the free records; crates in front: *Singles*, *Albums*, *My own* at `60,600,200,120`, `290,600,200,120`, `520,600,200,120`; turntable on a table at right `740,440,240,220` (disc spinning slowly when idle, 33 rpm); poster board `740,60,230,320` showing reached chapters as mini sleeves (84 px tiles); Audrey at the right-bottom corner `700,420,300,330`, cropped at the waist, looking at the shelf; three big picture buttons along the bottom right: **Story** (Continue next chapter), **Studio**, **Grown-ups**. Portrait: shelves stacked `y 160, 300, 440` width 700; turntable `430,520,300,220`; Audrey `0,560,300,440`; buttons at `y 900`.

**S8 Puzzle board skin.** The backdrop of the current chapter fills the screen with a 55% paper wash on the lane area, so the board reads as a printed insert: a cream panel with 5 px ink border, one corner clipped, off-register shadow `+6,+6` in ink 90%. Lane stripes alternate paper and paper-deep with a thin ink rule; beat numbers in Righteous 18 px on a ruler line; the star (tutti) cell column is mustard with a black star burst. The right rail and tray sit on ink/teal blocks.

**S9 Pressing.** A turntable fills the screen centre: platter r 270 (ink), disc black with magenta or colourway label, tonearm in mustard from top-right; the three colourway sleeves lie in a fan beneath (140 px tiles). Behind: the chapter backdrop at 40% wash.

**S10 Resting scene.** The chapter's backdrop in its quietest form (no atmosphere motion except slow), the friends of the chapter standing and glad across the bottom (cropped), the new records resting on the bench or table in front as flat sleeves (the chapter's singles fanned left to right), the LP designer button as a big record on the table (`LP`), and three or four 84-px picture buttons in a row: **Stay and look**, **Next chapter**, **Free play** (and **Hand over the baton** when it applies).

**S11 Studio.** Teal wall with a mustard sunburst behind a long magenta cloth table; lanes board as in 5.2 laid onto the table; friends' portrait heads at the lane labels; hung record sleeves as wall decoration (her five most recent *My own* records).

**S12 Grown-ups note.** Plain cream panel `100,80,800,600` with an ink border, headings in Righteous, text Andika 24 px; no art except a cropped Audrey in one corner; Close button 84 px at its bottom.

**S13 Confirm New game.** A black overlay at 70%; a sleeve-shaped card centred (560 x 360): picture of the shelf with a small arrow, the line `t.new` in text, two 84-px buttons: **Keep playing** (teal) and **Start again** (magenta). Escape is the Keep button. It asks once.

**S14 Pause card.** The rest scene with the same card style: a small lamp and `pause.1`; two buttons **Rest now** and **Keep going**.

### 6.5 Characters

Style: geometric musicians. Shapes are flat, bold and slightly sheared. Heads are large (about one third of the figure) so a five-year-old can read them. Each figure is an SVG in a 240x320 box (head and shoulders, with the instrument, arms, hands), scaled to fit; at the title they are drawn waist-up at the sizes in 6.4. Audrey is at least a quarter of the screen height wherever the layout allows (title: 67% with her instrument; puzzles: the tray-corner bust at 180 px of 768 = 23%, at 190 of 1024 in portrait; I round up by letting her hair and the marimba mallets rise above the tray line); she is always the same girl: golden blonde ponytail with a magenta bow, teal dress with a mustard collar, about five or six years old (round cheeks, large eyes, small nose).

Common construction (coordinates in the 240x320 box):
- Skin `#F2D0B1` (`SKIN` in cast.js) head ellipse `cx 120 cy 100 rx 46 ry 50`; ears circles r 8 at `(75,106)` and `(165,106)`; neck rect `106,142,28,28`.
- Torso: a trapezoid `(40,320) (200,320) (178,176) (62,176)` with rounded 20-px shoulders, flat colour; a collar shape (triangle or rectangle) in a second ink.
- Eyes: ink ellipses `rx 6 ry 9` at `(101,100)` and `(139,100)` with a cream gleam dot r 2.2 at `(+2,-3)`; brows 3-px ink strokes; cheeks: magenta 50% halftone discs r 10 at `(86,120)` and `(154,120)`; nose a small ink hook; mouth a path.
- Keyline: all shapes also stroked in ink 3 px in a second group translated `(+2.5,-2)` (off-register); a halftone shadow (ink 20%, 45 degrees, pitch 6) clipped to the right-lower third of head and torso.
- Hands are mitten circles r 15 in skin with a thumb notch.
- Hair (flat shapes over the head): Audrey `#E2BD5F` cap with a side parting and a ponytail swoosh from `(162,70)` curving down to `(212,170)` ending in a point, magenta bow at `(160,72)`; Mommy `#A57C55` long hair, two panels from the cap to the shoulders; Daddy `#D2AE58` short flat top; Mia `#211B19` long straight with a blunt fringe; Luke `#4A3224` swept quiff; Mrs. Wren white (paper) short curls (cream cloud of five circles) and round glasses (two ink circles r 12), cardigan in midnight with a mustard button row.
- Clothes: Audrey teal dress, mustard collar. Daddy ink polo with a mustard collar. Mommy magenta cardigan over a cream top. Mia mustard top. Luke a teal and cream striped shirt. Each carries their instrument in a second ink (bass teal, cello mustard, flute cream with ink keys, drum magenta, marimba mustard bars on an ink frame with teal resonator tubes).
- Instruments: bass body is a figure-eight of two circles (r 62 and r 74), neck a tall rectangle, f-holes as two ink slits; cello the same smaller with a bow (an ink line with a mustard tip) across; flute a thin cream rectangle with five ink dots, held sideways; drum a barrel (magenta, two ink hoops and a cream head, stretched ellipse on top); marimba 7 bars of decreasing length with tubes below.

States (each state changes only these parts, in 220 to 400 ms eased):

| State | Eyes | Brows | Mouth | Body | Used when |
|---|---|---|---|---|---|
| idle | open, gleam | flat | small smile arc | sway 2 degrees on a 3.2 s sine, blink every 5 s (80 ms) | resting, waiting |
| glad | arcs (smiling eyes, upside-down U) | raised | open smile with teeth line | bounce 6 px, arms and instrument lifted 12 px | rules met, a record pressed |
| thinking | looking up-left, pupils shifted `(-4,-4)` | one raised | small round o | head tilt -6 degrees, a hand at the chin | puzzle idle more than 10 s |
| playing | half-lidded (a skin-colour lid covering the upper half, jazz cool) | flat | calm slight smile | rocks 3 px on each hit of their lane, mallets or bow move | during playback of their lane |
| muddled | squeezed `> <` | slanted | wavy line | hands at the ears, shoulders up | during the muddle and while a clash plays |
| shy | looking down `(0,+5)` | tilted | flat short | head lowered 8 px, instrument pointed down | the friend who was not picked to count in |

Every friend has all six. The helper of a puzzle (hint ladder) points with the arm that is free. The listeners at Maple House have a silhouette recipe (ink figure with a cream hair shape, no face), except Mrs. Wren, who has all six states.

### 6.6 Buttons, frames, type, UI

- **Button** (the "tab"): a flat rectangle with its top-left corner cut at 45 degrees (cut 14 px), fill in one ink (magenta for primary action, teal for navigation, mustard for tools, black for close). Behind it a hard ink copy offset `(+5,+5)` (no blur) acts as the shadow; the label and icon are on the face. The border is 3 px ink. The label is Righteous 18 px uppercase in ink on a cream **label sticker** (a paper-coloured rectangle with a 2-px ink border, 12 px padding each side, slightly rotated 1 degree) stuck on the lower part of the face; the coloured face carries a 36 px pictogram in the same ink-and-cream flat style. So label contrast is always 15:1. Press: the face moves to `(+5,+5)`, the shadow disappears (120 ms), and a *tock*.
- **Round buttons** (Home, sound, speaker, page arrows): a record: black disc, 4 px grooves ring, centre label in teal with the icon in cream. Home 72 px with a house; sound 64; speaker 64.
- **Panels and frames**: cream panels with a 5-px ink border and one clipped corner; a hard ink shadow `(+6,+6)`. Wish cards are small tabs 64 px high with a picture and a few words; unmet: cream face with a dashed ink border; met: filled with the ink of the puzzle's friend and a solid border. Met is also shown by a small filled circle at its left (colour never the only cue).
- **Instruction bar**: cream panel with the line in Andika 700 26 px, with a record-label speaker button at the left; 2 lines max; text never clipped (measure the longest line, `c5.o1`, at every viewport in the test).
- **Focus** (keyboard, switch): 4 px mustard outline with an ink outer ring.
- **Hit areas**: every control at least 64 px, main actions 84; two controls are never closer than 12 px; labels always have 12 px internal padding on each side; measure text width against the button for every label at 375 to 1366 px.
- Cast bust in lane label: a 72-px square, ink border, friend's head cropped (nose to hairline).

### 6.7 Motion

Slow and physical; only `transform` and `opacity` animate. 60 fps target; everything respects `prefers-reduced-motion` (then no loops, 120 ms fades).

| Motion | Spec |
|---|---|
| Piece lift | scale 1.08, shadow offset 3 -> 6 px, 120 ms ease-out |
| Piece land | 140 ms to the slot with a 4 px overshoot (cubic-bezier .3,1.4,.5,1) |
| Hop back | 220 ms arc, 24 px high, then a knock |
| Knot wobble | two shapes translate +-2 px at 14 Hz for 400 ms, once |
| Wish card fill | 240 ms wipe left to right |
| Playhead | a black 6-px bar moving at the song's beat rate, driven by the audio clock |
| Friend idle | sine sway 3.2 s; blink every 5 s |
| Friend play | rock 3 px per hit (quick return in 180 ms) |
| Record spin | 33 1/3 rpm = 1.8 s per turn, linear, only when on a turntable |
| Spotlight (hint) | 800 ms in, pulse scale 1 -> 1.05 over 3 s |
| Ambient | dust, rain, leaves, snow, lamps, tram ticks (6.3) |
| Title | friends sway out of phase; the disc turns once per 12 s; the cone slowly sweeps 4 degrees in 14 s |

### 6.8 Transitions

Between screens: the **block wipe**: eight full-height vertical bars (teal, mustard, magenta, ink, repeated) slide up over 520 ms with 50-ms stagger (cubic-bezier .7,0,.2,1), the new screen mounts under them, then the bars continue up and away over 420 ms. Between panels inside a chapter opening: the old panel slides 60 px left while fading and a new one arrives from the right (260 ms). Press: the board scales to 90% and drops away down, the turntable rises. Reduced motion: a 150 ms cross-fade for all of them.

### 6.9 Icon and hub tile

Concept: a record sleeve in print, a vinyl disc half out, and three rhythm shapes. All shapes are in a 512 grid; `scripts/make-icons.mjs` is rewritten to draw them (its current WOODEN palette, `BIRCH`, `OAK`, `WALNUT`, `SAGE` and `OCHRE` constants and peg drawing go):

1. Paper `#F3E8CE` background.
2. Teal square `x 64, y 64, w 300, h 300`, rough edge.
3. Mustard disc centre `(330,300)`, r 170, multiply over the teal (overprint colour #0B5710 where they meet).
4. Ink label circle at `(330,300)` r 46, paper-coloured dot r 9.
5. Magenta square `x 118, y 118, w 130, h 130` offset `(+7,-6)` from its keyline, multiply.
6. Three shapes along the bottom, ink: square `(96,400,64,64)`, circle `(256,432) r 34`, diamond centre `(416,432)` half-diagonal 40.
7. A 3-px cut-corner keyline in ink round the teal square.

Icons: `icon-192.png`, `icon-512.png` as above; `icon-maskable-512.png` draws the same on a full-bleed teal `#0C8087` ground with everything scaled to 70% about the centre (safe zone); `apple-touch-icon.png` 180 px, paper background, no transparency. `public/favicon.svg` is the same with simple shapes. Update `index.html` `theme-color` to `#0C8087`, background `#F3E8CE`, description "Band Room: make room for every friend and press your own records.", `apple-mobile-web-app-title` "Band Room"; manifest `name` "Band Room", `short_name` "Band Room", `background_color` `#F3E8CE`, `theme_color` `#0C8087`, description as above. README updated to describe the game (story, free play, how it saves, how to test).

`src/games/band-room/meta.js` icon (160x150 hub tile), in the new style (use exactly):

```svg
<svg viewBox="0 0 160 150" aria-hidden="true">
  <rect x="18" y="20" width="104" height="104" fill="#F3E8CE" stroke="#17120F" stroke-width="3"/>
  <rect x="26" y="28" width="88" height="88" fill="#0C8087"/>
  <circle cx="108" cy="82" r="46" fill="#EFAE1F" style="mix-blend-mode:multiply"/>
  <circle cx="108" cy="82" r="13" fill="#17120F"/><circle cx="108" cy="82" r="3" fill="#F3E8CE"/>
  <rect x="34" y="36" width="36" height="36" fill="#DF1F78" style="mix-blend-mode:multiply" transform="translate(2 -2)"/>
  <rect x="34" y="96" width="14" height="14" fill="#17120F"/>
  <circle cx="68" cy="103" r="8" fill="#17120F"/>
  <path d="M92 94 L100 103 L92 112 L84 103 Z" fill="#17120F"/>
  <rect x="21" y="23" width="104" height="104" fill="none" stroke="#17120F" stroke-width="3" opacity="0.35"/>
</svg>
```

---

## 7. Sound specification

Character of the whole game: a small jazz room in the sixties, close-miked and dry with a short warm room, a little tape softness, soft and quiet. Everything goes through `withMix(audio, (ctx, dest, time) => ...)`. No second `AudioContext`. All levels below are peak gain before the mixer's own master. Nothing is ever loud: the loudest event in the game is the three-note solve chord at 0.35.

### 7.1 Band instruments (kept from `sound.js`, extended)

Keep `marimba`, `bass`, `cello`, `flute`, `drum`, `roomImpulse`, `softCurve`, `createBus`. Change the scheduler to cells: one cell is half a beat, so `startSong({ events, cells, tempo })` uses `beatGrid(origin, tempo * 2, cells)`. An event is `{ c, len, inst, who, degree, hit, gain }` (cell, length in cells). Instrument pitches: `partFreq(inst, degree)` as now (marimba C4..C5; bass an octave under; cello `CELLO_FREQ`; flute `FLUTE_FREQ`). New voicing for the jazz room:
- **Marimba**: keep. Add a faint second 4:1 partial at 0.12 gain.
- **Bass**: keep. Add a 40-ms pitch slide up from 3% below (a plucked string settling).
- **Drum**: strong 140 Hz sine drop (to 54 Hz in 150 ms) plus skin noise, soft 200 Hz (to 88 Hz in 70 ms). On top, **brushes**: every drum hit also adds a 60-ms filtered-noise swish (band 3k to 7k, gain 0.05) to make it feel like a jazz kit.
- **Rain** (puzzle 6): a drip is a sine blip 1500 to 2200 Hz with a 90-ms exponential decay, gain 0.12, plus a 5-ms noise tick.
- Pitch per hit in layer puzzles: section 4.4. In fill puzzles, `ta` and `taa` use the first pitch of the pattern and `ti-ti` uses its first two.
- A knot (two hits in one cell) is played exactly: both sound; the quieter lane (lower `gain` in the table: flute 0.48, marimba 0.9, cello 0.62, bass 0.9, drum 0.85) loses 40% level and is low-passed at 1.2 kHz for that hit, so she can *hear* who has been swamped.
- Limits: `MAX_LIVE` 10 voices. A new event over the limit steals the oldest.

### 7.2 Interface sounds (all synthesized, all under 0.2 gain)

| Sound | Recipe |
|---|---|
| tick (lift) | noise burst 12 ms through a bandpass at 1800 Hz Q 4 plus a 900 Hz sine for 30 ms; gain 0.12 |
| thock (land) | sine 160 -> 90 Hz in 90 ms with a 3-ms attack plus 6-ms noise click lowpass 1200; gain 0.16. Pitch by slot: multiply frequency by `1 + 0.03 * slotIndex` so a bar is a tiny rising scale |
| knock (hop back) | two thocks 60 ms apart at 120 -> 70 Hz, gain 0.10 |
| pitch tile placed | that lane's instrument plays the note at 55% of its table gain |
| wish card met | marimba G4 then C5 40 ms apart, gain 0.2 |
| solved chord | marimba C4 E4 G4 plus flute C5 together, 1.4 s decay, gain 0.35 (the maximum) |
| bar full (fill) | one low bass C2-ish tone, 400 ms, gain 0.12 |
| hint spotlight | a soft two-note flute A4 to C5, 0.10 |
| press (needle drop) | 120 ms band-passed noise at 2.5 kHz (the arm landing), then a 1.2-s crackle bed (random impulses, 40 per second, gain 0.03, fading to 0), then the record's arrangement; the crackle returns at 25 per second, gain 0.02, under any record on the turntable |
| block wipe | eight marimba notes C D E G A C D E, one per bar of the wipe at 50-ms spacing, gain 0.1, plus a filtered-noise sweep 300 -> 2000 Hz over 520 ms at 0.05 |
| button tock | thock at 220 Hz, gain 0.10 |
| friend taps their instrument (portrait tap) | that instrument plays degree 2, and the fact line (`f.*`) speaks once per sitting |

### 7.3 Ambient beds (chapter by chapter; **Sound** toggle in the top bar, default on; saved)

Each bed is 3 to 5 quiet layers, total gain at most 0.06, ducked by 6 dB for the length of any spoken line (estimated 0.42 s per word) and 12 dB during Play. The bed fades over 1.5 s when the scene changes. The title has no bed (it has the friends' idle shuffles).
1. Morning hall: brown-noise room tone (lowpass 400 Hz, 0.015); a bird chirp (three quick sines 3.2 to 4.8 kHz, 0.01) every 7 to 15 s at random.
2. Rain hall: rain (noise highpass 1 kHz lowpass 7 kHz, 0.03) with random drips (see 7.1) every 0.4 to 1.2 s at 0.05; puzzle 6's own rain part is the same sound, on the grid.
3. Back steps: wind (noise bandpass swept 500 to 900 Hz by a 0.15 Hz LFO, 0.025); a leaf rustle (noise highpass 3k, 200 ms, 0.01) every 6 s.
4. Night tram: the wheels: a two-tone tick pattern "clack . clack-clack" at 72 bpm (80 Hz sine thump 60 ms plus a 5-ms noise tick, 0.03). In puzzles 11 to 13 this bed *is* the ostinato and is therefore turned off while the board plays.
5. Sunroom: room tone (0.012); a teacup clink (two sine pings 2.9 and 3.7 kHz, 150 ms, 0.02) every 12 to 25 s; a low piano-like marimba note, gain 0.03, once a minute.

### 7.4 The muddle (end of chapter 1)

`playMuddle(audio, lanes)`: each of the four chapter-1 bars loops on its own tempo, 66, 70, 75 and 81 bpm, at full table gain, with 14 extra random pentatonic notes from random instruments over 7 seconds (seeded so it is the same every time), all notes through the same bus with `softCurve` drive raised to 1.6 so it is a thick crowd. The shapes pile in the middle of the screen. The friends are *muddled*. Tapping anywhere stops it (it fades in 300 ms).

### 7.5 Silent play and failure

If `audio` is null or suspended, every sound call is a no-op, all callbacks still fire on a wall-clock timer (`HOLD_MS` and the playback fallback of section 3.5). A page hidden stops all beds. Sound off keeps UI ticks off too, and keeps the wish-card fills (the visual still works).

---

## 8. Save schema and migration

Key: `sparkle-band-room` (unchanged). Payload JSON, version 2. `save.js` exports `loadSession(store)`, `saveSession(session, store)`, `parseSave(raw)` (pure, never throws), `freshSession()`.

### 8.1 Version 2

```
{
 "v": 2,
 "settings": { "voice": true, "sound": true },
 "story": {
   "chapter": 1,            // derived on load (1 + number of finished chapters, max 6)
   "pos": { "screen": "puzzle", "ch": 1, "step": 0, "puzzle": "c1p3", "stage": 1 },
   "solved": { "c1p1": { "s": ["ta","ta","ta","ta"], "at": 1735000000 } },
   "board": { "puzzle": "c1p3", "state": { "tiles": ["ta","rest"] }, "hint": 0 },
   "choices": { "2": { "pick": "luke", "mended": false } },
   "led": { "luke": 1, "mia": 0, "mommy": 0, "daddy": 0, "audrey": 0 },
   "seen": { "words": ["ta","titi"], "chapters": [1] }
 },
 "records": [ { "id": "r-c1p1", "kind": "single", "puzzle": "c1p1", "title": "Walk with Luke",
   "made": 1735000000, "look": { "colour": 0, "layout": 0, "friend": "luke", "word": "Beat", "motif": "star" },
   "tempo": 72, "tracks": [ { "who": "luke", "inst": "drum", "ev": [ { "c": 0, "len": 2, "hit": "strong" } ] } ],
   "credits": { "countedIn": ["audrey"] } } ],
 "free": { "draft": { "pace": 72, "bars": 4, "tracks": [], "title": "" } }
}
```

Board state per kind: `fill` and `dictate` `{tiles:[...]}`; `layer` `{shifts:{who:int}}`; `callresp` `{call:[4],answer:[4]}`; `chain` `{bars:[[4] x4], open:int}`; `loop` `{lane:[n]}`; `contour` `{mel:[8]}`; `form` `{slots:[6 or null]}`; `concert` `{stage:1|2, layer:{shifts}, form:{slots}}`. All are what `rules.js` `check` takes (with `null` for empty). `solved[id].s` is the solution she found, kept for "Make it again".

**Autosave**: after every placement, undo, hint level change, solve, press, choice, designer step, screen change: `saveSession` debounced 200 ms trailing, and flushed on `pagehide` and `visibilitychange`. Reload inside a puzzle returns to that puzzle with its pieces (`pos` + `board`); inside a dialogue, to the same line (`pos.step`).

**Sanitising** (`parseSave`), field by field, never trusting anything:
- Not JSON, not an object, or `store` throws: `freshSession()`. `saveSession` catches every error; the game plays on from memory.
- `v` greater than 2 (a newer game wrote it): copy the raw text to `sparkle-band-room:backup` (try/catch), return `freshSession()`.
- `v` missing and the payload looks like version 1 (has `songs` array or `draft` object): migrate (8.2).
- `v` equal to 2 (or anything else the above did not catch): sanitise each field: `settings` booleans default true; `story.solved` keeps only ids that exist in `PUZZLES` **and** whose `s` passes `check(puzzle, s)` (a forged solved flag cannot open a chapter); `story.chapter` is recomputed from `solved` (a chapter is finished when all its puzzles are solved) and the stored value is ignored; `pos.screen` must be one of `title opening puzzle press rest designer hub studio` else `hub`; `pos.puzzle` must be a reached puzzle; `board.state` is run through the kind's `normalise` (wrong length, wrong types, unknown tiles, over the rack: dropped to the default empty board); `choices` keep chapters 2 to 5 with `pick` in the friend ids; `led` counts clamp 0..9; `records` keep at most 16 singles, 5 LPs, 24 free, each with a valid `kind`, `look` indexes in range, `tracks` at most 6 with at most 128 events each, cells and degrees integers in range, strings cut to 40 characters; duplicate ids dropped; `free.draft` as for a record's `tracks`. Anything else is discarded.
- The gate plants `{"v":99,"x":[1,` (broken) and `{"v":2,"chapter":"zz","done":7,"progress":null}` (version 2 with junk). The first yields a fresh game; the second yields a fresh game too (every field invalid -> default) and the app must render, not crash.

### 8.2 Migration from the current payload (version 1, no `v`)

Old shape: `{ draft: { melody[16], beats 8|12|16, band[ids], drum, tempo, dynamics, tune }, songs: [ { id, picture, melody[16], beats, band, drum, tempo, dynamics } up to 6 ], next }`.

Rules, in `migrate.js` (pure, tested with the fixture below):
1. Clean the old payload with the old `normalizeMelody`, `shownBeats`, `cleanBand`, `clampTempo` (move those few functions into `migrate.js`, drop the rest).
2. Each old song becomes a **free** record in `records` (order kept, ids `r-old-<n>`): `title` = picture name in words (Sun Song, Moon Song, Bird Song, Leaf Song, House Song, Boat Song, Star Song, Flower Song), `look = { colour: i % 4, layout: i % 6, friend: 'audrey', word: <Picture word, e.g. "Sun">, motif: <picture> }`, `tempo` clamped into 66..100 (kept), and `tracks` built like the old `bandParts`: for each beat `b` of the shown beats with degree `d`, marimba event `{ c: 2b, len: 2, p: d }`; for each friend in `band`: daddy bass one event per bar at `c: 8k`, `len: 8`, `p` = `barRoot` of the bar; mommy cello and mia flute copy the melody events (their `partFreq` handles the register); luke drum one event per beat from the old drum pattern (`hit: strong|soft`). `made` = 0.
3. The old **draft** becomes `free.draft` with the same conversion (`bars = shownBeats / 4`).
4. `story` is fresh. `pos.screen` is `hub` so **Continue** opens the shelf (where her old songs now stand in *My own*), and the title shows "Your songs are on the shelf" in place of a chapter name. The first story **Begin** still opens chapter 1. `dynamics` and `tune` are dropped (no equivalent), `next` is dropped.
5. A version 1 payload with zero songs and an untouched draft (all `null`) migrates to a fresh game with no `Continue`.
6. The first save after migration writes version 2. The original text is kept once at `sparkle-band-room:v1` (try/catch) so nothing can be lost.

Fixture `test/fixtures/save-v1.json` (the engineer writes it from this): two songs, `{ "id": "song-1", "picture": "sun", "melody": [0,0,3,3,4,4,3,3,null,null,null,null,null,null,null,null], "beats": 8, "band": ["audrey","luke"], "drum": "heart", "tempo": 80, "dynamics": 0.45 }` and `{ "id": "song-2", "picture": "moon", "melody": [2,1,0,1,2,2,2,2,0,null,null,null,null,null,null,null], "beats": 12, "band": ["audrey","daddy","mommy"], "drum": "walk", "tempo": 72, "dynamics": 0.6 }`, a draft with `tune: "star"`, `next: 3`. Expected: two free records `Sun Song` and `Moon Song`; the first has a marimba track of 8 events and a drum track with strong hits at cells 0 and 8 and soft at 4 and 12 per the `heart` pattern (strong, rest, soft, rest); `free.draft` has bars 2; `story.solved` empty; the file round-trips (`parse(JSON.stringify(parse(x)))` deep-equals `parse(x)`).

### 8.3 New game

**New game** asks once (S13, with `t.new` spoken and shown). On "Start again": clears `story` (solved, choices, board, led, seen), clears singles and LPs, **keeps** `records` of kind `free`, `free.draft` and `settings`, and goes to the title with **Begin**. Cancelling changes nothing.

---

## 9. Module plan and test plan

### 9.1 Modules (`src/games/band-room/`)

```
game.js            mount(root, api): thin; dev shortcut ?room=<screen> only when import.meta.env.DEV
app.js             screen state machine, transitions, autosave glue, the sitting counter (pause card)
story.js           chapters, opening panels, LINES (every id of section 2.4), choice templates, pickList(story)
puzzles.js         PUZZLES: the JSON of 4.1 (exported as a frozen array)
rules.js           tiles, check(), enumerate/solve (from docs/verify-puzzles.mjs), normalise(kind, state)
hints.js           nextHint(puzzle, state, level) -> { target, template, ghost, place }
pitch.js           PITCHES, partFreq, barRoot, patternFor, TUNES (from the old logic.js)
board/board.js     controller: pointer drag, tap-tap, undo stack, slot hit-testing, 'busy' flag
board/fill.js layer.js pitch.js dictate.js form.js concert.js    view and interaction per kind
board/cards.js     wish cards
render/plates.js   rough(), halftone(), grain(), dropouts, scene painter (6.3)
render/scenes.js   the scenes of 6.4 as functions (w, h, id) -> plate commands
render/cast-art.js characters, six states, instruments (6.5)
render/ui-art.js   button, round button, panel, icons, tiles, shapes (3.2)
render/fx.js       dust, rain, leaves, snow, tram lamps on the fx canvas
render/transitions.js  block wipe
render/sleeve.js   sleeve generator and designer preview (5.1)
sound.js           kept synths plus the new voices; split off beds.js and ui-sounds.js
clock.js           kept (cells: pass tempo*2)
speech.js          kept
save.js, migrate.js, records.js     8.1, 8.2, press/replace/caps
layout.js          pure geometry for every screen and viewport (3.1, 6.4)
testhook.js        window.__sparkleTest
game.css           new, tokens from 6.1 and 6.2
```

Delete: `logic.js` (after moving `pitch.js` out), `view.js`, `art.js`, `play.js`, the old `game.css` body, `layout.js` old contents, `src/kit/wood.js`, `test/kit-wood.test.js`, `test/band-room.test.js` (rewritten), Fredoka (6.2). Keep: `src/kit/motion.js`, `src/kit/touch.js`, `src/press.js`, `clock.js`, `speech.js` and their tests. Edit `src/style.css` for the new tokens and `.home-btn` look (72 px record button, top-left, safe-area aware). Do not touch `public/voice/**`, `src/voice/**`, `src/audio.js`, `src/gesture.js`, `src/guards.js`, `src/pwa.js`, `src/sound.js`, `vercel.json`. The narrator entry `'band-room'` in `src/voice/speakers.js` already exists (F3, speed 0.78) and stays as is.

Budget: JS under 450 kB uncompressed (under 130 kB gzip); the game is canvas and SVG, no libraries. First paint: the title's paper, teal block and lettering by 600 ms (draw the plates with `requestAnimationFrame` in the order ink, teal, mustard, magenta), friends fade in at 900 ms; voice and `prepare` start after first paint and are never awaited; the gate's 1.2 s screenshot must already show the finished cover.

### 9.2 `window.__sparkleTest` (read-only; installed in every build; returns copies, never mutates)

```js
window.__sparkleTest = {
  version: 1,
  state() -> {
    screen: 'title'|'hub'|'opening'|'choice'|'puzzle'|'press'|'rest'|'designer'|'studio'|'about'|'confirm'|'pause'|'shelf',
    busy: boolean,                 // an animation that ignores input is running
    chapter: 1..6, puzzleId: 'c1p3'|null, kind: 'fill'|..., stage: 1|2,
    ready: boolean,                // all wish cards met (the puzzle is solved)
    placed: number,                // pieces on the board right now
    line: string,                  // the instruction text on screen
    hasSave: boolean, canContinue: boolean,
    progress: { solved: ['c1p1', ...], records: { single: n, lp: n, free: n } },
    voiceOn: boolean, soundOn: boolean,
    viewport: { w, h }
  },
  targets() -> { [name]: { x, y, w, h } }   // centres in viewport px, only what is on screen:
        // begin continue newGame confirmNew keepPlaying next play hint undo press pressIt
        // colourway0 colourway1 colourway2 choice0 choice1 choice2 stay nextChapter free shelf studio close
  plan()  -> [ { op: 'drag', from: {x,y}, to: {x,y}, why: 'ta to beat 2' }
             | { op: 'tap', at: {x,y}, why: '...' } ]   // remaining steps to solve using the stored solution, nearest to the current board first; [] when ready
  fit()   -> [ { el: 'selector', problem: 'overflow'|'clipped'|'small'|'overlap', w, h } ]   // text and target problems on screen right now; the gate script asserts [] 
}
```

`plan()` for each kind: `fill` and `dictate` drag a tray tile to the slot of the first unmatched beat; `layer` drags the lane's stamp from its current first-hit cell centre to the target cell (the stored shift minus the current shift); `callresp`, `chain`, `contour`, `loop` drag a pitch tile from the tray to the slot; `form` drags a card; `concert` plans stage 1 then stage 2. If the stored solution is no longer reachable (she moved something else), the plan re-derives from the stored solution with the fewest differences (the same function the hint ladder uses).

### 9.3 `scripts/play.mjs` (the gate's contract)

```js
export async function play({ page, shot, reload, assert, tap, drag, viewport, browser }) { ...; return { solved, continued, reset }; }
```

It uses real pointer input only (the gate's `tap` and `drag`), never calls `window.__sparkleTest` except to read, and **never taps Home** (it navigates to an external hub and would fail the gate's external-request check). Algorithm:

1. `until(state().screen === 'title')`, `shot('title')`. `assert((await fit()).length === 0)`.
2. Tap `begin`. Then loop `advance()`: while `screen` is `opening` or `choice` or `rest` before the goal, tap `next` or `choice0` (the first option); `shot` once per new screen type (limit 8 shots).
3. On `puzzle`: repeat `plan()` and execute `steps[0]` with `drag` or `tap`, wait 260 ms (a landing animation is 140 ms), re-read `state()` until `ready`. Guard: at most 40 steps. `shot('solved-<id>')`. Tap `press`, tap `colourway0`, tap `pressIt`, wait until the screen leaves `press`. `solved += 1`.
4. Do puzzle 1 and 2 completely. On puzzle 3 place exactly one piece (`placed === 1`), then `reload()`. Assert the title has `canContinue`, tap `continue`; assert `puzzleId` is the same and `placed === 1` (the board was restored). Finish puzzle 3 as above (`solved` = 3).
5. `shot('end')`, then `reload()`, tap `newGame`, assert `screen === 'confirm'`, tap `confirmNew`, wait until the title, assert `progress.solved.length === 0` and `continued` evidence (done in step 4). Return `{ solved: 3, continued: true, reset: true }`.

The gate runs four cells (Chrome and WebKit, landscape and portrait) in parallel in six minutes: the script has no fixed sleeps above 300 ms except the 1 s the gate's `reload` already waits; one run takes under 40 s. Playback is never awaited (solved is decided from board state). If the voice model is blocked (the gate aborts it), nothing waits.

### 9.4 Tests (`node --test`, no new dependencies)

- `puzzles.test.js`: loads `PUZZLES`; every stored solution passes `check`; the solution count of each puzzle equals the number declared in the table of 4.2 (the test holds that table); layers and the finale fail at their start state and when every stamp is at shift 0; every puzzle id is unique, chapters 1 to 5 each have at least three puzzles; difficulty never decreases; every text line (`ask`, `clue`, `done`, `react`) has at most 12 words and `word` at most 14.
- `rules.test.js`: one block per kind with edge cases (a `taa` past the bar end, wrap-around shifts, null rests in chains, hidden-period fills with a wrong length, form counts).
- `hints.test.js`: for every puzzle, simulate repeated level-3 hints from the empty board: the board ends one piece short and never solves; one more manual piece solves. Levels 1 and 2 never change the board.
- `story.test.js`: every line id is unique and at most 12 words after substituting every name combination of `ci.*`; every `who` is `narrator` or a cast id; every chapter's puzzles exist; the pick list is two friends with the fewest turns plus Audrey, and never repeats a friend until all have had one.
- `save.test.js`: fresh; broken JSON; the gate's junk payloads; `v` 99 (backup written); storage that throws on get and set; the v1 fixture (8.2) including round trip; a forged `solved` entry is dropped; caps; autosave debounce (fake timers); New game keeps free records.
- `sleeve.test.js`: the same record gives the same SVG string; no `NaN`; the title word fits its box for every word at every size of the grid.
- `layout.test.js`: for the eight `IPAD_VIEWS`, 390x844, 744x1133, 1366x1024 and 768x1024: every control rect is at least 64 px (84 for main actions), controls are 12 px apart, and everything is inside the safe area; a board of 8 cells has cells of at least 64 px.
- `sound.test.js`: events convert to cells; `startSong` stops cleanly; mixer absent is a no-op.
- Kept: `band-room-clock.test.js`, audio-session, press, kit-motion, kit-touch, all voice tests.

Local look checks (not in the repo): Playwright in `sparkle-studio/qa` to screenshot every scene in both orientations at 1024x768, 768x1024, 1366x1024, 744x1133 and 390x844. Read every shot. The checklist before finishing: no text touches its button frame (measure label against button at each viewport, give the button room before shrinking type; labels 15 px or more, story text 24 px or more); Audrey large and the same everywhere; the longest line `c5.o1` shown in full at every viewport; no ellipsis anywhere; Home 72 px, same corner; no scrolling.

### 9.5 Commit plan (small, finished steps; never pad)

1. Add fonts and licences, `sw.js` paths, CSS tokens. 2. `pitch.js` and `rules.js` with tests. 3. `puzzles.js` from 4.1 and `puzzles.test.js`. 4. `hints.js` with tests. 5. `save.js` v2 with sanitiser and tests. 6. `migrate.js` with the fixture. 7. `layout.js` with tests. 8. `plates.js` (rough, halftone, grain) and one scene. 9. Scene by scene: title, Morning hall, Rain hall, Back steps, Night tram, Sunroom, hub wall (one commit each, with the screenshot look and the fix commit after). 10. Characters one by one (Audrey, Luke, Mia, Daddy, Mommy, Mrs. Wren), then each state set. 11. Buttons, panels, wish cards. 12. Board controller (drag, tap-tap, undo). 13. Each kind: fill, layer, pitch kinds, dictate, form, concert. 14. Feedback and sounds in the order of 3.5. 15. Hint ladder UI and wiggle. 16. Story flow: openings, dialogue, choice, rest scenes, pause card. 17. Press, shelf, sleeve generator, designer. 18. Studio. 19. Grown-ups note and the New game confirm. 20. `testhook.js` and `scripts/play.mjs`. 21. Icons, manifest, index.html, favicon, meta tile, README. 22. Remove dead code and dead tests. 23. One commit per review finding from the look rounds and the gate. 24. Final: run `npm test`, `npm run build`, the gate (`--quick` first, then the full gate).

### 9.6 The Grown-ups note (final wording, text only)

Opened by the corner button **Grown-ups** (64 px) on the title, or a 1-second long press on the game's name. Sections:
- **What this teaches.** A steady beat. Rhythm values: ta, ti-ti, rest and ta-a. Layers, and how to give each part its own space. Call and response, ostinato, a five-note (pentatonic) scale, the shape of a tune, simple song form, reading a short rhythm. Underneath it: making room for others and taking turns.
- **Something to talk about.** "When two friends want to play at once, what could you do so both are heard?"
- **Something to do away from the screen.** "Clap a steady beat together. One of you claps ta, ti-ti, ta, rest and the other claps it back. Then swap who leads."
- **Voice.** a switch labelled "Voice" (on or off), and the credit line from `VOICE_CREDIT`.
- **Credits.** "Fonts: Righteous and Andika (SIL Open Font Licence). Tunes: Twinkle, Twinkle; Mary Had a Little Lamb; Hot Cross Buns; Are You Sleeping (all traditional). All pictures and sounds are drawn and made by the game itself. Mrs. Wren is an invented character."
- **About the save.** "Everything is kept on this device. Nothing is sent anywhere."

### 9.7 Mismatches to report to the studio

- Task text asks for the commit trailer "Claude Opus 5.6"; the session's own attribution instruction says "Claude Sonnet 5.5". Commits use the session's line.
- The current build has no puzzles and no story, so "keep the existing storage key, version the payload" means a v1-to-v2 migration of free songs only (8.2).
- The gate's junk payload `{"v":2,...}` is valid under version 2's number, so sanitising must treat unknown fields as junk, which 8.1 does.

---

## 10. Build notes and corrections to this design

Where the build found a flaw or made a choice that this document did not, the choice is written here. The sections above are otherwise followed.

**Flaws in the spec, fixed**

- `check()` threw on unfinished or malformed boards (`checkForm` read a card of an empty slot; `checkFill` an unknown tile; `checkChain` a non-array bar). Every checker now accepts any junk and answers with a list of problems, and `check()` wraps the call so a bad save can never crash. Tests run every kind on empty, half-filled and junk boards (`test/rules.test.js`).
- Audrey was drawn at about 19% of the height in portrait play (190 px of 1024), which the studio bible lists as a repeated defect. She now stands at the lower left at 230 to 310 px (about 29% of a 1024 portrait, 30% of a 768 landscape), beside the tray, with her marimba across the action row.
- Section 6.3 stacks four full-screen `multiply` canvases per scene. The plates are static, so each is drawn on an off-screen canvas and printed once onto a single visible canvas with `multiply`, at the same offsets. The overprint colours are identical (teal x mustard gives `#0B5810`), and four fewer full-screen layers are composited on an iPad.
- The finale's first stage (4.3, puzzle 16) says the other hits pile up at the start. At the start only Mommy's second hit, on the kept-free cell, is wrong; nothing else clashes, so the card "No tangles" is already met at the start while the stage is not solved (it needs "Keep the last beat free" too). The solutions and counts are unchanged and the lazy first guess still fails.
- Wish cards are at most six words. A few of the long ones in 4.3 are shortened ("Turns start where last ended", "Highest is note four", "Ta-a starts on 1 or 3"). Song form puzzles gain the implicit first card "Fill every place", as fill puzzles have "Fill four beats".
- Seven wish cards (the programme) do not fit on one row at 768 px. Cards switch to two rows of equal width instead of wrapping to a third.

**Choices the document left open**

- The pressing room makes the record when she arrives (first colourway) and a colourway tile only changes it, so leaving at any moment, reloading, or never tapping "Press it" loses nothing.
- The **Sound** switch quiets the ambient beds and the interface ticks. **Play** always plays: she asked for it.
- `story.choices[ch]` also keeps `by`, the friend she handed the baton to, so that "Counted in by Audrey and Luke" can be written on the sleeves.
- A save with an unknown screen goes to `hub` only when there is progress; an empty or junk save lands on the title.
- When two screens change at once (a puzzle straight after a puzzle in chapter two), the second change waits for the block wipe to finish instead of being lost.
- Dev shortcuts (dev server only): `?room=title|story:<ch>:<step>|puzzle:<id>|rest:<ch>|press:<id>|designer:<ch>|shelf|studio|about|confirm|scene:<ch1..ch5|hub|studio>`.
- On a 390 px phone the board scales with the same layout and the targets stay at least 64 px, but the bars of a long board are tighter than 64 px; the design for phones is "usable", not "composed".

**Mismatches to report**

- The task text asks for the commit trailer "Claude Opus 5.6"; the session's own attribution reminder says "Claude Sonnet 5.5". The earlier commits of review round 1 carry "Opus 5.6", the later ones follow the session's line.
- The gate's `reload` waits one second and the play script waits for the block wipe (`state().busy`) before every tap; a tap during the wipe is swallowed by design.

## 11. Review round 1: what changed (this section wins over the older text above)

Two critics reviewed the build. These are the rules that now hold; each is checked by a test, by `scripts/play.mjs` or by the screenshots of the gate.

**Resuming.** The shelf and the Studio are visits: they never write `story.pos`. `resume.js` (`resumeTarget`) is the one pure function that decides where Continue goes: the saved position when it is a story screen, otherwise the opening lines of the first unsolved puzzle (`entryStep`, so the lines and the baton choice before a puzzle always play). A save with free songs but no story (`canContinue` false) shows **Begin**; a migrated first-version save (records, `pos.screen === "hub"`, no story) still shows Continue and goes to the shelf. "Make it again" on a single never touches `story.board`, `story.pos` or `story.solved` (the puzzle screen's `persist()` returns early when `replay`).

**The finale.** `layerView` has `setActive`; `concertView` switches it with the tab, so the Programme tab's touches belong to the form view only. A second finger never replaces a slide that is in progress.

**Hints.** The nearest stored solution is the one with the fewest *replaced* pieces first, then the fewest pieces to add; empty places are offered before replacements; call-and-response, chain and contour puzzles search up to 30 000 solutions (stored solution first). Layer hints count real steps ("Try sliding Luke 3 places left."). A finished stage on the finale answers `h1.done` ("This part is done. Try the other tab.") and spotlights the other tab; the programme's cards are named by their own names (Duet, Luke's break...). The clue sentence is only joined to `h1.rule`, never to a line that names a beat.

**Dictation.** The lamps stay dark until she presses Play and go dark again on her next piece. The hum plays by itself once, 2.6 s after the puzzle opens if she has not started, and the Listen button breathes until it has been heard.

**First lines of a puzzle.** The task (`ask`) is spoken and shown first; the vocabulary line (`word`) follows once, 4 s or more later, only if she has not placed a piece, asked for a hint or finished.

**Wish cards.** A card about something that is not on the board yet is hollow (`started` in `cardStatesRaw`): "Ta-a starts on 1 or 3" fills only once a ta-a is down. A test checks that an empty board shows no met card and the stored solution shows only met cards. Card texts say what they check: "Question ends higher", "Answer ends lower", "Turn three ends lower".

**The play screen.** The board is a printed sheet lying on the scene (a `.misprint` block of a second ink, offset and turned a little, a paper tint per chapter), the tray is a record crate with a mustard rim and slats, capped by kind (`trayWish`), and starts to the right of Audrey so her whole marimba shows. Audrey is up to 330 px tall (about 43% of the screen on a 1024 x 768 iPad when the board is short). The gap between board and crate holds the band strip: Luke, Mia, Mommy and Daddy as heads and instruments behind the rim; the friend whose part is open plays, the others wait, and each placement gives Audrey and the helper a short glad pose (`band` in `playLayout`). Audrey thinks until the first piece goes down. Rhythm tiles are printed in two inks that slip and ring like a bell when they sound; spent tiles fade away once the puzzle is solved; the four beat marks of an open bar light one after another at 80 a minute.

**Story scenes.** `STAGING` (in `render/group.js`) stages the band differently in each chapter: all at once under speech bubbles (chapter 1), two pushed to the corners of the stage (2), climbing the steps (3), side by side on the tram seats (4), a half circle round Mrs. Wren (5). Heads sit above the caption, which only covers the floor. The Hear button sits inside the caption box. Faces follow the line (a question makes two of the others think; the morning's muddle gives each child a different face). Chapter 1 is a bright morning: a cream wall, a printed sunburst, a teal wainscot, light across the boards.

**Sleeves.** `sleeveSvg`: a big head-and-shoulders bust (`crop: "bust"`) running off the lower right corner, a title in two stacked rows with an offset shadow (`data-title`), a big overprinted motif for each of the six layouts, her song's shapes on top, a different border for each colourway, and the catalogue number up the spine. Singles are named by their best word (`titleWord`).

**The shelf.** Three boards of leaning sleeves (150 px, 136 px in portrait), the newest in front. A plaque on each board (with a count) opens the whole crate. One dashed outline marks the place of the next record she can make (never a row of locked ones). Posters of the chapters she has visited hang straight on the wall. Tapping a record slides its disc out of the sleeve and turns it; the player's Close sits in its button row.

**The pressing.** In full colour: a blob of black vinyl drops, a stamp comes down with a thump, the disc turns and plays, the sleeve flies to the shelf. "Press it" is the only action until the record is done; "Pressed and put on the shelf." is said when the sleeve flies.

**The resting scene.** The chapter's record stands big (up to 230 px) on a lit stand with its disc turning slowly; the other records stand on a bench under it; the band stands behind; the three equal choices are on a black strip. The pause card sits in the top band and the choices are never dimmed.

**Buttons and labels.** A sticker label has `max-width: none` and its own padding; 84 px buttons use `btn-small` (16 px type). `testhook.fit()` measures every sticker's text range against its sticker and the sticker against its button and the screen (scaled stages included). The black "ink" button has a cream outline. The grown-ups button has its word.

**Phones.** The stage is composed at 480 px and scaled (`PHONE_SHORT`), the instruction bar has a third line, the instruction type may go down to 20 px, pitch tiles wrap to two rows in a narrow tray, and the layer legend shows shapes only.

**Studio.** A first visit starts with Twinkle in Audrey's lane. Lanes carry their friend's tint, the portraits say "Ask", Hot Cross Buns has its rests. When the shelf holds 24 records, a new song asks which record to replace (nothing is overwritten silently). Tapping a tray piece of the same kind while holding a placed one puts the placed one back.

**Deliberately not done.** Ghost outlines for every chapter's album that is still to come: the bible forbids teasing locked things, so only the next place she can fill is outlined.

## 12. Review round 2: what changed (this section wins over the older text above)

Two more critics reviewed the build. Each finding was reproduced; these rules now hold.

**Positions.** Only the story's own sleeve step (chapter 5, opened `from: 'story'`) records `story.pos`. The Studio, the shelf and the album designer opened from a resting scene are visits and never move Continue. `play.mjs` proves it for the replay path.

**Design lines.** Each album designer says its own line: `dz.album` for chapters 1 to 4, `c5.e6` (the finale's) only in chapter 5, `dz.free` for a Studio song. `press.1` now reads "Pick the colours, then press it", because the record is not pressed yet.

**Playing a chapter again.** Each chapter poster on the shelf is a button (`poster-N`, 88 px wide, 112 px high in landscape). It opens a picker of that chapter's solved puzzles (`again-<id>`); a puzzle opens on an empty board with `replay` and `fresh`, goes through the pressing room and returns to the shelf. `story.pos`, `story.chapter` and the solved flags are never written. The last resting scene has a fourth equal button, Play again, which goes to the shelf.

**Hints.** A note that must come out of a rest slot is asked for with `h2.rest` ("Take the note out of slot N. It is a rest."), never "the note undefined".

**Words.** "Who counts us in? Luke has not counted in yet." (a baton is what a turn means here, so chapter 2 no longer claims Luke and Mia have had no turn). The single's title skips possessives (Mommy's Long Note is "Long"). The finale card reads "No part twice running". Wish cards are three words or fewer and one line (c3p9, c3p10, c4p13, c5p16).

**The play screen.** The board is a plate in the chapter's own colour (`--sheet`), cream lanes on it; wish chips are 54 px (44 on a phone); boards are shorter (270 px at most for pitch kinds) so the band's faces show beside the board and the scene shows between board and crate. Audrey is up to 400 px tall (about 43% of a 768 px screen) with a closed soft smile; the pursed-lip face is the thinking face only, and she starts a puzzle idle. A layer clash is a hatched column across every lane that touches it, the knot mark is 44 px, and the slide arrows have a 56 px gutter of their own. Lanes grow to fill a tall board.

**Choice scene.** The three sleeves hang from the top of the stage on a cord with pegs, above every head: nothing covers a face in landscape or portrait.

**Titles.** Portrait: the lettering is lower and smaller so the Grown-ups and Sound labels clear the D; the caption is one line and sits above every head; Begin/Continue is a 480 px sticker; the second record behind Audrey is hidden (the vinyl O is the record). Landscape: the record sits behind Mia, where it reads as a record. Phone: the stage fills 72% of the screen height, the caption rides the black band above the buttons, `PHONE_SHORT` is 440 so 72 px controls are at least 64 px on glass at 390 wide, the speaker is 72 px on a phone, and wish cards sit two to a row.

**Scenes.** The tram has a grab rail and hanging straps. Maple House has bunting, a finished piano (lid runner, candles, a music desk with a printed sheet) and Mrs. Wren fully in frame. Chapter 1's muddle has one bubble per friend, pointing at them, each with their instrument's mark. The concert dims the room and a spotlight beam finds each friend in turn. The pause card sits on the black strip in place of the buttons, so the featured record stays in view. Handing over the baton names the friend ("Audrey hands the baton to Luke") and shows their count-in bubble ticking 1 2 3 4.

**Pressing room.** A real turntable (plinth, strobe-dotted platter, felt mat, spindle, speed sticker). The record drops in below the caption, fading in, never over it.

**Hands and tiles.** Hands are mittens with a thumb and two knuckle lines. A lifted tile tilts 4 degrees over a magenta shadow plate, and a landed piece pops its sound shape (a ghost of the same shape swells and fades).

**Studio.** A held note's shape stretches to the whole note, so its letter sits on it.

**Voice.** A long press (600 ms) on the speaker in a puzzle switches the voice off or on and says so ("Voice off") for 1.8 s.

**The designer.** Her other records lean on a shelf under the sleeve she is designing (landscape).

**Ramp.** Clack-a-Clack no longer gives the first carriage whole: cells 0 and 2 are blank and are found from the later carriages (still one solution).

**Deliberately not done.** (1) Room 2's "Room for Mia" stays a one-slide puzzle: it is the first layer puzzle (difficulty 3) and exists to teach the slide. (2) The heap growth over screen changes was measured again and is about 11 KB a cycle for the shelf and the same for the grown-ups note (the control): no leak found. (3) The finale's order and the difficulty numbers of chapter 5 are unchanged: the form puzzle is meant to be a calm step before the finale.

## 13. Every window shape (this section wins over the older text above)

Buttons, words and tap targets belong to the window; only scenery belongs to the picture. At 1024x768, 768x1024, 1180x820, 1440x900, 1920x1080, 2560x1080, 600x1400, 390x844, 844x390 and 667x375 every control is whole, at least 60 px on the glass (56 on a phone on its side), not covered by another control and clear of the words. The geometry is pure (`layout.js`, `title-geom.js`, `shelf-geom.js`) and `test/title-geom.test.js`, `test/compact-layout.test.js`, `test/shelf-geom.test.js` and `test/layout.test.js` check it at the real shapes, through the page's own stage scale (`stageScale`: a phone's stage is 440 px on its short side, scaled down to the glass).

- **The title is framed, not covered.** `titleFrame` shows the whole height on a wide window (the scenery runs on at the sides), the whole width on a tall one, and on a phone on its side puts the name at the left, the five friends in a row and the note at the right. The friends are drawn in the picture (`.fig-art`, no tap); each has a tap target (`.fig-hit`, `data-id="friend-<who>"`) cut apart from the others, from the words and from the buttons by `figureHits`.
- **A phone on its side (`view.compact`)** has its own play screen: Home, Hear and Sound in one row; the four big buttons in one column (68 px high); the wish cards as small chips in one row; Audrey and the band step out; the finale's two stages are two round buttons in the top row. The designer shows one row of choices at a time under four tabs; the shelf stands its three racks one under the other with the posters, Story and Studio in a column; the Studio's crate turns pages (rhythm, notes, friends to ask, tunes, pace) with two arrows. `data-compact="1"` on the stage tells the CSS.
- **A phone standing up (`view.phone` in portrait)** gives the crate the whole width (Audrey steps out), puts five buttons in one row, lets the story's words take the whole width and grow upward, and uses the same tabs and pages as above.
- Known limits: on these small windows the pieces on the board itself (lane stamps, notes on a ladder, beats in a lane of the Studio) are smaller than 56 px, because eight cells cannot be 56 px wide on a 390 px window and five lanes cannot be 56 px high in 440 px; their lanes and cells are whole and reachable.
