// Turns what the user types into an ALLY animation. Runs on the phone, costs nothing, no AI call.
/** soft = chosen by ALLY's reply tag (not asked for by the user): it never wakes her up while she is lying down or sleeping. */
export type Gesture = { clip: string; hold?: number; sleep?: boolean; soft?: boolean };

const RULES: [RegExp, Gesture][] = [
  [/\b(wake up|get up|wake)\b/, { clip: 'wake' }],
  [/\b(go to sleep|sleep|good ?night|take a nap|nap)\b/, { clip: 'sleep', sleep: true }],
  [/\b(lie down|lay down|lying down)\b/, { clip: 'lieDown', sleep: true }],
  [/\b(jump|hop)\b/, { clip: 'jump' }],
  [/\b(dance|boogie|groove)\b/, { clip: 'dance' }],
  [/\b(salute)\b/, { clip: 'salute' }],
  [/\b(thumbs? up|good job|well done|great job|nice work)\b/, { clip: 'thumbsup' }],
  [/\b(wave|say hi|say hello|wave at me)\b/, { clip: 'wave' }],
  [/\b(kick)\b/, { clip: 'kick' }],
  [/\b(throw|toss)\b/, { clip: 'throw' }],
  [/\b(go away|dismiss|leave me alone)\b/, { clip: 'dismiss' }],
  // feelings in the user's message
  [/\b(i am|i'm|im|i feel|feeling) (so |very |really )?(sad|down|lonely|depressed|upset|hurt)\b|\bi (lost|failed)\b|\bi'?m crying\b/, { clip: 'sad2', hold: 6000 }],
  [/\b(thank you|thanks|you are (great|awesome|amazing|the best|cute)|i love you|love you|you're (great|awesome|amazing|the best|cute))\b/, { clip: 'happy', hold: 5000 }],
];

/** Only short, command-like or feeling messages count, so long questions don't trigger moves by accident. */
export function detectGesture(text: string): Gesture | null {
  const t = text.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || t.split(' ').length > 14) return null;
  for (const [re, g] of RULES) if (re.test(t)) return g;
  return null;
}

export const GESTURE_EVENT = 'ally-gesture';
export const doGesture = (g: Gesture | 'release') => window.dispatchEvent(new CustomEvent(GESTURE_EVENT, { detail: g }));
