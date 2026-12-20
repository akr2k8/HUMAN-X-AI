// Picks which AI answers. Small talk -> the small, cheap model. Questions that need real thinking -> the bigger model.
// (The bigger model uses about 6x more of the free daily allowance, so it is only used when it matters.)
export function isHard(text: string, turns = 1): boolean {
  const t = text.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length;
  if (words <= 3 && !/[0-9]/.test(t) && !/\b(continue|go on)\b/.test(t)) return false;                 // "hi", "thanks", "who are you"
  if (words >= 22) return true;                                      // long, detailed requests
  if ((t.match(/\?/g) || []).length >= 2 || /\n\s*\d+[.)]/.test(text)) return true;  // several questions / numbered list
  if (/[0-9]\s*[-+*/x×=%]\s*[0-9]|\b(budget|rupees|rs\.?|₹|\$|total|calculate|solve|equation|probability|average|percent)\b/.test(t) && /[0-9]/.test(t)) return true;
  return /\b(continue|go on|keep going|explain|why|how (does|do|can|would|is|are)|compare|difference between|pros and cons|analy[sz]e|plan|strategy|design|debug|bug|error|code|function|algorithm|essay|summari[sz]e|prove|reason|is it true|contradict|should i|what if|step by step|write (a|an|me)|story|poem|i feel|i'm (sad|stressed|anxious|scared|lonely|depressed)|i am (sad|stressed|anxious|scared|lonely|depressed)|worried|anxious|stressed|depress\w*)\b/.test(t);
}
