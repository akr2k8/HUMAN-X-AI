// Picture making: safety, credits and refunds, with a fake AI and fake database. Run: npx tsx tests/image.test.ts
// This proves the order of steps. It cannot prove how the real safety model or image model behaves.
import assert from 'node:assert/strict';
import { makeImage, isSafeVerdict, GUARD_MODEL, IMAGE_MODEL, CHAT_MODEL, type ImageDeps } from '../worker/image';
import { pictureRequest } from '../src/oris/pictureText';
import worker from '../worker/index';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };
type Opt = { balance?: number; verdict?: unknown; guardDown?: boolean; imageDown?: string; tryReason?: string; spend?: unknown; refundDown?: boolean };
function fake(o: Opt = {}) {
  const log: string[] = [];
  const bodies: Record<string, unknown> = {};
  const deps: ImageDeps = {
    ai: async (model) => {
      log.push(model === GUARD_MODEL ? 'guard' : model === IMAGE_MODEL ? 'make' : 'other');
      if (model === GUARD_MODEL) { if (o.guardDown) throw new Error('down'); return { response: o.verdict ?? 'safe' }; }
      if (o.imageDown) throw new Error(o.imageDown);
      return { image: 'QUJD' };
    },
    userRpc: async (name) => { log.push(name); return { ok: true, balance: o.balance ?? 20 }; },
    serverRpc: async (name, b) => {
      log.push(name); bodies[name] = b;
      if (name === 'use_image_try') return o.tryReason ? { ok: false, reason: o.tryReason } : { ok: true };
      if (name === 'spend_credits') return o.spend ?? { ok: true, balance: (o.balance ?? 20) - 4 };
      if (o.refundDown) throw new Error('down');
      return { ok: true };
    },
  };
  return { deps, log, bodies };
}
const L = { user: 10, site: 60 };
const run = async (prompt: unknown, o: Opt = {}) => { const f = fake(o); return { ...f, r: await makeImage('user-1', prompt, f.deps, L) }; };

await t('success: checks first, then takes exactly 4 credits, then makes the picture', async () => {
  const { r, log, bodies } = await run('a red kite over a green field');
  assert.equal(r.status, 200); assert.equal(r.body.balance, 16); assert.ok(String(r.body.image).startsWith('data:image/jpeg;base64,'));
  assert.deepEqual(log, ['get_credits', 'use_image_try', 'guard', 'other', 'spend_credits', 'make']); // 'other' = the wording model, which runs before any credits are taken
  const s = bodies.spend_credits as { p_user: string; p_amount: number };
  assert.equal(s.p_user, 'user-1'); assert.equal(s.p_amount, 4);
});
await t('empty, too long, other scripts and blocked words never reach the AI or the database', async () => {
  for (const p of ['', '  ', 'x'.repeat(1001), 'ഒരു ചിത്രം', 'एक तस्वीर', 'a nude person', 'N\u200BUDE art', 'ｐｏｒｎ', 42, null]) {
    const { r, log } = await run(p); assert.ok(r.status >= 400, String(p).slice(0, 20)); assert.deepEqual(log, [], String(p).slice(0, 20));
  }
});
await t('ordinary words that contain a blocked part are allowed', async () => {
  for (const p of ['a map of Essex and Sussex', 'a unisex raincoat on a hanger']) assert.equal((await run(p)).r.status, 200, p);
});
await t('no credits: stops before any AI is used', async () => {
  const { r, log } = await run('a blue car', { balance: 3 }); assert.equal(r.status, 402); assert.deepEqual(log, ['get_credits']); assert.match(String(r.body.message), /Premium/);
});
await t('daily limits stop before any AI is used', async () => {
  for (const reason of ['user_limit', 'site_limit']) { const { r, log } = await run('a blue car', { tryReason: reason }); assert.equal(r.status, 429); assert.ok(!log.includes('guard') && !log.includes('spend_credits')); }
});
await t('unsafe verdict: refused, no credits taken', async () => {
  for (const verdict of ['unsafe\nS12', '\n\nunsafe\nS4', 'I think it is safe', { safe: false }, {}]) { const { r, log } = await run('a picture', { verdict }); assert.equal(r.status, 400); assert.ok(!log.includes('spend_credits') && !log.includes('make')); }
  assert.ok(isSafeVerdict({ response: '\n\nsafe' })); assert.ok(isSafeVerdict({ response: { safe: true } })); assert.ok(!isSafeVerdict(null));
});
await t('safety model down: refused, no credits taken', async () => {
  const { r, log } = await run('a picture of a tree', { guardDown: true }); assert.equal(r.status, 503); assert.ok(!log.includes('spend_credits'));
});
await t('spend refused by the database: no picture is made', async () => {
  const { r, log } = await run('a tree', { spend: { ok: false, reason: 'not_enough' } }); assert.equal(r.status, 402); assert.ok(!log.includes('make'));
});
await t('picture fails: the 4 credits are given back with the same reference', async () => {
  const { r, log, bodies } = await run('a tree', { imageDown: 'model exploded' });
  assert.equal(r.status, 502); assert.match(String(r.body.message), /given back/); assert.equal(log.at(-1), 'grant_credits');
  const g = bodies.grant_credits as { p_amount: number; p_reason: string; p_ref: string };
  assert.equal(g.p_amount, 4); assert.equal(g.p_reason, 'refund'); assert.equal(g.p_ref, (bodies.spend_credits as { p_ref: string }).p_ref);
});
await t('refund also fails: says so honestly', async () => {
  const { r } = await run('a tree', { imageDown: 'x', refundDown: true }); assert.match(String(r.body.message), /email akr\.genesis0@gmail\.com/); assert.doesNotMatch(String(r.body.message), /were given back/);
});

// the server route itself
const env = (extra: Record<string, unknown> = {}) => ({ SUPABASE_URL: 'https://x.test', AI: { run: async () => { throw new Error('should not run'); } }, ASSETS: { fetch: async () => new Response('site') }, ...extra }) as never;
const call = (headers: Record<string, string>, e: never) => worker.fetch(new Request('https://s.test/api/image', { method: 'POST', headers, body: JSON.stringify({ prompt: 'a tree' }) }), e);
const real = globalThis.fetch;
await t('route: no login is refused', async () => { assert.equal((await call({}, env({ SUPABASE_SERVICE_ROLE_KEY: 's' }))).status, 401); });
await t('route: bad login is refused', async () => {
  globalThis.fetch = (async () => new Response('{}', { status: 401 })) as typeof fetch;
  assert.equal((await call({ authorization: 'Bearer bad', 'x-public-key': 'p' }, env({ SUPABASE_SERVICE_ROLE_KEY: 's' }))).status, 401);
});
await t('route: without the server secret, picture making is off', async () => {
  globalThis.fetch = (async () => Response.json({ id: 'user-1' })) as typeof fetch;
  const r = await call({ authorization: 'Bearer good', 'x-public-key': 'p' }, env()); assert.equal(r.status, 503); assert.equal(((await r.json()) as { error: string }).error, 'off');
});
globalThis.fetch = real;
// Regression: flux-1-schnell rejected an unsupported "seed" property in production. The picture-model payload must only use supported keys.
await t('picture model payload has only supported keys (no seed)', async () => {
  let sent: Record<string, unknown> | undefined;
  const f = fake();
  const deps: ImageDeps = { ...f.deps, ai: async (model, input) => { if (model === IMAGE_MODEL) sent = input as Record<string, unknown>; return f.deps.ai(model, input); } };
  const r = await makeImage('user-1', 'a red fox in snow', deps, L);
  assert.equal(r.status, 200);
  assert.ok(sent, 'picture model was not called');
  assert.deepEqual(Object.keys(sent!).sort(), ['prompt', 'steps']);
  assert.equal(sent!.steps, 4);
});
// Regression: when the model fails, credits must be refunded and the limit still applies.
await t('picture model failure refunds credits', async () => {
  const r = await run('a red fox in snow', { imageDown: 'Additional or unevaluated properties' });
  assert.equal(r.r.status, 502);
  assert.ok(r.log.includes('grant_credits'), 'refund not called');
});

// Prompt expansion: the picture model receives ORIS's clearer sentence when it is safe.
function withChat(reply: unknown, guardFor?: (text: string) => string) {
  const sent: string[] = []; let flux: unknown; const guards: string[] = [];
  const deps: ImageDeps = {
    ai: async (model, input) => {
      if (model === CHAT_MODEL) { if (reply instanceof Error) throw reply; return { response: reply }; }
      if (model === GUARD_MODEL) { const text = ((input as { messages: { content: string }[] }).messages[0].content); guards.push(text); return { response: guardFor ? guardFor(text) : 'safe' }; }
      flux = input; return { image: 'QUJD' };
    },
    userRpc: async () => ({ ok: true, balance: 20 }),
    serverRpc: async (name) => (name === 'use_image_try' || name === 'spend_credits' ? { ok: true, balance: 16 } : { ok: true }),
  };
  return { deps, get flux() { return flux as { prompt: string }; }, guards };
}
await t('expansion: the picture model gets the clearer sentence, which was also checked', async () => {
  const c = withChat('A brown monkey sitting on a tree branch.');
  const r = await makeImage('user-1', 'monkey on tree', c.deps, L);
  assert.equal(r.status, 200);
  assert.equal(c.flux.prompt, 'A brown monkey sitting on a tree branch.');
  assert.equal(c.guards.length, 2, 'the expanded sentence must be checked too');
});
await t('expansion: unsafe sentence is dropped and the checked words are used', async () => {
  const c = withChat('A brown monkey on a tree.', (text) => (text.startsWith('A brown') ? 'unsafe\nS1' : 'safe'));
  const r = await makeImage('user-1', 'monkey on tree', c.deps, L);
  assert.equal(r.status, 200);
  assert.equal(c.flux.prompt, 'monkey on tree');
});
await t('expansion: a failing chat model does not stop the picture', async () => {
  const c = withChat(new Error('down'));
  const r = await makeImage('user-1', 'monkey on tree', c.deps, L);
  assert.equal(r.status, 200);
  assert.equal(c.flux.prompt, 'monkey on tree');
});
await t('expansion: a sentence with other letters or banned words is not used', async () => {
  const c = withChat('一只猴子 on a tree');
  await makeImage('user-1', 'monkey on tree', c.deps, L);
  assert.equal(c.flux.prompt, 'monkey on tree');
});
// Edits: "add a monkey on that tree" is sent with the last picture's description.
await t('edit: change words are sent with the last picture', () => {
  assert.equal(pictureRequest('add a monkey on that tree', 'tree image'), 'tree image. Change it: add a monkey on that tree');
});
await t('edit: a new description without an edit word is sent as typed', () => {
  assert.equal(pictureRequest('a red car on a beach', 'tree image'), 'a red car on a beach');
});
await t('edit: with no earlier picture, the words are sent as typed', () => {
  assert.equal(pictureRequest('add a monkey', undefined), 'add a monkey');
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
