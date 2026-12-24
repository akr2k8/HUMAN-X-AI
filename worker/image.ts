// Picture making. Server-side only: the browser can never choose the price, the account or the balance.
// Order: check the words -> check the balance -> count the try -> safety model -> take credits -> make -> refund if it failed.

export const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
export const GUARD_MODEL = '@cf/meta/llama-guard-3-8b';
// Small chat model that turns short words ("tree image") into one clear picture sentence. Costs no credits.
export const CHAT_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const EXPAND_SYSTEM = 'You write ONE short English sentence that describes a picture for an image model. Keep every object, animal and person the user named. Do not add names, brands, text or writing in the picture, violence, or nudity. Reply with the sentence only, no quotes.';
export const IMAGE_COST = 4;
export const MAX_PROMPT = 1000;

// Obvious sexual, gory or self-harm requests are refused before any AI runs. The safety model is the second check.
const BLOCKED = /\b(nude|nudes|nudity|naked|nsfw|porn\w*|sex|sexual\w*|sexy|erotic\w*|hentai|topless|bottomless|genital\w*|undress\w*|lingerie|gore|gory|behead\w*|dismember\w*|suicide|self[- ]?harm\w*)\b/i;
// The safety model does not cover every language well, so prompts must use English letters for now.
const OTHER_SCRIPT = /(?!\p{Script=Latin})\p{L}/u;

export function cleanPrompt(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFKC').replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, '').replace(/\s+/g, ' ').trim() : '';
}

/** Only a clear "safe" passes. Anything else, including a shape we do not know, is refused. */
export function isSafeVerdict(out: unknown): boolean {
  const r = (out as { response?: unknown } | null)?.response;
  if (typeof r === 'string') return /^\s*safe\s*$/i.test(r);
  return !!r && typeof r === 'object' && (r as { safe?: unknown }).safe === true;
}

export interface ImageDeps {
  ai: (model: string, input: unknown) => Promise<unknown>;
  userRpc: (name: string, body: unknown) => Promise<unknown>;   // runs with the signed-in person's own login
  serverRpc: (name: string, body: unknown) => Promise<unknown>; // runs with the server's secret key
}
export interface ImageResult { status: number; body: Record<string, unknown> }

const fail = (status: number, error: string, message: string): ImageResult => ({ status, body: { error, message } });
const NO_CREDITS = 'You do not have enough credits for a picture. Upgrade to Premium to keep creating. Premium is opening soon.';
const REFUSED = 'ORIS cannot make that picture. Please describe something else.';
type Rpc = { ok?: boolean; reason?: string; balance?: number };

/** The start of a safety verdict, for logs. Never the user's words. */
export function verdictHead(out: unknown): string {
  const r = (out as { response?: unknown } | null)?.response;
  return String(typeof r === 'string' ? r : JSON.stringify(r ?? null)).replace(/\s+/g, ' ').slice(0, 40);
}

/** One clearer English sentence from the chat model, or null if it is unusable. Never throws. */
export async function expand(prompt: string, deps: ImageDeps): Promise<string | null> {
  try {
    const out = await deps.ai(CHAT_MODEL, { messages: [{ role: 'system', content: EXPAND_SYSTEM }, { role: 'user', content: prompt }], max_tokens: 80, temperature: 0.3 });
    let text = cleanPrompt((out as { response?: unknown } | null)?.response).replace(/^["'\s]+|["'\s]+$/g, '');
    if (text.length > 300) text = text.slice(0, 300).replace(/\s+\S*$/, '');
    if (text.length < 3 || OTHER_SCRIPT.test(text) || BLOCKED.test(text)) return null;
    return text;
  } catch { return null; }
}

export async function makeImage(userId: string, raw: unknown, deps: ImageDeps, limits: { user: number; site: number }): Promise<ImageResult> {
  const prompt = cleanPrompt(raw);
  if (prompt.length < 3) return fail(400, 'bad_request', 'Describe the picture you want.');
  if (prompt.length > MAX_PROMPT) return fail(413, 'too_long', `Please keep the description under ${MAX_PROMPT} characters.`);
  if (OTHER_SCRIPT.test(prompt)) return fail(400, 'language', 'For now, please describe the picture in English. You can still chat with ORIS in your own language.');
  if (BLOCKED.test(prompt)) return fail(400, 'refused', REFUSED);

  const down = fail(503, 'unavailable', 'Picture making is not available right now. No credits were used.');
  // logs WHICH step failed (never a secret). Shows up in Cloudflare Logs as: image step "use_image_try" failed: ...
  const step = async <T>(name: string, f: () => Promise<T>): Promise<T> => {
    try { return await f(); } catch (e) { console.error(`image step "${name}" failed: ${String((e as Error)?.message || e).slice(0, 200)}`); throw e; }
  };
  try {
    const c = (await step('get_credits', () => deps.userRpc('get_credits', {}))) as Rpc;
    if (!c?.ok) return down;
    if (Number(c.balance) < IMAGE_COST) return fail(402, 'no_credits', NO_CREDITS);
    const t = (await step('use_image_try', () => deps.serverRpc('use_image_try', { p_user: userId, p_user_limit: limits.user, p_site_cap: limits.site }))) as Rpc;
    if (!t?.ok) return fail(429, 'limit', t?.reason === 'user_limit' ? 'You reached today\'s picture limit. Please try again tomorrow. No credits were used.' : 'ORIS has made all of today\'s free pictures. Please try again tomorrow. No credits were used.');
    const verdict = await step('safety check', () => deps.ai(GUARD_MODEL, { messages: [{ role: 'user', content: prompt }], max_tokens: 30, temperature: 0 }));
    if (!isSafeVerdict(verdict)) { console.warn('image guard said: ' + verdictHead(verdict)); return fail(400, 'refused', REFUSED); }
  } catch (e) {
    return down;
  }

  // ORIS writes one clearer sentence for the picture model. The sentence must pass the safety check too; otherwise the checked words are used.
  let finalPrompt = prompt;
  const better = await expand(prompt, deps);
  if (better && better !== prompt) {
    try {
      const v2 = await deps.ai(GUARD_MODEL, { messages: [{ role: 'user', content: better }], max_tokens: 30, temperature: 0 });
      if (isSafeVerdict(v2)) finalPrompt = better;
    } catch { /* keep the checked words */ }
  }

  const ref = crypto.randomUUID();
  let spent: Rpc;
  try { spent = (await step('spend_credits', () => deps.serverRpc('spend_credits', { p_user: userId, p_amount: IMAGE_COST, p_ref: ref }))) as Rpc; }
  catch { return down; }
  if (!spent?.ok) return spent?.reason === 'not_enough' ? fail(402, 'no_credits', NO_CREDITS) : down;

  try {
    const out = (await step('picture model', () => deps.ai(IMAGE_MODEL, { prompt: finalPrompt, steps: 4 }))) as { image?: unknown };
    if (typeof out?.image !== 'string' || !out.image) throw new Error('empty image');
    return { status: 200, body: { image: `data:image/jpeg;base64,${out.image}`, balance: spent.balance, cost: IMAGE_COST } };
  } catch (e) {
    const why = String((e as Error)?.message || e);
    console.error('image failed:', ref, why);
    let back = false;
    try { back = ((await deps.serverRpc('grant_credits', { p_user: userId, p_amount: IMAGE_COST, p_reason: 'refund', p_ref: ref })) as Rpc)?.ok === true; }
    catch (e2) { console.error('REFUND FAILED', ref, userId, String((e2 as Error)?.message || e2)); }
    const what = /nsfw/i.test(why) ? REFUSED : /429|rate|limit|capacity|neurons|quota|allocation/i.test(why) ? 'Today\'s free picture limit is reached. Please try again tomorrow.' : 'The picture could not be made. Please try again.';
    return fail(502, 'image_failed', `${what} ${back ? 'Your credits were given back.' : 'If your credits went down, email akr.genesis0@gmail.com and we will fix it.'}`);
  }
}
