import { CAST } from '../../cast.js';
import { bead, PALETTE } from '../../kit/wood.js';
import { VOICE_CREDIT } from '../../sound.js';
import {
  BACK,
  BATON,
  BOOK,
  CLEF,
  COPY,
  HOME,
  LEARN,
  LENGTH,
  PEOPLE,
  PLAY,
  SPEAKER,
  STOP,
  instrumentSvg,
  patternSvg,
  personSvg,
  pictureSvg,
} from './art.js';
import {
  DRUM_PATTERNS,
  PLAYERS,
  TUNES,
  bandParts,
  ghostFor,
  notePlace,
  playerById,
  soundingAt,
  staffRatio,
  visibleMelody,
} from './logic.js';
import { MAX_SONGS, PICTURES } from './save.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function noteMarkup(state) {
  const notes = visibleMelody(state.melody, state.beats);
  const showHead = state.view === 'play' && state.beat >= 0;
  return notes.map((degree, beat) => {
    if (degree == null) return '';
    const place = notePlace(degree);
    const now = showHead && state.beat === beat ? ' is-now' : '';
    const ledger = place.ledger ? '<i class="bd-ledger"></i>' : '';
    return `<span class="bd-note is-${place.stem}${now}" data-beat="${beat}" style="--beat:${beat};top:${(place.ratio * 100).toFixed(2)}%">${ledger}</span>`;
  }).join('');
}

function staff(state) {
  const notes = visibleMelody(state.melody, state.beats);
  const showHead = state.view === 'play' && state.beat >= 0;
  const lines = [0, 2, 4, 6, 8].map((step) => {
    const ratio = staffRatio(step);
    return `<span class="bd-rule" style="top:${(ratio * 100).toFixed(2)}%"></span>`;
  }).join('');
  const bars = [];
  for (let beat = 4; beat < notes.length; beat += 4) {
    bars.push(`<span class="bd-barline" style="--beat:${beat}"></span>`);
  }
  const place = Number.isFinite(state.beat) ? state.beat : 0;
  const head = showHead
    ? `<span class="bd-playhead" data-beat="${state.beat}" style="--place:${place}"></span>`
    : '';
  return `
    <div class="bd-staff" style="--beats:${notes.length}" aria-hidden="true">
      <div class="bd-clef">${CLEF}</div>
      <div class="bd-staff-body">
        ${lines}
        ${bars.join('')}
        ${head}
        ${noteMarkup(state)}
      </div>
    </div>
  `;
}

function pegboard(state) {
  const notes = visibleMelody(state.melody, state.beats);
  const ghost = ghostFor(state.tune, state.beats);
  const holes = [];
  for (let degree = 5; degree >= 0; degree -= 1) {
    for (let beat = 0; beat < notes.length; beat += 1) {
      const on = notes[beat] === degree;
      const hinted = !on && ghost[beat] === degree;
      const pitch = notePlace(degree);
      const cls = `bd-hole${on ? ' is-on' : ''}${hinted ? ' is-ghost' : ''}`;
      holes.push(
        `<button class="${cls}" type="button" data-beat="${beat}" data-degree="${degree}" aria-label="${esc(pitch.name)} ${pitch.octave}, beat ${beat + 1}" aria-pressed="${on ? 'true' : 'false'}"><i></i></button>`,
      );
    }
  }
  return `<div class="bd-board" style="--beats:${notes.length}" data-beats="${notes.length}">${holes.join('')}</div>`;
}

function dock(state) {
  const length = LENGTH[state.beats] || LENGTH[8];
  const copy = state.tune
    ? `<button class="bd-tool bd-copy" type="button" aria-label="Copy the tune">${COPY}</button>`
    : '';
  return `
    <div class="bd-dock">
      <button class="bd-tool bd-length" type="button" aria-label="Song length" data-beats="${state.beats}">${length}</button>
      ${copy}
      <button class="bd-tool bd-learn" type="button" aria-label="Learn a tune">${LEARN}</button>
      <button class="bd-tool bd-book" type="button" aria-label="Songbook">${BOOK}</button>
      <button class="bd-tool bd-band" type="button" aria-label="Band">${PEOPLE}</button>
      <button class="bd-tool bd-go" type="button" aria-label="Play">${PLAY}</button>
    </div>
  `;
}

function band(state) {
  const cards = PLAYERS.map((player) => {
    const on = state.band.includes(player.id);
    const cast = CAST[player.id];
    return `
      <div class="bd-card${on ? ' is-in' : ''}${cast.grownUp ? ' is-grown' : ''}" data-player="${player.id}">
        <button class="bd-join" type="button" data-player="${player.id}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(cast.name)}, ${esc(player.label)}">
          <span class="bd-person">${personSvg(player.id)}</span>
          <span class="bd-who">${esc(cast.name)}</span>
        </button>
        <button class="bd-instrument" type="button" data-player="${player.id}" data-instrument="${player.instrument}" aria-label="${esc(player.label)}">
          ${instrumentSvg(player.instrument)}
        </button>
      </div>
    `;
  }).join('');
  const drums = state.band.includes('luke') ? `
    <div class="bd-patterns">
      ${DRUM_PATTERNS.map((pattern) => `
        <button class="bd-pattern${pattern.id === state.drum ? ' is-on' : ''}" type="button" data-drum="${pattern.id}" aria-label="Drum pattern" aria-pressed="${pattern.id === state.drum ? 'true' : 'false'}">
          ${patternSvg(pattern.hits)}
        </button>
      `).join('')}
    </div>
  ` : '';
  return `<div class="bd-players">${cards}</div>${drums}`;
}

function clampPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0.45;
  return Math.min(1, Math.max(0, n));
}

function conduct(state) {
  const playing = state.phase === 'playing';
  const events = bandParts(state.melody, state.beats, state.band, state.drum);
  const sounding = playing ? soundingAt(events, Math.max(0, state.beat)) : new Set();
  const players = state.band.map((id, index) => {
    const player = playerById(id);
    const live = sounding.has(id) ? ' is-live' : '';
    return `
      <div class="bd-player${live}${CAST[id]?.grownUp ? ' is-grown' : ''}" data-player="${id}" style="--sway:${index * 0.12}s">
        <span class="bd-person">${personSvg(id)}</span>
        <span class="bd-mini">${instrumentSvg(player.instrument)}</span>
      </div>
    `;
  }).join('');
  const beadY = clampPercent(state.dynamics).toFixed(3);
  const pulse = (60 / (state.tempo || 80)).toFixed(3);
  return `
    <div class="bd-conduct" style="--pulse:${pulse}s">
      <div class="bd-stage">
        <div class="bd-stage-floor" aria-hidden="true"></div>
        ${players || '<div class="bd-stage-empty"></div>'}
      </div>
      ${staff(state)}
      <div class="bd-hands">
        <button class="bd-baton" type="button" aria-label="Tap the beat"${playing ? ' hidden' : ''}>
          <span class="bd-arm" style="--beat:${pulse}s">${BATON}</span>
        </button>
        <div class="bd-slide"${playing ? ' hidden' : ''}>
          <div class="bd-track" data-dynamics="${state.dynamics}">
            <span class="bd-bead" style="--y:${beadY}">${bead({ r: 18, id: 'band-bead', fill: PALETTE.ochre, label: 'Loudness' })}</span>
          </div>
          <span class="bd-loud" aria-hidden="true"></span>
          <span class="bd-soft" aria-hidden="true"></span>
        </div>
        <button class="bd-play" type="button" aria-label="${playing ? 'Rest' : 'Play'}">${playing ? STOP : PLAY}</button>
      </div>
    </div>
  `;
}

function songs(state) {
  const cards = state.songs.map((song) => `
    <button class="bd-song${state.replacing ? ' is-ready' : ''}" type="button" data-song="${esc(song.id)}" aria-label="Saved song">
      ${pictureSvg(song.picture)}
    </button>
  `).join('');
  const keep = !state.picking
    ? `<button class="bd-keep" type="button" aria-label="Keep this song">${BOOK}</button>`
    : '';
  const picker = state.picking ? `
    <div class="bd-pictures">
      ${PICTURES.map((id) => `<button class="bd-picture" type="button" data-picture="${id}" aria-label="Picture">${pictureSvg(id)}</button>`).join('')}
    </div>
  ` : '';
  return `<div class="bd-songs" data-count="${state.songs.length}" data-max="${MAX_SONGS}">${cards}${keep}</div>${picker}`;
}

function learn() {
  const cards = TUNES.map((tune) => `
    <button class="bd-tune" type="button" data-tune="${tune.id}" aria-label="${esc(tune.line)}">
      ${pictureSvg(tune.picture)}
    </button>
  `).join('');
  return `<div class="bd-tunes">${cards}</div>`;
}

function gate() {
  const dolls = ['daddy', 'mommy', 'audrey', 'mia', 'luke'].map((id) => `
    <span class="bd-doll${CAST[id]?.grownUp ? ' is-grown' : ''}${id === 'audrey' ? ' is-lead' : ''}">${personSvg(id)}</span>
  `).join('');
  return `
    <button class="bd-begin" type="button" aria-label="Begin">
      <span class="bd-room">
        <span class="bd-window" aria-hidden="true"></span>
        <span class="bd-cast">${dolls}</span>
        <span class="bd-lead-instrument" aria-hidden="true">${instrumentSvg('marimba')}</span>
        <span class="bd-rug" aria-hidden="true"></span>
      </span>
    </button>
    <p class="bd-credit">${VOICE_CREDIT}</p>
  `;
}

export function markup(state) {
  const showBack = state.view !== 'gate' && state.view !== 'compose';
  const playing = state.view === 'play' && state.phase === 'playing';
  let body = '';
  if (state.view === 'gate') body = gate();
  else if (state.view === 'compose') {
    body = `
      <div class="bd-compose">
        <div class="bd-sheet">
          ${pegboard(state)}
          ${staff(state)}
        </div>
        ${dock(state)}
      </div>
    `;
  } else if (state.view === 'band') body = band(state);
  else if (state.view === 'play') body = conduct(state);
  else if (state.view === 'songs') body = songs(state);
  else if (state.view === 'learn') body = learn();

  return `
    <section class="screen bd${playing ? ' is-playing' : ''}" data-game="band-room" data-view="${esc(state.view)}" data-phase="${esc(state.phase || 'ready')}" aria-label="Band Room">
      <header class="bd-bar">
        <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
        <button class="bd-icon bd-back" type="button" aria-label="Back"${showBack ? '' : ' hidden'}>${BACK}</button>
        <div class="bd-titles">
          <h1 class="bd-title">Band Room</h1>
          <p class="bd-line">${esc(state.line || '')}</p>
        </div>
        <button class="bd-icon bd-speak" type="button" aria-label="Read aloud">${SPEAKER}</button>
      </header>
      <div class="bd-body">${body}</div>
    </section>
  `;
}
