import { createVoice } from '../../sound.js';

/** Words the voice model gets wrong, respelled for it only (never on screen). */
export const RESPELL = { ostinato: 'ostin-ah-toe', tutti: 'too-tee', 'ta-a': 'tah-ah', 'ti-ti': 'tee-tee', Wren: 'Ren', taa: 'tah-ah', titi: 'tee-tee' };

/**
 * Band Room's voice: the shared computer voice, with the room's host as narrator.
 * Call speak() inside the tap that asked for the line. A newer line or cancel()
 * stops the one before. speak() never rejects.
 */
export function createSpeech(audio = null) {
  const voice = createVoice({ audio, game: 'band-room' });
  return {
    speak: (text, who = 'narrator') => voice.speak(text, { who, respell: RESPELL }),
    prepare: (texts) => voice.prepare((texts || []).map((t) => (typeof t === 'string' ? { text: t, respell: RESPELL } : { respell: RESPELL, ...t }))),
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
  };
}
