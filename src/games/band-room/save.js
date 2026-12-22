import {
  BEAT_CHOICES,
  DRUM_PATTERNS,
  GAIN_DEFAULT,
  PLAYERS,
  STORE_BEATS,
  TEMPO_DEFAULT,
  clampDynamics,
  clampTempo,
  emptyMelody,
  normalizeMelody,
  patternById,
  shownBeats,
  tuneById,
} from './logic.js';

export const SAVE_KEY = 'sparkle-band-room';
export const MAX_SONGS = 6;

export const PICTURES = ['sun', 'moon', 'bird', 'leaf', 'house', 'boat', 'star', 'flower'];

const PLAYER_IDS = new Set(PLAYERS.map((player) => player.id));
const DRUM_IDS = new Set(DRUM_PATTERNS.map((pattern) => pattern.id));

export function freshDraft() {
  return {
    melody: emptyMelody(),
    beats: 8,
    band: ['audrey'],
    drum: 'heart',
    tempo: TEMPO_DEFAULT,
    dynamics: GAIN_DEFAULT,
    tune: null,
  };
}

export function freshSession() {
  return { draft: freshDraft(), songs: [], next: 1 };
}

function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function cleanBand(raw) {
  const ids = [];
  if (!Array.isArray(raw)) return ['audrey'];
  for (const id of raw) {
    if (PLAYER_IDS.has(id) && !ids.includes(id)) ids.push(id);
  }
  return PLAYERS.map((player) => player.id).filter((id) => ids.includes(id));
}

function cleanDraft(raw) {
  const data = plain(raw);
  if (!data) return freshDraft();
  const drum = DRUM_IDS.has(data.drum) ? data.drum : 'heart';
  return {
    melody: normalizeMelody(data.melody),
    beats: shownBeats(data.beats),
    band: cleanBand(data.band),
    drum,
    tempo: clampTempo(data.tempo),
    dynamics: clampDynamics(data.dynamics),
    tune: tuneById(data.tune) ? data.tune : null,
  };
}

function cleanSong(raw, fallbackId) {
  const data = plain(raw);
  if (!data || !PICTURES.includes(data.picture)) return null;
  if (!Array.isArray(data.melody)) return null;
  const id = typeof data.id === 'string' && data.id.length > 0 && data.id.length < 40
    ? data.id
    : fallbackId;
  const drum = patternById(data.drum) ? data.drum : 'heart';
  return {
    id,
    picture: data.picture,
    melody: normalizeMelody(data.melody),
    beats: shownBeats(data.beats),
    band: cleanBand(data.band),
    drum,
    tempo: clampTempo(data.tempo),
    dynamics: clampDynamics(data.dynamics),
  };
}

export function parseSave(raw) {
  const fresh = freshSession();
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return fresh;
    }
  }
  if (!plain(data)) return fresh;
  const songs = [];
  const used = new Set();
  if (Array.isArray(data.songs)) {
    for (const item of data.songs) {
      if (songs.length >= MAX_SONGS) break;
      const song = cleanSong(item, `song-${songs.length + 1}`);
      if (!song || used.has(song.id)) continue;
      used.add(song.id);
      songs.push(song);
    }
  }
  const nextRaw = Number(data.next);
  const next = Number.isInteger(nextRaw) && nextRaw > 0 && nextRaw < 100000 ? nextRaw : songs.length + 1;
  return {
    draft: cleanDraft(data.draft),
    songs,
    next: Math.max(next, 1),
  };
}

export function loadSession(store = globalThis.localStorage) {
  try {
    if (!store) return freshSession();
    return parseSave(store.getItem(SAVE_KEY));
  } catch {
    return freshSession();
  }
}

export function saveSession(session, store = globalThis.localStorage) {
  try {
    if (!store) return;
    const clean = parseSave(session);
    store.setItem(SAVE_KEY, JSON.stringify({
      draft: clean.draft,
      songs: clean.songs,
      next: clean.next,
    }));
  } catch {
    // A private browser can refuse the write. The song still plays this visit.
  }
}

function songFrom(draft, picture, id) {
  return {
    id,
    picture,
    melody: normalizeMelody(draft.melody),
    beats: shownBeats(draft.beats),
    band: cleanBand(draft.band),
    drum: patternById(draft.drum) ? draft.drum : 'heart',
    tempo: clampTempo(draft.tempo),
    dynamics: clampDynamics(draft.dynamics),
  };
}

/** Keep the song she is writing. A full book stays as it is until she picks a place. */
export function addSong(session, picture) {
  const current = parseSave(session);
  if (!PICTURES.includes(picture) || current.songs.length >= MAX_SONGS) return current;
  const id = `song-${current.next}`;
  return {
    ...current,
    next: current.next + 1,
    songs: [...current.songs, songFrom(current.draft, picture, id)],
  };
}

/** Put the song she is writing into a picture that is already in the book. */
export function replaceSong(session, id, picture) {
  const current = parseSave(session);
  if (!PICTURES.includes(picture)) return current;
  if (!current.songs.some((song) => song.id === id)) return current;
  return {
    ...current,
    songs: current.songs.map((song) => (
      song.id === id ? songFrom(current.draft, picture, id) : song
    )),
  };
}

export function draftFromSong(song) {
  const clean = cleanSong(song, 'song');
  if (!clean) return freshDraft();
  return {
    melody: clean.melody,
    beats: clean.beats,
    band: clean.band,
    drum: clean.drum,
    tempo: clean.tempo,
    dynamics: clean.dynamics,
    tune: null,
  };
}

export function songCount(session) {
  return parseSave(session).songs.length;
}

export function beatsFit(beats) {
  return BEAT_CHOICES.includes(beats) && beats <= STORE_BEATS;
}
