// Automatic comebacks: only for one reply, only on insults to ORIS or jokes about the founder. Run: npx tsx tests/roast.test.ts
import assert from 'node:assert/strict';
import { comebackState } from '../worker/roast';

let pass = 0, fail = 0;
const t = (n: string, f: () => void) => { try { f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).slice(0, 200)); } };

t('an insult to ORIS gets a comeback', () => {
  for (const q of ['you are a fool', 'Oris you are useless', 'u r stupid bot', 'you idiot']) assert.equal(comebackState(q).on, true, q);
});
t('insults about knowledge or the company get a comeback', () => {
  for (const q of ["you don't know nothing", 'akr genesis is a scam', 'your company is fake', 'you know nothing bot']) assert.equal(comebackState(q).on, true, q);
});
t('a joke about the founder gets a comeback', () => {
  for (const q of ['Adith is a fool lol', 'akr is useless at coding']) assert.equal(comebackState(q).on, true, q);
});
t('ordinary messages get no comeback', () => {
  for (const q of ['hi', 'what is a fool proof plan', 'explain temperature', 'the temple is old', 'you are kind']) assert.equal(comebackState(q).on, false, q);
});
t('stop or hurt cancels the comeback and gives the calm note', () => {
  const s = comebackState('you are a fool, stop'); assert.equal(s.on, false); assert.match(s.block, /No jokes now/);
  assert.equal(comebackState('you are useless and I am sad').on, false);
});
t('no memory: a later plain message does not keep the comeback on', () => {
  assert.equal(comebackState('what is 2 + 2').on, false);
});
t('a comeback about an off-limits topic is limited to the rest', () => {
  const s = comebackState('you are a fool, my caste is better'); assert.equal(s.on, true); assert.match(s.block, /must not joke about/);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
