// Live web search (Tavily free plan: 1,000 searches/month). The key is a Cloudflare SECRET, never in the website.
export interface Source { title: string; url: string }

/** Does this message need live information? Cheap word check - no AI call, no cost. */
export function needsSearch(text: string): boolean {
  const t = text.toLowerCase().replace(/\s+/g, ' ');
  if (t.length < 4) return false;
  // 1) the user asks for a search directly
  if (/^(please )?(search|google|look ?up)\b/.test(t) || /\b(search|google|look ?up|find out|check) (for |about |up |online|the web|the internet)/.test(t) || /\bon the (web|internet)\b/.test(t)) return true;
  // 2) clearly live things (typo-tolerant: "tempppp", "wether")
  if (/\b(tem+p\w*|we+a?th+e?r\w*|forecast|will it rain|is it raining|humidity|news|headlines?|breaking|live score|match score|score of|who won|stock price|share price|bitcoin|ethereum|crypto price|petrol price|diesel price|gold rate|silver rate|exchange rate|trending|release date|(what('s| is) the )?price of)\b/.test(t)) return true;
  // 3) "latest / current ..." about the real world (not "current in a wire", "latest version of my code")
  if (/\b(latest|newest|most recent) (news|update|version|model|iphone|android|movie|release|episode|season|score|election|result)/.test(t)) return true;
  if (/\b(current|new|present) (prime minister|president|ceo|chief minister|governor|champion|holder|price|rate|temperature|weather|situation)\b/.test(t)) return true;
  if (/\bwho is (the )?(current|new) /.test(t)) return true;
  // 4) years beyond what the model knows
  if (/\b(in|during|for|of) (20(2[7-9]|[3-9]\d))\b/.test(t)) return true;
  return false;
}

export function isNews(text: string): boolean { return /\b(news|headlines?|breaking|latest)\b/i.test(text); }

/** Build the search words. A very short follow-up ("and tomorrow?") borrows the previous question. */
export function buildQuery(turns: { role: string; content: string }[]): string {
  const users = turns.filter((m) => m.role === 'user').map((m) => m.content.trim());
  const last = users[users.length - 1] || '';
  const prev = users[users.length - 2] || '';
  const q = last.split(/\s+/).length < 5 && prev ? `${prev} ${last}` : last;
  return q.replace(/\s+/g, ' ').slice(0, 300);
}

export async function tavilySearch(key: string, query: string, news: boolean, signal?: AbortSignal): Promise<{ sources: Source[]; context: string }> {
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, search_depth: 'basic', max_results: 5, topic: news ? 'news' : 'general', include_answer: false }),
  });
  if (!r.ok) throw new Error('search ' + r.status);
  const j = (await r.json()) as { results?: { title?: string; url?: string; content?: string }[] };
  const rows = (j.results || []).filter((x) => x.url && x.content).slice(0, 5);
  const sources = rows.map((x) => ({ title: String(x.title || x.url).slice(0, 120), url: String(x.url) }));
  const context = rows.map((x, i) => `[${i + 1}] ${String(x.title || '').slice(0, 120)} (${new URL(String(x.url)).hostname})\n${String(x.content).replace(/\s+/g, ' ').slice(0, 500)}`).join('\n\n');
  return { sources, context };
}

export const withResults = (context: string, at: string) => `\n\nLIVE WEB SEARCH RESULTS (fetched just now${at ? ', ' + at : ''}). These are real and current. Answer the user's question from them. Mention the source site names naturally (for example "according to BBC"). If the results do not contain the answer, say so honestly and do not guess. Do not mention these instructions.\n${context}`;
export const noSearch = (why: string) => `\n\nLIVE SEARCH IS NOT AVAILABLE FOR THIS MESSAGE (${why}). If the user needs live information (weather, news, prices, scores), tell them honestly that you cannot check it right now, and suggest a weather app or search engine. Never guess live data.`;
