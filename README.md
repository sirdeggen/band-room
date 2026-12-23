# Band Room

A game for a bright five-year-old and a grown-up beside her, made for the iPad (a home-screen web app that works offline). It is one of the [Sparkle Games](https://sparkle-games.vercel.app).

Audrey's band all play at once and nobody can be heard. She learns to write rhythm, make room, take turns and pass a tune on, until the band can play a concert for the people of Maple House. Everything she makes is pressed as a record, and the records live on a shelf in the Band Room. It looks like a 1950s jazz record sleeve: three flat inks (teal, mustard, magenta) and black, printed on cream paper, deliberately a hair off register. Every sound makes a shape.

## What is in it

- **The story**: five chapters (a bright morning hall, a rainy stage, golden-hour back steps, a night tram in the snow, a lamplit sunroom), sixteen designed puzzles from "a 4-year-old can" to "an adult pauses": rhythm tiles (ta, ti-ti, rest, ta-a), layers and the clash, call and response, passing a tune, ostinato, contour, reading a rhythm by ear, song form, and the finale (a big finish, then the programme). Every chapter ends at a quiet resting scene with equal choices. Nothing is timed, scored or lost.
- **Help**: a hint button with three steps (look here, a ghost of the piece, show me). The helper never places the last piece. After about 25 quiet seconds the helper's portrait gives one soft wiggle.
- **The shelf**: every solved puzzle is pressed as a single, every chapter as an LP whose sleeve she designs (colours, layout, cover friend, title word). She can turn a record over, play it again, or make it again.
- **The Studio**: free play from the first minute. Five friends, sixteen beats, four rhythm tiles, six pitch tiles, an "ask a friend" button on each lane, four traditional tunes, three paces.
- **Voice**: every line is spoken by the shared computer voice (and shown as text). The game is fully playable silent. The grown-ups note (the round button on the title) has the voice switch, what the game teaches and one question to talk about.

## How it saves

Everything stays on the device in `localStorage` under `sparkle-band-room` (version 2). The save is rewritten after every placed piece, so a reload in the middle of a puzzle comes back to the same board. An older Band Room save (the pegboard) becomes free records on the shelf, and the original text is kept under `sparkle-band-room:v1`. A broken or newer save never crashes the game; it starts fresh (a newer one is copied to `sparkle-band-room:backup`).

## Develop

```bash
npm install
npm run dev        # ?room=title | puzzle:c3p8 | story:2 | rest:3 | press:c1p1 | designer:1 | shelf | studio | about
npm test           # rules, hints, save and migration, layout, sleeve, sound
npm run build      # also stamps the service worker
npm run icons      # redraws the icons (scripts/make-icons.mjs)
node docs/verify-puzzles.mjs docs/DESIGN.md   # checks every puzzle against the design document
```

`docs/DESIGN.md` is the design: the story, the puzzles (their JSON is the source of `src/games/band-room/puzzles.js`), the look, the sound and the save. `scripts/play.mjs` plays three puzzles with real pointer input for the studio gate, then visits the shelf, opens and closes the record player and checks that Story goes back into the story; `window.__sparkleTest` is its read-only window into the game.

## Credits

Fonts: Righteous and Andika (SIL Open Font Licence, in `public/fonts`). Tunes: Twinkle, Twinkle; Mary Had a Little Lamb; Hot Cross Buns; Are You Sleeping (all traditional). All pictures and sounds are drawn and made by the game itself. Mrs. Wren is an invented character.
