import { hits, trackDrag, SLOP } from '../../kit/touch.js';
import { bindPress, hushPointers } from '../../press.js';
import { LINES } from './lines.js';
import {
  PLAYERS,
  bandParts,
  copyTune,
  cycleBeats,
  dynamicsGain,
  placePeg,
  playerById,
  soundingAt,
  tempoFromTaps,
  tuneById,
} from './logic.js';
import { addSong, draftFromSong, loadSession, replaceSong, saveSession } from './save.js';
import { liftWood, pluck, previewInstrument, startSong, tick } from './sound.js';
import { createSpeech } from './speech.js';
import { markup, noteMarkup } from './view.js';

/**
 * The band room. `dev` is a shortcut from the dev server
 * (`compose`, `band`, `play`, `playing`, `songs`, `learn`, `gate`).
 * Production always passes null.
 */
export function mountGame(root, { audio, onHome, dev = null, speech = null } = {}) {
  const voice = speech || createSpeech(audio);
  const host = globalThis.window || globalThis;
  const reduceMotion = Boolean(host.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  const session = loadSession();
  let draft = session.draft;
  let songs = session.songs;
  let next = session.next;
  let view = 'gate';
  let phase = 'ready';
  let beat = -1;
  let shownBeat = -1;
  let line = LINES.gate;
  let picking = false;
  let replacing = false;
  let replaceId = null;
  let alive = true;
  let opened = false;
  let slideId = null;
  let taps = [];
  let stopSound = () => {};
  let stopPreview = () => {};
  let unbindSlide = () => {};

  voice.prepare(Object.values(LINES));

  function sessionNow() {
    return { draft, songs, next };
  }

  function persist() {
    saveSession(sessionNow());
  }

  function state() {
    return {
      view,
      phase,
      beat,
      line,
      picking,
      replacing,
      replaceId,
      melody: draft.melody,
      beats: draft.beats,
      tune: draft.tune,
      band: draft.band,
      drum: draft.drum,
      tempo: draft.tempo,
      dynamics: draft.dynamics,
      songs,
    };
  }

  function unlock() {
    audio?.unlockFromGesture?.();
  }

  function quiet() {
    stopSound();
    stopSound = () => {};
    stopPreview();
    stopPreview = () => {};
  }

  function render() {
    if (!alive) return;
    unbindSlide();
    unbindSlide = () => {};
    slideId = null;
    shownBeat = -1;
    root.innerHTML = markup(state());
    bind();
  }

  function show(nextView, nextLine, speak) {
    quiet();
    phase = 'ready';
    beat = -1;
    shownBeat = -1;
    picking = false;
    replacing = false;
    replaceId = null;
    view = nextView;
    line = nextLine;
    if (speak) voice.speak(line);
    opened = true;
    render();
  }

  function orderBand(ids) {
    const chosen = new Set(ids);
    return PLAYERS.map((player) => player.id).filter((id) => chosen.has(id));
  }

  function paintBeat(n) {
    const screen = root.querySelector?.('.bd');
    if (!screen || !alive) return;
    beat = n;
    shownBeat = n;
    const events = bandParts(draft.melody, draft.beats, draft.band, draft.drum);
    const who = soundingAt(events, n);
    screen.querySelectorAll('.bd-note').forEach((el) => {
      el.classList.toggle('is-now', Number(el.dataset.beat) === n);
    });
    const head = screen.querySelector('.bd-playhead');
    if (head) {
      head.dataset.beat = String(n);
      if (reduceMotion) head.style.transform = `translate3d(${n * 100}%, 0, 0)`;
    }
    screen.querySelectorAll('.bd-player').forEach((el) => {
      el.classList.toggle('is-live', who.has(el.dataset.player));
    });
  }

  function paintPlace(place) {
    if (reduceMotion) return;
    const head = root.querySelector?.('.bd-playhead');
    if (!head) return;
    head.style.transform = `translate3d(${(place * 100).toFixed(3)}%, 0, 0)`;
    const n = Math.floor(place);
    if (n !== shownBeat && n >= 0) paintBeat(n);
  }

  function beginPlay() {
    quiet();
    phase = 'playing';
    beat = 0;
    shownBeat = -1;
    line = LINES.playing;
    render();
    const events = bandParts(draft.melody, draft.beats, draft.band, draft.drum);
    stopSound = startSong(audio, {
      events,
      beats: draft.beats,
      tempo: draft.tempo,
      gain: dynamicsGain(draft.dynamics),
      onBeat(n) {
        if (!alive || phase !== 'playing') return;
        if (reduceMotion) paintBeat(n);
      },
      onProgress(place) {
        if (!alive || phase !== 'playing') return;
        paintPlace(place);
      },
      onDone() {
        if (!alive || phase !== 'playing') return;
        phase = 'ready';
        beat = -1;
        shownBeat = -1;
        line = LINES.rest;
        stopSound = () => {};
        render();
      },
    }) || (() => {});
  }

  function moveTo(clientY, track) {
    const rect = track?.getBoundingClientRect?.();
    if (!rect || !rect.height) return;
    const y = ((clientY ?? 0) - rect.top) / rect.height;
    const dynamics = Math.min(1, Math.max(0, y));
    draft = { ...draft, dynamics };
    const beadEl = track.querySelector('.bd-bead');
    if (beadEl) beadEl.style.setProperty('--y', String(dynamics));
    track.dataset.dynamics = String(dynamics);
  }

  function onPointerMove(event) {
    if (event.pointerId !== slideId) return;
    const track = root.querySelector?.('.bd-track');
    if (track) moveTo(event.clientY, track);
  }

  function onPointerEnd(event) {
    if (event.pointerId !== slideId) return;
    slideId = null;
    persist();
  }

  function paintColumn(at, placed) {
    const board = root.querySelector?.('.bd-board');
    const body = root.querySelector?.('.bd-staff-body');
    if (!board || !body) {
      render();
      return;
    }
    board.querySelectorAll('.bd-hole').forEach((cell) => {
      if (Number(cell.dataset.beat) !== at) return;
      const on = Number(cell.dataset.degree) === placed;
      cell.classList.toggle('is-on', on);
      cell.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    body.querySelectorAll('.bd-note').forEach((el) => el.remove());
    const holder = document.createElement('div');
    holder.innerHTML = noteMarkup(state());
    while (holder.firstChild) body.appendChild(holder.firstChild);
  }

  function pressHole(hole) {
    if (!hole) return;
    unlock();
    const at = Number(hole.dataset.beat);
    const degree = Number(hole.dataset.degree);
    draft = { ...draft, melody: placePeg(draft.melody, at, degree) };
    const placed = draft.melody[at];
    if (placed == null) liftWood(audio);
    else pluck(audio, placed);
    persist();
    paintColumn(at, placed);
  }

  function nearestHole(board, x, y) {
    let best = null;
    let bestDist = Infinity;
    board.querySelectorAll('.bd-hole').forEach((hole) => {
      const rect = hole.getBoundingClientRect?.();
      if (!hits(rect, x, y, SLOP)) return;
      const cx = (rect.left + rect.right) / 2;
      const cy = (rect.top + rect.bottom) / 2;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < bestDist) {
        best = hole;
        bestDist = dist;
      }
    });
    return best;
  }

  function landPegs() {
    const board = root.querySelector?.('.bd-board');
    if (!board) return;
    board.classList.add('is-fresh');
    setTimeout(() => board.classList.remove('is-fresh'), 420);
  }

  function bind() {
    const screen = root.querySelector('.bd');
    if (!screen) return;
    screen.addEventListener('pointerdown', () => unlock(), { capture: true });

    bindPress(screen.querySelector('.home-btn'), () => {
      quiet();
      onHome?.();
    });
    const back = screen.querySelector('.bd-back');
    if (back && !back.hidden) {
      bindPress(back, () => show('compose', LINES.compose, true));
    }
    bindPress(screen.querySelector('.bd-speak'), () => voice.speak(line));

    const begin = screen.querySelector('.bd-begin');
    if (begin) {
      bindPress(begin, () => {
        unlock();
        audio?.ready?.();
        hushPointers(500);
        show('compose', LINES.compose, true);
      });
    }

    const board = screen.querySelector('.bd-board');
    if (board) {
      board.querySelectorAll('.bd-hole').forEach((hole) => {
        bindPress(hole, () => pressHole(hole));
      });
      board.addEventListener('pointerdown', (event) => {
        if (event.target?.closest?.('.bd-hole')) return;
        const x = event.clientX ?? 0;
        const y = event.clientY ?? 0;
        const hole = nearestHole(board, x, y);
        if (hole) pressHole(hole);
      });
    }

    const length = screen.querySelector('.bd-length');
    if (length) {
      bindPress(length, () => {
        draft = { ...draft, beats: cycleBeats(draft.beats) };
        line = LINES.longer;
        persist();
        voice.speak(line);
        render();
      });
    }

    const copy = screen.querySelector('.bd-copy');
    if (copy) {
      bindPress(copy, () => {
        draft = { ...draft, melody: copyTune(draft.melody, draft.tune) };
        line = LINES.copy;
        persist();
        voice.speak(line);
        render();
        landPegs();
      });
    }

    const learn = screen.querySelector('.bd-learn');
    if (learn) bindPress(learn, () => show('learn', LINES.learn, true));
    const book = screen.querySelector('.bd-book');
    if (book) bindPress(book, () => show('songs', LINES.songs, true));
    const bandBtn = screen.querySelector('.bd-tool.bd-band');
    if (bandBtn) bindPress(bandBtn, () => show('band', LINES.band, true));
    const go = screen.querySelector('.bd-go');
    if (go) {
      bindPress(go, () => {
        unlock();
        show('play', LINES.play, true);
      });
    }

    screen.querySelectorAll('.bd-tune').forEach((button) => {
      bindPress(button, () => {
        const id = button.dataset.tune;
        if (!tuneById(id)) return;
        draft = { ...draft, tune: id };
        line = LINES[id] || LINES.learn;
        persist();
        voice.speak(line);
        hushPointers(400);
        view = 'compose';
        phase = 'ready';
        beat = -1;
        render();
      });
    });

    screen.querySelectorAll('.bd-join').forEach((button) => {
      bindPress(button, () => {
        const id = button.dataset.player;
        const has = draft.band.includes(id);
        const bandIds = has ? draft.band.filter((player) => player !== id) : [...draft.band, id];
        draft = { ...draft, band: orderBand(bandIds) };
        persist();
        render();
      });
    });

    screen.querySelectorAll('.bd-instrument').forEach((button) => {
      bindPress(button, () => {
        unlock();
        const player = playerById(button.dataset.player);
        if (!player) return;
        voice.speak(LINES[player.instrument] || player.label, player.id);
        stopPreview();
        stopPreview = previewInstrument(audio, player.instrument) || (() => {});
      });
    });

    screen.querySelectorAll('.bd-pattern').forEach((button) => {
      bindPress(button, () => {
        draft = { ...draft, drum: button.dataset.drum };
        persist();
        render();
      });
    });

    const play = screen.querySelector('.bd-play');
    if (play) {
      bindPress(play, () => {
        unlock();
        if (phase === 'playing') {
          quiet();
          phase = 'ready';
          beat = -1;
          shownBeat = -1;
          line = LINES.rest;
          render();
          return;
        }
        beginPlay();
      });
    }

    const baton = screen.querySelector('.bd-baton');
    if (baton) {
      bindPress(baton, (event) => {
        unlock();
        const now = event?.timeStamp || host.performance?.now?.() || Date.now();
        taps = taps.filter((stamp) => now - stamp < 5000);
        taps.push(now);
        draft = { ...draft, tempo: tempoFromTaps(taps, draft.tempo) };
        const arm = root.querySelector?.('.bd-arm');
        if (arm) arm.style.setProperty('--beat', `${(60 / draft.tempo).toFixed(3)}s`);
        tick(audio);
        persist();
      }, { repeat: true });
    }

    const track = screen.querySelector('.bd-track');
    if (track) {
      unbindSlide = trackDrag(track, {
        slop: 0,
        onStart: (point) => {
          unlock();
          slideId = point.id;
          moveTo(point.y, track);
        },
        onMove: (point) => moveTo(point.y, track),
        onEnd: () => {
          slideId = null;
          persist();
        },
      });
    }

    const keep = screen.querySelector('.bd-keep');
    if (keep) {
      bindPress(keep, () => {
        if (songs.length >= 6) {
          replacing = true;
          picking = false;
          line = LINES.full;
          voice.speak(line);
          render();
          return;
        }
        picking = true;
        replacing = false;
        replaceId = null;
        line = LINES.pick;
        voice.speak(line);
        render();
      });
    }

    screen.querySelectorAll('.bd-song').forEach((button) => {
      bindPress(button, () => {
        const id = button.dataset.song;
        if (replacing) {
          replaceId = id;
          picking = true;
          line = LINES.pick;
          voice.speak(line);
          render();
          return;
        }
        const song = songs.find((item) => item.id === id);
        if (!song) return;
        draft = draftFromSong(song);
        persist();
        voice.speak(LINES.compose);
        view = 'compose';
        line = LINES.compose;
        phase = 'ready';
        beat = -1;
        picking = false;
        replacing = false;
        render();
      });
    });

    screen.querySelectorAll('.bd-picture').forEach((button) => {
      bindPress(button, () => {
        const picture = button.dataset.picture;
        const updated = replaceId
          ? replaceSong(sessionNow(), replaceId, picture)
          : addSong(sessionNow(), picture);
        songs = updated.songs;
        next = updated.next;
        picking = false;
        replacing = false;
        replaceId = null;
        line = LINES.saved;
        persist();
        voice.speak(LINES.saved);
        render();
      });
    });
  }

  function applyDev(name) {
    if (!name) return;
    const filled = ['compose', 'band', 'players', 'play', 'conduct', 'playing'];
    if (filled.includes(name)) {
      draft = {
        ...draft,
        melody: copyTune(draft.melody, 'star'),
        beats: 8,
        tune: null,
        band: ['audrey', 'daddy', 'mommy', 'mia', 'luke'],
        drum: name === 'playing' ? 'heart' : 'walk',
      };
    }
    if (name === 'compose') show('compose', LINES.compose, false);
    else if (name === 'band' || name === 'players') show('band', LINES.band, false);
    else if (name === 'play' || name === 'conduct') show('play', LINES.play, false);
    else if (name === 'playing') {
      view = 'play';
      phase = 'playing';
      beat = 3;
      line = LINES.playing;
      opened = true;
    } else if (name === 'songs' || name === 'book') show('songs', LINES.songs, false);
    else if (name === 'learn') show('learn', LINES.learn, false);
    else if (name === 'gate') show('gate', LINES.gate, false);
  }

  host.addEventListener?.('pointermove', onPointerMove);
  host.addEventListener?.('pointerup', onPointerEnd);
  host.addEventListener?.('pointercancel', onPointerEnd);

  applyDev(dev);
  if (!opened) render();

  return {
    destroy() {
      alive = false;
      quiet();
      unbindSlide();
      host.removeEventListener?.('pointermove', onPointerMove);
      host.removeEventListener?.('pointerup', onPointerEnd);
      host.removeEventListener?.('pointercancel', onPointerEnd);
      voice.destroy();
      if (root) root.innerHTML = '';
    },
  };
}
