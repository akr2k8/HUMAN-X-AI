// ALLY's bedtime clock and layout. Run: npx tsx tests/night.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isNightIST, istHour, isNightHour } from '../src/lib/night';
import { habitatLayout } from '../src/components/habitat';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };
// IST = UTC + 5:30, so 22:00 IST is 16:30 UTC
const at = (utc: string) => new Date(utc + 'Z');

await t('night starts exactly at 22:00 India time and ends at 06:00', () => {
  assert.equal(isNightIST(at('2026-12-20T16:29:00'), ''), false, '21:59 IST is day');
  assert.equal(isNightIST(at('2026-12-20T16:30:00'), ''), true, '22:00 IST is night');
  assert.equal(isNightIST(at('2026-12-20T18:30:00'), ''), true, 'midnight IST is night');
  assert.equal(isNightIST(at('2026-12-21T00:29:00'), ''), true, '05:59 IST is night');
  assert.equal(isNightIST(at('2026-12-21T00:30:00'), ''), false, '06:00 IST is day');
  assert.equal(isNightIST(at('2026-12-21T06:30:00'), ''), false, 'noon IST is day');
});
await t('it follows INDIA time, whatever the visitor\'s own clock says (same instant = same answer)', () => {
  const instant = at('2026-12-20T17:00:00');   // 22:30 in India = 11:30 in New York = 17:00 in London
  assert.equal(istHour(instant), 22); assert.equal(isNightIST(instant, ''), true);
  assert.equal(istHour(at('2026-12-31T19:00:00')), 0, 'day rollover is handled');
});
await t('every hour of the day is classified, 8 night hours', () => {
  let n = 0; for (let h = 0; h < 24; h++) if (isNightHour(h)) n++; assert.equal(n, 8);
});
await t('test switch ?night=1 / ?night=0 overrides the clock', () => {
  assert.equal(isNightIST(at('2026-12-21T06:30:00'), '?x=1&night=1'), true);
  assert.equal(isNightIST(at('2026-12-20T17:00:00'), '?night=0'), false);
  assert.equal(isNightIST(at('2026-12-20T17:00:00'), '?night=2'), true, 'not a valid switch: falls back to the real clock');
});
await t('day layouts are exactly as before (no change for the daytime site)', () => {
  const day = habitatLayout(390, 800, 'top', false, false); assert.equal(day.feet.x, 0.3 * 390);
  const home = habitatLayout(390, 800, null, false, false); assert.equal(home.feet.y, 0.595 * 800);
  const side = habitatLayout(1440, 810, 'side', false, false); assert.equal(side.feet.x, Math.max(1440 * 0.3, 300) / 2);
  const wide = habitatLayout(1440, 810, null, false, false); assert.equal(wide.feet.x, 0.72 * 1440);
});
await t('night layouts move her so the bed stays on screen, and the picture follows the same point', () => {
  const top = habitatLayout(390, 800, 'top', false, true); assert.equal(top.feet.x, 0.46 * 390);
  const home = habitatLayout(390, 800, null, false, true); assert.equal(home.feet.y, 0.47 * 800);
  const side = habitatLayout(1440, 810, 'side', false, true); assert.ok(side.feet.x > 216);
  for (const L of [top, home, side]) assert.ok(L.rect.x <= 0.5 && L.rect.y <= 0.5, 'picture still covers the screen');
});
await t('the wake-up line is exactly the founder\'s words and the chat shows it at night', () => {
  const src = fs.readFileSync(new URL('../src/chat/ChatApp.tsx', import.meta.url), 'utf8');
  assert.ok(src.includes("Hey! You're here. Give me a moment to wake up... I'm ready now!"));
  assert.ok(/atNight\s*=\s*document\.documentElement\.dataset\.night === '1'/.test(src));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
