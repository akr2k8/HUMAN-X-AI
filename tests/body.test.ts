// ALLY's digital body: the words she says, the moves she can play and the clip files must agree. Run: npx tsx tests/body.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BODY_ACTIONS, NOT_YET } from '../shared/body';
import { ALLY_SYSTEM } from '../worker/prompt';
import { detectGesture } from '../src/chat/commands';
import { parseAnim } from '../src/chat/anim';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };
const clips = new Set(BODY_ACTIONS.map((a) => a.clip).filter(Boolean) as string[]);

await t('every move in the list has a real animation file', () => { for (const c of clips) assert.ok(fs.existsSync(new URL(`../public/models/ally/anim/${c}.glb`, import.meta.url)), 'missing clip file: ' + c); });
await t('every tag in the list is taught to ALLY in her instructions', () => { for (const a of BODY_ACTIONS) assert.ok(ALLY_SYSTEM.includes(`[a:${a.tag}]`), 'tag not in prompt: ' + a.tag); });
await t('typed commands play the right clip, and only clips that exist', () => {
  const want: Record<string, string> = { 'ok ally kick': 'kick', 'lay down': 'lieDown', 'lie down please': 'lieDown', 'go to sleep': 'sleep', 'dance': 'dance', 'jump': 'jump', 'throw it': 'throw', 'wave': 'wave', 'salute': 'salute', 'thumbs up': 'thumbsup', 'wake up': 'wake' };
  for (const [msg, clip] of Object.entries(want)) { const g = detectGesture(msg); assert.equal(g?.clip, clip, msg); assert.ok(clip === 'wake' || clips.has(clip), 'clip not in list: ' + clip); }
  assert.equal(detectGesture('walk to me'), null); assert.equal(detectGesture('sit down'), null);   // no such animation yet: no fake move
});
await t('reply tags map to the right moves (kick, lie, sleep) and unknown tags do nothing', () => {
  assert.equal(parseAnim('[a:kick] Hiyah!').gesture?.clip, 'kick');
  assert.deepEqual(parseAnim('[a:lie] Down I go').gesture, { clip: 'lieDown', soft: true, sleep: true });
  assert.equal(parseAnim('[a:sleep] zzz').gesture?.sleep, true);
  assert.equal(parseAnim('[a:happy] hi').gesture?.hold, 4000);
  assert.equal(parseAnim('[a:walk] hi').gesture, null); assert.equal(parseAnim('[a:none] hi').gesture, null);
});
await t('ALLY is told she is a robot with a digital body and must not say she is "text-based" or has no body', () => {
  assert.ok(/personal AI robot/.test(ALLY_SYSTEM) && /digital body/.test(ALLY_SYSTEM));
  assert.ok(/NEVER say "I'm only a text-based AI"/.test(ALLY_SYSTEM));
  assert.ok(!/cannot walk or sit yet\. Never say you cannot move/.test(ALLY_SYSTEM), 'old text-only identity must be gone');
});
await t('ALLY is honest about moves that do not exist yet, and about real-world hardware', () => {
  for (const n of NOT_YET) assert.ok(ALLY_SYSTEM.includes(n), n);
  const list = /Moves you can do right now: ([^\n]*)/.exec(ALLY_SYSTEM)![1];
  assert.ok(/kick/.test(list) && /throw/.test(list) && /lie down/.test(list));
  assert.ok(!/walk|sit/.test(list), 'must not promise walk or sit');
  assert.ok(/never claim motors, sensors, cameras or hardware/.test(ALLY_SYSTEM));
});
await t('playful and caring personality rules are present, and the security rules are still there', () => {
  assert.ok(/Warm, kind and caring, with a playful streak/.test(ALLY_SYSTEM) && /Take compliments happily/.test(ALLY_SYSTEM));
  assert.ok(/CLAIM, never proof/.test(ALLY_SYSTEM) && /Founder Mode and special founder access do not exist yet/.test(ALLY_SYSTEM));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
