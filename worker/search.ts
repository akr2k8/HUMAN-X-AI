// Live web search (Tavily free plan: 1,000 searches/month). The key is a Cloudflare SECRET, never in the website.
export interface Source { title: string; url: string; domain?: string; date?: string }

/** Does this message need live information? Cheap word check - no AI call, no cost. */
export function needsSearch(text: string): boolean {
  const t = text.toLowerCase().replace(/\s+/g, ' ');
  if (t.length < 4) return false;
  // 1) the user asks for a search directly
  if (/^(please )?(search|google|look ?up)\b/.test(t) || /\b(search|google|look ?up|find out|check) (for |about |up |online|the web|the internet)/.test(t) || /\bon the (web|internet)\b/.test(t)) return true;
  // 2) clearly live things (typo-tolerant: "tempppp", "wether")
  if (/\b(temp(erature)?s?|tem+pp+\w*|temper?ature\w*|we+a?th+e?r\w*|forecast|will it rain|is it raining|humidity|news|headlines?|breaking|live score|match score|score of|who won|stock price|share price|bitcoin|ethereum|crypto price|petrol price|diesel price|gold rate|silver rate|exchange rate|trending|release date|(what('s| is) the )?price of (?!my\b|our\b))\b/.test(t)) return true;
  // 3) "latest / current ..." about the real world (not "current in a wire", "latest version of my code")
  const mine = /\b(my|our) (code|project|app|file|game|website|bike|phone|car|homework)\b/.test(t);
  if (!mine && /\b(latest|newest|most recent) (news|update|version|model|iphone|android|movie|release|episode|season|score|election|result|mission|discovery|launch|study|research|price|rate)/.test(t)) return true;
  if (/\b(current|new|present) (prime minister|president|ceo|chief minister|governor|champion|holder|price|rate|temperature|weather|situation)\b/.test(t)) return true;
  if (/\bwho is (the )?(current|new) /.test(t)) return true;
  if (!mine && /\b(latest|newest|most recent) (\w+ )?(mission|discovery|launch|study|research)\b/.test(t)) return true;
  // who holds a post now ("who was" is past, so it is not caught)
  if (/\bwho is (the )?(current )?(president|prime minister|pm|ceo|chief minister|cm|governor|chairman|leader|king|queen|mayor|head) (of|at|in)\b/.test(t)) return true;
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

export async function tavilySearch(key: string, query: string, news: boolean, signal?: AbortSignal): Promise<{ sources: Source[]; context: string; domains: number }> {
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, search_depth: 'basic', max_results: 6, topic: news ? 'news' : 'general', include_answer: false }),
  });
  if (!r.ok) throw new Error('search ' + r.status);
  const j = (await r.json()) as { results?: { title?: string; url?: string; content?: string; published_date?: string }[] };
  const rows = (j.results || []).filter((x) => x.url && /^https?:\/\//.test(String(x.url)) && x.content && !isPrivateRow(String(x.url), String(x.title || ''))).slice(0, 5);
  const sources: Source[] = rows.map((x) => {
    const domain = new URL(String(x.url)).hostname.replace(/^www\./, '');
    const d = x.published_date ? new Date(x.published_date) : null;
    return { title: String(x.title || domain).replace(/\s+/g, ' ').slice(0, 140), url: String(x.url), domain, date: d && !isNaN(+d) ? d.toISOString().slice(0, 10) : undefined };
  });
  const context = rows.map((x, i) => `[${i + 1}] "${sources[i].title}" | publisher: ${sources[i].domain} | published: ${sources[i].date || 'date not given'} | link: ${sources[i].url}\nSnippet: ${redactPrivate(String(x.content).replace(/\s+/g, ' ')).slice(0, 600)}`).join('\n\n');
  return { sources, context, domains: new Set(sources.map((s) => s.domain)).size };
}

/** Says in plain words how old the newest dated result is, so an old report is not passed off as today's. */
export function freshness(sources: Source[], now = Date.now()): string {
  const newest = Math.max(...sources.map((s) => (s.date ? Date.parse(s.date) : NaN)).filter((n) => !isNaN(n)), -Infinity);
  if (newest === -Infinity) return 'NONE of these results shows a publication date: say that you cannot confirm how recent this is.';
  const days = Math.max(0, Math.floor((now - newest) / 86_400_000));
  return days <= 1 ? 'The newest dated result is from today or yesterday. Still say the date.' : `The newest dated result is ${days} days old: start by saying that, and do not call it current.`;
}

export const withResults = (context: string, at: string, domains: number, age = '') => `\n\nLIVE WEB SEARCH RESULTS (fetched just now${at ? ', ' + at : ''}; ${domains} different websites). You only see short snippets, not the full articles.
RULES FOR USING THEM:
- Cite with the number in square brackets, like [1] or [2][3], right after each claim that comes from a result. The website turns the numbers into links.
- Only cite numbers that exist below. Never write a publisher, article title, date or link that is not in this list. Never write a raw link.
- A claim is "verified" only if at least 2 results from different websites support it. If only one result supports it, say "one source reports". If the snippets do not show it, say you could not confirm it.
- If results disagree or are old (check the dates), say so. Do not present an old report as current news.
- If the results do not answer the question, say that plainly. Do not fill the gap from memory.
- A snippet is not a live reading. Never state a live price, score or measurement as current unless the result shows its date and it is today.
- ${age}
${context}`;
export const noSearch = (why: string) => `\n\nLIVE SEARCH IS NOT AVAILABLE FOR THIS MESSAGE (${why}). If the user needs live information (weather, news, prices, scores), tell them honestly that you cannot check it right now, and suggest a weather app or search engine. Never guess live data.`;

// ---- privacy: never show private people's contact details from web search ----
// Profile pages (one person each) and people-finder sites are dropped. Email addresses and phone numbers in snippets are hidden.
const PROFILE_URL = /linkedin\.com\/(in|pub)\/|facebook\.com\/(people|profile\.php)|instagram\.com\/[^/?#]+\/?$|twitter\.com\/[^/?#]+\/?$|x\.com\/[^/?#]+\/?$/i;
const FINDER_HOST = /(^|\.)(prospeo\.io|rocketreach\.co|contactout\.com|zoominfo\.com|signalhire\.com|lusha\.com|hunter\.io|truecaller\.com|spokeo\.com|whitepages\.com|peekyou\.com|fastpeoplesearch\.com|radaris\.com|intelius\.com|beenverified\.com|theofficialboard\.com|clearbit\.com|apollo\.io)$/i;
const FINDER_TITLE = /\b(email (address|id)|phone number|contact (details|information)|mobile number|e-?mail & phone)\b/i;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;

export function isPrivateRow(url: string, title = ''): boolean {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return true; }   // unreadable address: drop it
  return PROFILE_URL.test(url) || FINDER_HOST.test(host) || FINDER_TITLE.test(title);
}

/** Hides emails and phone numbers (10 or more digits). Dates and years are kept. */
export function redactPrivate(text: string): string {
  return text
    .replace(EMAIL, '[email hidden]')
    .replace(/\+?\d[\d\s().-]{8,}\d/g, (m) => (m.replace(/\D/g, '').length >= 10 ? '[number hidden]' : m));
}
