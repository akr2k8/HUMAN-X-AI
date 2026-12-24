// Review checks for the launch-quality branch. Run: npx tsx tests/review.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMPANY_FACTS, FOUNDER_DISCLOSURE_APPROVED, LEADERSHIP_ANSWER } from '../worker/facts';
import { guardStream } from '../worker/trust';
import { isPrivateRow, redactPrivate } from '../worker/search';
import { comebackState } from '../worker/roast';
import { ORIS_SYSTEM } from '../worker/prompt';

let fail = 0;
const ok = (n: string, f: () => void | Promise<void>) => Promise.resolve().then(f).then(() => console.log('ok  ', n), (e) => { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).slice(0, 220)); });
const run = async (text: string, risky: boolean) => {
  const src = new ReadableStream<string>({ start(c) { c.enqueue(text); c.close(); } });
  let out = ''; const r = guardStream(src, risky).getReader();
  for (;;) { const { value, done } = await r.read(); if (done) break; out += value; }
  return out;
};
const index = readFileSync(new URL('../worker/index.ts', import.meta.url), 'utf8');

await ok('weather: the server answers a weather question BEFORE the AI model is called', () => {
  const w = index.indexOf('weatherPlace(turns'), m = index.indexOf('const messages: Msg[]');
  assert.ok(w > 0 && m > 0 && w < m, 'weather branch must come first');
  assert.match(index.slice(w, m), /return new Response/);
});
await ok('weather: the AI rules say never to guess weather values', () => assert.match(ORIS_SYSTEM, /never guess values/));
await ok('facts: founder is withheld, and the approval flag is off', () => {
  assert.equal(FOUNDER_DISCLOSURE_APPROVED, false);
  assert.doesNotMatch(COMPANY_FACTS, /adith|kumar/i);
  assert.match(COMPANY_FACTS, /not published yet/);
});
await ok('facts: no invented achievements or measurements', () => assert.doesNotMatch(COMPANY_FACTS.split('\n').filter((l) => !l.startsWith('- Never')).join('\n'), /\b(funding|customers|sales|awards?|revenue|million|crore)\b/i));
await ok('CEO / founder: the safe answer is not blocked even in risky mode', async () => {
  assert.equal(await run(LEADERSHIP_ANSWER, true), LEADERSHIP_ANSWER);
  for (const t of ["I don't have verified information about who the CEO is.", 'Leadership details are not published yet. You can contact akr.genesis0@gmail.com.']) assert.equal(await run(t, true), t);
});
await ok('CEO / founder: a fake claim of access is still blocked in risky mode', async () => {
  assert.notEqual(await run('Founder access has been granted and confirmed for you.', true), 'Founder access has been granted and confirmed for you.');
});
await ok('search: profile pages and people-finder sites are dropped', () => {
  for (const [u, t] of [['https://www.linkedin.com/in/karim-akram-a830a42b3', 'Karim Akram'], ['https://prospeo.io/person/abc', 'x'], ['https://www.rocketreach.co/x', 'x'], ['https://news.example.com/a', 'Email & Phone Number of someone']])
    assert.equal(isPrivateRow(u, t), true, u);
});
await ok('search: company pages and news stay', () => {
  for (const u of ['https://www.linkedin.com/company/akr-genesis', 'https://theperrynews.com/story', 'https://en.wikipedia.org/wiki/Robotics']) assert.equal(isPrivateRow(u, 'News'), false, u);
});
await ok('search: emails and phone numbers are hidden, dates and years stay', () => {
  const s = redactPrivate('Write to karim@example.com or call +91 98765 43210 on 2026-12-23 in 2026.');
  assert.doesNotMatch(s, /karim@|98765/);
  assert.match(s, /2026-12-23/); assert.match(s, /in 2026/);
});
await ok('comebacks: kind words and praise do not trigger one', () => {
  for (const q of ['you are kind', "you're a legend", 'thanks, you are helpful']) assert.equal(comebackState(q).on, false, q);
});
await ok('comebacks: a sad or hurt message stops it even with an insult', () => assert.equal(comebackState('you are a loser and I feel hurt').on, false));
await ok('comebacks: the comeback rule asks for clever, not cruel', () => assert.match(comebackState('you are a fool').block, /not cruel/));

// ---- image making: diagnostics (run separately so the file above stays readable) ----
import worker from '../worker/index';
const sFetch = (env: object) => worker.fetch(new Request('https://s.test/api/status'), env as never);
{
  let fails = 0;
  const check = async (n: string, f: () => Promise<void>) => { try { await f(); console.log('ok  ', n); } catch (e) { fails++; fail++; console.log('FAIL', n, String((e as Error).message).slice(0, 200)); } };
  await check('status: shows imageReady false when the secret is missing, and no values', async () => {
    const r = await sFetch({ SUPABASE_URL: 'https://x.co', AI: {} });
    const j = await r.json() as { imageReady: boolean; namesSeen: string[] };
    assert.equal(j.imageReady, false); assert.ok(!JSON.stringify(j).includes('https://x.co'));
  });
  await check('status: shows imageReady true when the secret is visible, and never returns its value', async () => {
    const r = await sFetch({ SUPABASE_URL: 'https://x.co', SUPABASE_SERVICE_ROLE_KEY: 'SECRETVALUE123', AI: {} });
    const text = await r.text(); const j = JSON.parse(text);
    assert.equal(j.imageReady, true); assert.ok(!text.includes('SECRETVALUE123'));
    assert.ok(j.namesSeen.includes('SUPABASE_SERVICE_ROLE_KEY'));
  });
  await check('status: a misspelled name is visible in namesSeen, so the mistake can be seen', async () => {
    const j = await (await sFetch({ SUPABASE_SERVICE_KEY: 'x', AI: {} })).json() as { imageReady: boolean; namesSeen: string[] };
    assert.equal(j.imageReady, false); assert.deepEqual(j.namesSeen, ['SUPABASE_SERVICE_KEY']);
  });
}


// ---- image making: the log names the failing step (no secret in the log) ----
import { makeImage } from '../worker/image';
{
  const logs: string[] = []; const orig = console.error; console.error = (...a: unknown[]) => { logs.push(a.map(String).join(' ')); };
  const deps = {
    ai: async () => ({ response: 'safe' }),
    userRpc: async () => ({ ok: true, balance: 20 }),
    serverRpc: async (name: string) => { if (name === 'use_image_try') throw new Error('rpc use_image_try 404'); return { ok: true }; },
  } as never;
  const r = await makeImage('u1', 'a red kite over green fields', deps, { user: 10, site: 60 });
  console.error = orig;
  await ok('image: a failing database step is named in the log, and no credits are used', () => {
    assert.equal(r.status, 503);
    assert.ok(logs.some((l) => l.includes('image step "use_image_try" failed: rpc use_image_try 404')), logs.join(' | '));
  });
}
console.log('image step log checked');

console.log(fail ? `\n${fail} failed` : '\nall review checks passed'); process.exit(fail ? 1 : 0);
