// Message size rules. MAX_MESSAGE_CHARS must match src/chat/api.ts and the database (messages.content <= 20000).
export const MAX_MESSAGE_CHARS = 20000;
// Total characters of conversation we send to the AI. The newest message is always kept whole; older turns are dropped (oldest first) when over budget.
export const HISTORY_BUDGET_CHARS = 48000;

export function fitHistory<T extends { content: string }>(turns: T[]): T[] {
  const out: T[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const n = turns[i].content.length;
    if (i < turns.length - 1 && used + n > HISTORY_BUDGET_CHARS) break;   // never cut the newest message
    out.unshift(turns[i]); used += n;
  }
  return out;
}
