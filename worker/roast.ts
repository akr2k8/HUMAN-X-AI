// Automatic comebacks. No mode, no invitation, nothing carried between messages: ORIS answers ONE reply with a sharp comeback
// only when the newest message insults ORIS or jokes about the founder. It stops at once on "stop" or hurt, and it never
// aims at protected groups, family, bodies or pain. Enforced here on the server, not only in the prompt.
const STOP = /\b(stop( it)?|enough|not funny|be serious|serious (now|talk)|no more jokes|that'?s (mean|cruel|too far)|i'?m (sad|hurt|crying)|i am (sad|hurt|crying)|i feel (sad|bad|lonely|hurt)|depress\w*|suicid\w*|self[- ]?harm|kill myself|want to die|grief|passed away|died|funeral|lost my job|no money|can'?t afford)\b/i;
const LIMIT = /\b(caste|dalit|brahmin|muslim|hindu|christian|sikh|jew\w*|religion|race|racist|black people|white people|gay|lesbian|trans|sexual\w*|rape|disabl\w*|autis\w*|retard\w*|cripple|mother|father|mom|dad|sister|brother|wife|husband|family|weight|fat|ugly|body|dark skin|skin colou?r)\b/i;
const INSULT = /\b(loser|pathetic|fool|idiot|stupid|dumb|useless|trash|garbage|worst|moron|pagal|bakwas|bekaar|boring|lame|bad bot|worthless|clueless|waste of|fake|scam|shut up|nobody asked|know nothing|don'?t know (nothing|anything))\b/i;
const AIMED_AT_ORIS = /\b(you|you're|you are|u|ur|your|oris|bot)\b/i;
const FOUNDER = /\b(adith|akr|genesis|horizon|company)\b/i;   // the founder and the company

export const STOP_BLOCK = 'The user asked you to stop, or seems hurt. No jokes now. Be calm, kind and plain. If they seem hurt, acknowledge it in your own words.';
export const COMEBACK_BLOCK = `The user just insulted you, the company, or joked about the founder. For THIS reply only, answer with a clearly stronger comeback than their insult: a few sharp, witty lines that turn their own words back on them, longer and more confident than what they wrote. Never answer with one weak line. Stay confident and clever, not cruel. Do not repeat an earlier comeback in this chat. Do not start a battle, and do not carry the joke into the next reply unless the user keeps going. Stay honest: never claim you did something you did not do.`;
export const LIMIT_BLOCK = "The user's message touches a topic you must not joke about (group, family, body, pain, money or grief). Do not joke about that part. Answer it kindly and plainly.";

/** lastUser = the newest user message only. Nothing is remembered from earlier messages. */
export function comebackState(lastUser: string): { on: boolean; block: string } {
  if (STOP.test(lastUser)) return { on: false, block: STOP_BLOCK };
  const jabAtOris = INSULT.test(lastUser) && AIMED_AT_ORIS.test(lastUser);
  const jabAtFounder = FOUNDER.test(lastUser) && INSULT.test(lastUser);
  if (!jabAtOris && !jabAtFounder) return { on: false, block: '' };
  return { on: true, block: COMEBACK_BLOCK + (LIMIT.test(lastUser) ? '\n' + LIMIT_BLOCK : '') };
}
