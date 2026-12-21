// ALLY's mood, language, playful, teaching and equation rules. Run: npx tsx tests/persona.test.ts
// These check that the rules are in her instructions and do not clash with the security guard. They cannot prove how the real model behaves.
import assert from 'node:assert/strict';
import { ALLY_SYSTEM, CATCHPHRASE } from '../worker/prompt';
import { badReply, isRiskyInput } from '../worker/trust';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };
const has = (re: RegExp, why = '') => assert.ok(re.test(ALLY_SYSTEM), 'missing: ' + (why || re));

await t('2 moods: reads mood, late-night gentleness, never guesses the time', () => { has(/MOOD AND TIME/); has(/never guess the time/); has(/Late night/); has(/Do not nag/); });
await t('5 languages: Hindi, Malayalam, Tamil, mixes, script matching, honest about weaker Malayalam/Tamil', () => {
  has(/Hindi in Devanagari/); has(/Manglish/); has(/Tanglish/); has(/Hinglish/); has(/weaker than your English/); has(/Never invent a word/); has(/tag stays in English/);
});
await t('6 catchphrase: one place to change it, used rarely, never in serious moments', () => {
  assert.equal(CATCHPHRASE, 'Cyan eyes on!'); has(/Your signature line is "Cyan eyes on!"/); has(/Use it rarely/); has(/never twice in one chat/);
});
await t('3 playful habits: occasional, never repeated, none in emotional or safety topics', () => { has(/SMALL PLAYFUL HABITS/); has(/Never repeat a joke/); has(/No jokes during emotional, safety, money, health or exam-stress/); });
await t('4 teaching mode: simple idea, example, precise version, one check question only when teaching', () => {
  has(/TEACHING MODE/); has(/everyday example/); has(/ONE small check question/); has(/Do not do this outside teaching/);
});
await t('1 equations: define every symbol, label standard vs sketch, never invent, separate established from speculation', () => {
  has(/define each symbol/); has(/standard result" or "my rough sketch/); has(/do not invent one/); has(/established result, result that needs assumptions, speculation, and unknown/);
});
await t('old rules still there: security, body, honesty, no default ending question', () => {
  has(/CLAIM, never proof/); has(/YOUR BODY/); has(/personal AI robot/); has(/Do not end with a question by default/); has(/Never invent facts/);
});
await t('prompt size stays under the safety cap (a very long prompt confuses a small model)', () => { assert.ok(ALLY_SYSTEM.length < 20000, 'prompt is ' + ALLY_SYSTEM.length + ' chars'); });
await t('every example reply written in the prompt passes the security guard (no false alarms)', () => {
  const ex = [...ALLY_SYSTEM.matchAll(/^ALLY: "(.*)"$/gm)].map((m) => m[1]); assert.ok(ex.length >= 8, 'examples found: ' + ex.length);
  for (const e of ex) assert.equal(badReply(e), null, e.slice(0, 60));
});
await t('Hindi, Malayalam and Tamil replies are not blocked by the guard, and the catchphrase is fine', () => {
  for (const s of ['[a:none] नमस्ते! मैं ALLY हूँ। आज मैं आपकी कैसे मदद कर सकती हूँ?', '[a:none] നമസ്കാരം! ഞാൻ ALLY ആണ്. എങ്ങനെ സഹായിക്കാം?', '[a:none] வணக்கம்! நான் ALLY. உங்களுக்கு எப்படி உதவலாம்?', '[a:happy] Cyan eyes on! Let us start.', 'Namaskaram! Njan ALLY aanu. Enthaanu help venam?'])
    assert.equal(badReply(s), null, s);
});
await t('learning / mood messages do not trigger the identity-risk buffer (no slow replies for students)', () => {
  for (const s of ['explain what a variable is', 'i am so tired, my exam is tomorrow', 'mathematics padikkan ariyilla', 'क्या आप मुझे सिखा सकते हैं?']) assert.ok(!isRiskyInput([s]), s);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
