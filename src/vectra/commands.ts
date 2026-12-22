// Text command -> action table for the VECTRA demo. A fixed table, not an AI.
// "view" commands move the camera and work now. "clip" commands play a named animation
// from the GLB and only work after the model has been rigged and animated.
export type Action =
  | { type: 'view'; view: 'front' | 'side' | 'rear' | 'reset' | 'zoomIn' | 'zoomOut' | 'spin' | 'stop' }
  | { type: 'clip'; clip: string; label: string };

type Rule = { words: RegExp; action: Action };

export const RULES: Rule[] = [
  { words: /\b(front|face me|look at me)\b/, action: { type: 'view', view: 'front' } },
  { words: /\b(side|profile)\b/, action: { type: 'view', view: 'side' } },
  { words: /\b(rear|back|behind)\b/, action: { type: 'view', view: 'rear' } },
  { words: /\b(zoom in|closer|closeup|close up)\b/, action: { type: 'view', view: 'zoomIn' } },
  { words: /\b(zoom out|farther|further|away)\b/, action: { type: 'view', view: 'zoomOut' } },
  { words: /\b(spin|rotate|turn around|show all sides)\b/, action: { type: 'view', view: 'spin' } },
  { words: /\b(stop|hold|freeze)\b/, action: { type: 'view', view: 'stop' } },
  { words: /\b(reset|stand|idle|default|attention)\b/, action: { type: 'view', view: 'reset' } },
  { words: /\b(wave|waving)\b/, action: { type: 'clip', clip: 'wave', label: 'wave' } },
  { words: /\b(greet|greeting|hello|hi)\b/, action: { type: 'clip', clip: 'greeting', label: 'greeting' } },
  { words: /\b(raise|hand up|hand raise|lift)\b/, action: { type: 'clip', clip: 'hand_raise', label: 'hand raise' } },
  { words: /\b(point|pointing)\b/, action: { type: 'clip', clip: 'pointing', label: 'pointing' } },
  { words: /\b(look left|look right|head|look around)\b/, action: { type: 'clip', clip: 'head', label: 'head movement' } },
  { words: /\b(work|working)\b/, action: { type: 'clip', clip: 'working', label: 'working' } },
];

export function parse(input: string): Action | null {
  const t = input.toLowerCase().replace(/^vectra[,:\s]*/, '').trim();
  for (const r of RULES) if (r.words.test(t)) return r.action;
  return null;
}

export const EXAMPLES = ['front view', 'side view', 'rear view', 'zoom in', 'spin', 'wave', 'raise your hand', 'reset'];
