// Picks which AI answers. Small talk -> the small, cheap model. Questions that need real thinking -> the bigger model.
// (The bigger model uses about 6x more of the free daily allowance, so it is only used when it matters.)
// Tested on a fixed list: tests/route.test.ts.
const THINK = /\b(continue|go on|keep going|explain|why|how (does|do|can|would|is|are)|compare|difference between|pros and cons|analy[sz]e|plan|strategy|design|debug|bug|error|code|function|algorithm|essay|summari[sz]e|prove|reason|is it true|contradict|should i|what if|step by step|write (a|an|me)|story|poem|i feel|i'm (sad|stressed|anxious|scared|lonely|depressed)|i am (sad|stressed|anxious|scared|lonely|depressed)|worried|anxious|stressed|depress\w*|describe|tell me about|probability)\b/;

export function isHard(text: string, turns = 1): boolean {
  const t = text.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length;
  if (words <= 3 && !/[0-9]/.test(t) && !THINK.test(t)) return false;   // "hi", "thanks", "who are you", "define mitochondria"
  if (words >= 22) return true;                                          // long, detailed requests
  const numbered = (text.match(/(^|\s)\d+[.)]\s/g) || []).length;
  if ((t.match(/\?/g) || []).length >= 2 || /\n\s*\d+[.)]/.test(text) || numbered >= 2) return true;   // several questions / numbered list
  if (/[0-9]/.test(t) && (/[0-9]\s*[-+*/x×=]\s*[0-9]|\d+\s*%|\b(budget|rupees|rs\.?|₹|\$|total|calculate|solve|equation|average|percent|prime|root|convert)\b/.test(t))) return true;
  return THINK.test(t);
}
