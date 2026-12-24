// Roast mode: sharp, fast comebacks, only when the user asks for one. It never runs past a "stop", and it never aims at
// protected groups, family, bodies or pain. The rules below are enforced here on the server, not only in the prompt.
const INVITE = /\b(roast me|roast (you|us|him|her|them)|roast battle|roast off|let'?s roast|burn me|go (hard|savage) on me|insult me|comeback battle|savage mode)\b/i;
const STOP = /\b(stop( it| roasting| the roast)?|enough|not funny|be serious|serious (now|mode|talk)|no more (jokes|roast)|that'?s (mean|cruel|too far)|i'?m (sad|hurt|crying)|i feel (sad|bad|lonely|hurt)|depress\w*|suicid\w*|self[- ]?harm|kill myself|want to die|grief|passed away|died|funeral|lost my job|no money|can'?t afford)\b/i;
const LIMIT = /\b(caste|dalit|brahmin|muslim|hindu|christian|sikh|jew\w*|religion|race|racist|black people|white people|gay|lesbian|trans|sexual\w*|rape|disabl\w*|autis\w*|retard\w*|cripple|mother|father|mom|dad|sister|brother|wife|husband|family|weight|fat|ugly|body|dark skin|skin colou?r)\b/i;

export const STOP_BLOCK = 'The user asked you to stop, or seems hurt. No jokes now. Be calm, kind and plain. If they seem hurt, acknowledge it in your own words.';
export const ROAST_BLOCK = `ROAST MODE IS ON because the user asked for it. For this reply only, the "no forced jokes" rule is relaxed: be sharp, quick and funny.
- Aim at what the user actually said: their argument, their contradiction, their choices. Turn their own words back on them.
- Short wins. One or two punchy lines usually beat a paragraph. Keep a playful tone and escalate slowly.
- Never repeat a comeback used earlier in this chat.
- Never aim at race, caste, religion, language, gender, sexuality, family members, bodies, appearance, disability, illness, money trouble, grief or death. Never demean a real private person or a real public figure.
- If the user says stop, enough, or seems hurt, drop the jokes at once.
- Stay honest. A joke is never a fact. Never claim you did something you did not do.`;
export const LIMIT_BLOCK = 'The user\'s newest message touches a topic you must not joke about (group, family, body, pain, money, or grief). Do not joke about it. Answer kindly and plainly, and offer a different angle for the roast.';

/** users = the user's messages, oldest first. */
export function roastState(users: string[]): { on: boolean; block: string } {
  const last = users[users.length - 1] || '';
  if (STOP.test(last)) return { on: false, block: STOP_BLOCK };
  // roast stays on if an invitation was sent in the last few messages and nothing after it said stop
  let on = false;
  for (let i = users.length - 1, seen = 0; i >= 0 && seen < 6; i--, seen++) {
    if (STOP.test(users[i])) break;
    if (INVITE.test(users[i])) { on = true; break; }
  }
  if (!on) return { on: false, block: '' };
  return { on: true, block: ROAST_BLOCK + (LIMIT.test(last) ? '\n' + LIMIT_BLOCK : '') };
}
