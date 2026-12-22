import { createVoice } from '../../sound.js';

/**
 * Band Room's voice: the shared computer voice, with the room's host as narrator.
 * Call speak() inside the tap that asked for the line. A newer line or cancel()
 * stops the one before. speak() never rejects.
 */
export function createSpeech(audio = null) {
  const voice = createVoice({ audio, game: 'band-room' });
  return {
    speak: (text, who = 'narrator') => voice.speak(text, { who }),
    prepare: (texts) => voice.prepare(texts || []),
    cancel: () => voice.cancel(),
    destroy: () => voice.destroy(),
  };
}
