// Roast mode rules. Run: npx tsx tests/roast.test.ts
import assert from 'node:assert/strict';
import { roastState } from '../worker/roast';

let pass = 0, fail = 0;
const t = (n: string, f: () => void) => { try { f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).slice(0, 200)); } };

t('an invitation turns roast mode on', () => {
  for (const q of ['roast me', 'Okay roast me hard', "let's roast, I start", 'roast battle now']) assert.equal(roastState([q]).on, true, q);
});
t('ordinary chat leaves roast mode off', () => {
  for (const q of ['hi', 'explain temperature in physics', 'the temple is old', 'what is a template']) assert.equal(roastState([q]).on, false, q);
});
t('stop turns it off at once, with a calm note', () => {
  const s = roastState(['roast me', 'stop']);
  assert.equal(s.on, false); assert.match(s.block, /No jokes now/);
});
t('hurt or sad messages end it', () => {
  for (const q of ['I feel sad today', 'I am depressed', 'my father died']) assert.equal(roastState(['roast me', q]).on, false, q);
});
t('an old invitation after a stop does not come back', () => {
  assert.equal(roastState(['roast me', 'enough', 'what is 2+2']).on, false);
});
t('roast stays on for follow-ups after the invitation', () => {
  assert.equal(roastState(['roast me', 'your jokes are weak']).on, true);
});
t('a topic that is off-limits keeps the roast but blocks that angle', () => {
  const s = roastState(['roast me', 'my caste is better than yours']);
  assert.equal(s.on, true); assert.match(s.block, /must not joke about/);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
