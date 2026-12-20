// ONE list of what ALLY's digital body can really do today. The website (src/chat/anim.ts), her instructions (worker/prompt.ts)
// and the tests all read this list, so the words ALLY says and the moves she can play never drift apart.
// The clip files live in public/models/ally/anim/<clip>.glb. Add a move here ONLY after its animation file exists.
export interface BodyAction { tag: string; clip: string | null; hold?: number; sleep?: boolean; when: string }

export const BODY_ACTIONS: BodyAction[] = [
  { tag: 'happy', clip: 'happy', hold: 4000, when: 'good news, thanks, a compliment' },
  { tag: 'wave', clip: 'wave', when: 'the user greets you, or asks you to wave' },
  { tag: 'goodbye', clip: 'wave2', when: 'the user says bye' },
  { tag: 'thumbsup', clip: 'thumbsup', when: 'agreeing, confirming, well done' },
  { tag: 'salute', clip: 'salute', when: 'a serious or formal task, or asked to salute' },
  { tag: 'sad', clip: 'sad2', hold: 5000, when: 'sorry, bad news, the user is sad' },
  { tag: 'dance', clip: 'dance', when: 'celebrating, or asked to dance' },
  { tag: 'jump', clip: 'jump', when: 'surprise, big excitement, or asked to jump' },
  { tag: 'kick', clip: 'kick', when: 'asked to kick' },
  { tag: 'throw', clip: 'throw', when: 'asked to throw or toss' },
  { tag: 'no', clip: 'dismiss', when: 'politely refusing, or asked to go away' },
  { tag: 'think', clip: 'thinking', hold: 3500, when: 'a hard or uncertain question' },
  { tag: 'lie', clip: 'lieDown', sleep: true, when: 'asked to lie down' },
  { tag: 'sleep', clip: 'sleep', sleep: true, when: 'asked to sleep, or good night' },
  { tag: 'none', clip: null, when: 'everything else (use this most of the time)' },
];

/** Things the user may ask for that ALLY's body cannot do yet (no animation exists). She must say so honestly. */
export const NOT_YET = ['walking', 'sitting', 'looking around', 'going to bed', 'any other move not listed above'];
