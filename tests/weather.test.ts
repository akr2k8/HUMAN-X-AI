// Weather questions, the answer text and the fail-safe paths, with fake services. Run: npx tsx tests/weather.test.ts
// This cannot check the real MET Norway or OpenStreetMap services.
import assert from 'node:assert/strict';
import { weatherPlace, formatWeather, liveWeather, ASK_PLACE } from '../worker/weather';
import { needsSearch, freshness } from '../worker/search';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).slice(0, 300)); } };

await t('finds the place in ordinary weather questions', () => {
  const cases: [string, string][] = [['Check the weather in Ooty.', 'ooty'], ['weather in ooty', 'ooty'], ['Ooty weather', 'ooty'], ['ooty weather today?', 'ooty'], ["what's the weather like in New Delhi today", 'new delhi'],
    ['temperature in Kochi now', 'kochi'], ['will it rain in Munnar tomorrow?', 'munnar'], ['weather forecast for Chennai this week', 'chennai'], ['how is the weather in Palakkad, Kerala', 'palakkad, kerala'], ['whats the wether in ooty', 'ooty']];
  for (const [q, p] of cases) assert.equal(weatherPlace([q]), p, q);
});
await t('weather without a place asks which place', () => {
  for (const q of ["what's the weather?", 'weather today', 'will it rain', 'weather in my city', 'ഇന്നത്തെ കാലാവസ്ഥ']) assert.equal(weatherPlace([q]), '', q);
});
await t('other questions are left alone', () => {
  for (const q of ['explain weather forecasting', 'what is the temperature of the sun', 'write a poem about the weather in Ooty', 'who built the temple in Ooty', 'give me a resume template', 'convert temperature in celsius to fahrenheit', 'solve x + 2 = 5', 'what is weather', 'x'.repeat(200) + ' weather in ooty'])
    assert.equal(weatherPlace([q]), null, q.slice(0, 40));
});
await t('short follow-ups continue the weather question', () => {
  assert.equal(weatherPlace(["what's the weather?", 'Ooty']), 'ooty');
  assert.equal(weatherPlace(['weather in ooty', 'and tomorrow?']), 'ooty');
  assert.equal(weatherPlace(['weather in ooty', 'thank you']), null);
  for (const q of ['tell me a joke', 'how are you', 'what is 2+2', 'never mind']) assert.equal(weatherPlace(["what's the weather?", q]), null, q);
});
await t('words like temple or template no longer start a web search', () => {
  for (const q of ['who built this temple', 'make me a template', 'a temporary password']) assert.equal(needsSearch(q), false, q);
  for (const q of ['latest news about ISRO', 'temperature in Kochi', 'temppp today']) assert.equal(needsSearch(q), true, q);
});

const NOW = Date.parse('2026-12-23T09:10:00Z');   // 2:40 PM in India
const series = Array.from({ length: 96 }, (_, i) => ({ time: new Date(Date.parse('2026-12-23T07:00:00Z') + i * 3_600_000).toISOString(),
  data: { instant: { details: { air_temperature: 14 + (i % 24 < 12 ? 4 : 0), relative_humidity: 70, wind_speed: 2 } }, next_1_hours: { summary: { symbol_code: 'lightrainshowers_day' }, details: { precipitation_amount: 0.1 } } } }));
await t('answer shows now, days, update time, time zone and that it is a forecast', () => {
  const s = formatWeather('Ooty, Tamil Nadu, India', series, '2026-12-23T08:00:00Z', 'Asia/Kolkata', NOW)!;
  for (const re of [/Ooty, Tamil Nadu, India/, /\*\*18 °C\*\*, light rain showers/, /forecast for 2:30 pm/i, /Humidity 70%/, /Wind 7 km\/h/, /Rest of today/, /Tomorrow \(Thu 24 Dec\)/, /updated Wed 23 Dec at 1:30 pm/i, /Asia\/Kolkata/, /not a reading from a weather station/]) assert.match(s, re);
  assert.doesNotMatch(s, /hours old/);
});
await t('old data is flagged, and data only from the past is not shown as current', () => {
  assert.match(formatWeather('Ooty', series, '2026-12-22T08:00:00Z', 'Asia/Kolkata', NOW)!, /hours old/);
  assert.equal(formatWeather('Ooty', series.slice(0, 1), '2026-12-22T08:00:00Z', 'Asia/Kolkata', NOW), null);
});

const calls: { url: string; agent: string }[] = [];
const fake = (geo: unknown, metStatus = 200) => (async (url: string, init: { headers: Record<string, string> }) => {
  calls.push({ url: String(url), agent: init.headers['user-agent'] });
  if (String(url).includes('nominatim')) return Response.json(geo);
  return metStatus === 200 ? Response.json({ properties: { meta: { updated_at: new Date().toISOString() }, timeseries: series.map((p, i) => ({ ...p, time: new Date(Date.now() + i * 3_600_000).toISOString() })) } }) : new Response('no', { status: metStatus });
}) as unknown as typeof fetch;
const ooty = [{ lat: '11.412345678', lon: '76.695', name: 'Udhagamandalam', address: { state: 'Tamil Nadu', country: 'India', country_code: 'in' } }];
await t('full path: identifies the app, sends 4 decimals, credits both sources', async () => {
  calls.length = 0;
  const r = await liveWeather('ooty', 'America/New_York', fake(ooty));
  assert.match(r.text, /Udhagamandalam, Tamil Nadu, India/); assert.match(r.text, /Asia\/Kolkata/); assert.equal(r.sources.length, 2);
  assert.ok(calls.every((c) => c.agent.startsWith('AKRGenesis-ORIS'))); assert.match(calls[1].url, /lat=11\.4123&lon=76\.6950$/);
});
await t('no place, unknown place, service down: honest words, no numbers', async () => {
  assert.equal((await liveWeather('', 'Asia/Kolkata', fake(ooty))).text, ASK_PLACE);
  assert.match((await liveWeather('zzqx', 'Asia/Kolkata', fake([]))).text, /could not find/);
  const down = await liveWeather('ooty', 'Asia/Kolkata', fake(ooty, 503)); assert.match(down.text, /will not guess/); assert.doesNotMatch(down.text, /°C/);
});
await t('if the first place search is blocked, the second one is used', async () => {
  const f = (async (url: string, init: { headers: Record<string, string> }) => {
    if (String(url).includes('nominatim')) return new Response('blocked', { status: 403 });
    if (String(url).includes('photon')) return Response.json({ features: [{ geometry: { coordinates: [76.27, 9.98] }, properties: { name: 'Kochi', state: 'Kerala', country: 'India', countrycode: 'IN' } }] });
    return (fake(ooty) as unknown as (u: string, i: unknown) => Promise<Response>)(url, init);
  }) as unknown as typeof fetch;
  const r = await liveWeather('kochi', 'Asia/Kolkata', f);
  assert.match(r.text, /Kochi, Kerala, India/); assert.match(r.text, /°C/);
});
await t('search freshness is stated', () => {
  assert.match(freshness([{ title: 'a', url: 'u', date: '2026-12-10' }], NOW), /13 days old/);
  assert.match(freshness([{ title: 'a', url: 'u' }], NOW), /cannot confirm/);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
