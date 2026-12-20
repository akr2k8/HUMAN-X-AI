// ALLY starts every reply with a tiny tag like [a:happy]. The website hides it and plays that animation.
import type { Gesture } from './commands';

const MAP: Record<string, Gesture | null> = {
  happy: { clip: 'happy', hold: 4000 },
  wave: { clip: 'wave' },
  goodbye: { clip: 'wave2' },
  thumbsup: { clip: 'thumbsup' },
  salute: { clip: 'salute' },
  sad: { clip: 'sad2', hold: 5000 },
  dance: { clip: 'dance' },
  jump: { clip: 'jump' },
  no: { clip: 'dismiss' },
  think: { clip: 'thinking', hold: 3500 },
  none: null,
};
export const ANIM_TAGS = Object.keys(MAP);

/** Splits the streamed text into the clean reply and the animation. `pending` = the tag may still be arriving. */
export function parseAnim(raw: string): { clean: string; gesture: Gesture | null; found: boolean; pending: boolean } {
  const m = raw.match(/^\s*\[a:\s*([a-z0-9]+)\s*\]\s*/i);
  if (m) {
    const g = MAP[m[1].toLowerCase()];
    return { clean: raw.slice(m[0].length), gesture: g ?? null, found: true, pending: false };
  }
  // "[a:ha" – tag still arriving: show nothing yet
  if (/^\s*\[(a(:[a-z0-9 ]*)?)?$/i.test(raw) && raw.length < 24) return { clean: '', gesture: null, found: false, pending: true };
  return { clean: raw, gesture: null, found: false, pending: false };
}
