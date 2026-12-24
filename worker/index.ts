import { workersAI } from './providers/workersai';
import { CUT_MARK, type Msg, type Provider } from './providers/types';
import { ORIS_SYSTEM } from './prompt';
import { isHard } from './route';
import { cleanHistory, guardStream, isRiskyInput, trustBlock } from './trust';
import { MAX_MESSAGE_CHARS, fitHistory } from './limits';
import { makeImage } from './image';
import { liveWeather, weatherPlace } from './weather';
import { comebackState } from './roast';
import { COMPANY_FACTS } from './facts';
import { buildQuery, freshness, isNews, needsSearch, noSearch, tavilySearch, withResults, type Source } from './search';

interface Env {
  ASSETS: { fetch: (r: Request) => Promise<Response> };
  AI: { run: (model: string, input: unknown, opts?: unknown) => Promise<unknown> };
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY?: string; // optional; the website also sends its public key (public by design, not a secret)
  AI_MODELS?: string;
  AI_MODELS_HARD?: string;
  SMART_ROUTING?: string; // 'off' = always use the small model
  DAILY_CHAT_LIMIT?: string;
  TAVILY_API_KEY?: string;     // SECRET (Cloudflare dashboard). Never commit.
  SEARCH_DAILY_LIMIT?: string; // per person per day (default 3)
  SEARCH_MONTHLY_CAP?: string; // everybody together (default 900 of the 1,000 free)
  WEATHER?: string;            // "off" switches live weather (and its place search) off without a code change
  SUPABASE_SERVICE_ROLE_KEY?: string; // SECRET. Only used to take and give back image credits. Never commit.
  IMAGE_USER_DAILY?: string;   // picture tries per person per day (default 10)
  IMAGE_SITE_DAILY?: string;   // picture tries for everybody per day (default 60), so chat keeps its share of the free AI
}

const MAX_BODY_BYTES = 1_500_000;
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

/** Which AI answers. To switch provider later, change only this function. */
const SMALL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const BIG = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
function pickProvider(env: Env, hard: boolean): Provider {
  const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
  const small = list(env.AI_MODELS || `${SMALL},${BIG}`);
  // hard questions go to the bigger model first (set SMART_ROUTING=off to always use the small one); each list falls back to the next
  const models = hard && env.SMART_ROUTING !== 'off' ? list(env.AI_MODELS_HARD || `${BIG},${SMALL}`) : small;
  return workersAI(env.AI, models, hard ? 2500 : 900);
}

async function who(env: Env, token: string, key: string): Promise<{ id: string } | null> {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { authorization: `Bearer ${token}`, apikey: key } });
  if (!r.ok) return null;
  const u = (await r.json()) as { id?: string };
  return u.id ? { id: u.id } : null;
}

async function rpc(env: Env, token: string, key: string, name: string, body: unknown) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, apikey: key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`rpc ${name} ${r.status}`);
  return r.json();
}

async function chat(req: Request, env: Env): Promise<Response> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  if (!token) return json({ error: 'not_signed_in', message: 'Please sign in to chat with ORIS.' }, 401);
  const key = env.SUPABASE_PUBLISHABLE_KEY || req.headers.get('x-public-key') || '';
  if (!key) return json({ error: 'bad_request', message: 'Bad request.' }, 400);
  const user = await who(env, token, key).catch(() => null);
  if (!user) return json({ error: 'not_signed_in', message: 'Your session ended. Please sign in again.' }, 401);

  // refuse huge bodies before reading them (14 turns x 20,000 characters, even at 4 bytes each, is far below this)
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY_BYTES) return json({ error: 'too_long', message: 'That request is too large.' }, 413);
  let body: { messages?: Msg[]; now?: string; tz?: string; name?: string };
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return json({ error: 'too_long', message: 'That request is too large.' }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: 'bad_request', message: 'Bad request.' }, 400); }
  if (!body || typeof body !== 'object') return json({ error: 'bad_request', message: 'Bad request.' }, 400);
  // keep only user/assistant roles and the last turns. Text is NEVER cut silently: a too-long newest message is refused with a clear message.
  const all = (body.messages || [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-14)
    .map((m) => ({ role: m.role, content: m.content }));
  if (!all.length || all[all.length - 1].role !== 'user') return json({ error: 'bad_request', message: 'Say something first.' }, 400);
  const newest = all[all.length - 1].content.length;
  if (newest > MAX_MESSAGE_CHARS) return json({ error: 'too_long', message: `That message is ${newest.toLocaleString('en-US')} characters. The limit is ${MAX_MESSAGE_CHARS.toLocaleString('en-US')}. Please split it into two or more messages.` }, 413);
  // earlier "assistant" turns come from the browser and can be forged: they are context only, and fake-success ones are removed
  const turns = cleanHistory(fitHistory(all));

  // daily limit is counted in the database, by the server
  const limit = Number(env.DAILY_CHAT_LIMIT) || 40;
  let q: { ok: boolean; reason?: string; used?: number; limit?: number };
  try { q = (await rpc(env, token, key, 'use_chat_message', { p_limit: limit })) as typeof q; }
  catch { return json({ error: 'unavailable', message: 'ORIS cannot check your daily limit right now. Please try again in a minute.' }, 503); }
  if (!q.ok) {
    if (q.reason === 'limit') return json({ error: 'limit', message: `You have used all ${limit} messages for today. They reset at midnight (India time).` }, 429);
    return json({ error: 'not_signed_in', message: 'Please sign in again.' }, 401);
  }

  // the visitor's own clock (only plain characters, short) so ORIS knows today's date and time
  const clean = (s: unknown, n: number) => (typeof s === 'string' ? s.replace(/[^A-Za-z0-9 :+\-/_().,]/g, '').slice(0, n) : '');
  const now = clean(body.now, 80), tz = clean(body.tz, 40);
  const who1 = typeof body.name === 'string' ? body.name.replace(/[^\p{L} .'-]/gu, '').trim().split(/\s+/)[0]?.slice(0, 24) || '' : '';
  const person = trustBlock(who1);
  const clock = now ? `\n\nCURRENT DATE AND TIME (from the user's device${tz ? ', time zone ' + tz : ''}): ${now}. Use it for any question about today's date, day, time or year.` : '';
  // weather has its own live data source: answered directly from the numbers, no AI and no web search used
  const place = env.WEATHER === 'off' ? null : weatherPlace(turns.filter((m) => m.role === 'user').map((m) => m.content));
  if (place !== null) {
    const w = await liveWeather(place, tz);
    const events = [...(w.sources.length ? [{ src: w.sources }] : []), { t: w.text }];
    return new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-used': String(q.used ?? ''), 'x-limit': String(limit) } });
  }

  // live web search (only when the question needs it, and only within the limits)
  let sources: Source[] = [];
  let live = '';
  let note = ''; // short, safe reason shown under ORIS's answer when live search could not run
  const lastUser = turns[turns.length - 1].content;
  if (needsSearch(lastUser)) {
    if (!env.TAVILY_API_KEY) { live = noSearch('search is not set up yet'); note = 'live search is not available right now'; }
    else {
      try {
        const s = (await rpc(env, token, key, 'use_search', { p_user_limit: Number(env.SEARCH_DAILY_LIMIT) || 3, p_month_cap: Number(env.SEARCH_MONTHLY_CAP) || 900 })) as { ok: boolean; reason?: string };
        if (!s.ok) { live = noSearch(s.reason === 'user_limit' ? 'this user used the free live searches for today' : 'the free live-search allowance is used up for now'); note = s.reason === 'user_limit' ? 'you used your free searches for today' : s.reason === 'month_cap' ? 'the free monthly searches are used up' : 'live search is not available right now'; }
        else {
          const found = await tavilySearch(env.TAVILY_API_KEY, buildQuery(turns), isNews(lastUser), AbortSignal.timeout(8000));
          if (found.context) { sources = found.sources; live = withResults(found.context, now, found.domains, freshness(found.sources)); } else { live = noSearch('the search found nothing'); note = 'the search found nothing'; }
        }
      } catch (e) { console.error('search failed:', String((e as Error)?.message || e)); live = noSearch('the search service did not answer'); note = 'live search is not available right now'; }
    }
  }
  // automatic comeback: only for this one reply, when the newest message insults ORIS or jokes about the founder
  const roast = comebackState(lastUser);
  const messages: Msg[] = [{ role: 'system', content: ORIS_SYSTEM + clock + person + live + (roast.block ? '\n\n' + roast.block : '') + '\n\n' + COMPANY_FACTS }, ...turns];
  try {
    const raw = await pickProvider(env, isHard(lastUser, turns.length) || roast.on).stream(messages, req.signal);
    // identity / authority / hidden-rules / account questions are checked before ORIS's answer is shown
    const text = guardStream(raw, isRiskyInput(turns.filter((m) => m.role === 'user').map((m) => m.content)), (why) => console.warn('trust guard blocked a reply:', why));
    const enc = new TextEncoder();
    const out = text.pipeThrough(new TransformStream<string, Uint8Array>({
      start(c) {
        if (sources.length) c.enqueue(enc.encode(`data: ${JSON.stringify({ src: sources })}\n\n`));
        if (note) c.enqueue(enc.encode(`data: ${JSON.stringify({ note })}\n\n`));
      },
      transform(t, c) { c.enqueue(enc.encode(t === CUT_MARK ? `data: ${JSON.stringify({ cut: true })}\n\n` : `data: ${JSON.stringify({ t })}\n\n`)); },
      flush(c) { c.enqueue(enc.encode('data: [DONE]\n\n')); },
    }));
    return new Response(out, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-used': String(q.used ?? ''), 'x-limit': String(limit) } });
  } catch (e) {
    const m = String((e as Error)?.message || e);
    console.error('AI call failed:', m);
    const busy = /429|rate|limit|capacity|neurons|quota/i.test(m);
    return json({ error: busy ? 'busy' : 'ai_failed', message: busy ? "ORIS's free AI is very busy or has reached today's free limit. Please try again later." : 'ORIS could not answer right now. Please try again.' }, busy ? 429 : 502);
  }
}

// Health check for the owner. Says only whether each feature is ready and which variable NAMES this Worker can see.
// Values are never returned. Use it to see if a secret is missing or named differently.
export function status(env: Env): Response {
  const names = Object.keys(env).filter((k) => /SUPABASE|IMAGE|TAVILY|WEATHER|AI_MODELS/.test(k)).sort();
  return json({ imageReady: Boolean(env.SUPABASE_SERVICE_ROLE_KEY), searchReady: Boolean(env.TAVILY_API_KEY), namesSeen: names }, 200);
}

async function image(req: Request, env: Env): Promise<Response> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  if (!token) return json({ error: 'not_signed_in', message: 'Please sign in to make pictures.' }, 401);
  const key = env.SUPABASE_PUBLISHABLE_KEY || req.headers.get('x-public-key') || '';
  if (!key) return json({ error: 'bad_request', message: 'Bad request.' }, 400);
  const user = await who(env, token, key).catch(() => null);
  if (!user) return json({ error: 'not_signed_in', message: 'Your session ended. Please sign in again.' }, 401);
  const service = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!service) {
    console.warn('image off: SUPABASE_SERVICE_ROLE_KEY is not visible to this Worker. Names seen: ' + Object.keys(env).filter((k) => /SUPABASE|IMAGE/.test(k)).join(', '));
    return json({ error: 'off', message: 'Picture making is not switched on yet.' }, 503);
  }
  if (Number(req.headers.get('content-length') || 0) > 10_000) return json({ error: 'too_long', message: 'That request is too large.' }, 413);
  let body: { prompt?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 10_000) return json({ error: 'too_long', message: 'That request is too large.' }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: 'bad_request', message: 'Bad request.' }, 400); }
  // the account comes from the checked login, never from the request body
  const r = await makeImage(user.id, body?.prompt, {
    ai: (model, input) => env.AI.run(model, input),
    userRpc: (name, b) => rpc(env, token, key, name, b),
    serverRpc: (name, b) => rpc(env, service, service, name, b),
  }, { user: Number(env.IMAGE_USER_DAILY) || 10, site: Number(env.IMAGE_SITE_DAILY) || 60 });
  return json(r.body, r.status);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/chat' && req.method === 'POST') return chat(req, env);
    if (url.pathname === '/api/status' && req.method === 'GET') return status(env);
    if (url.pathname === '/api/image' && req.method === 'POST') return image(req, env);
    if (url.pathname === '/api/health') return json({ ok: true });   // nothing about the setup is shown here on purpose
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(req);
  },
};
