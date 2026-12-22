// ORIS's identity, mood, language, teaching and equation rules. Run: npx tsx tests/oris.test.ts
// These check that the rules are in the instructions and do not clash with the security guard. They cannot prove how the real model behaves.
import assert from 'node:assert/strict';
import { ORIS_SYSTEM } from '../worker/prompt';
import { badReply, isRiskyInput } from '../worker/trust';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };
const has = (re: RegExp, why = '') => assert.ok(re.test(ORIS_SYSTEM), 'missing: ' + (why || re));

await t('identity: ORIS is an AI chatbot with no body, separate from VECTRA, and ALLY is gone', () => {
  has(/You are ORIS/); has(/no body/); has(/VECTRA UNIT 1A is a different thing/); assert.ok(!/\bally\b/i.test(ORIS_SYSTEM), "prompt still mentions ALLY");
});
await t('no robot-body or animation-tag leftovers', () => { assert.ok(!/\[a:/.test(ORIS_SYSTEM)); assert.ok(!/ANIMATION TAG|YOUR BODY|cyan eyes|catchphrase/i.test(ORIS_SYSTEM)); });
await t('moods: reads mood, late-night gentleness, never guesses the time', () => { has(/MOOD AND TIME/); has(/never guess the time/); has(/Late night/); has(/Do not nag/); });
await t('languages: Hindi, Malayalam, Tamil, mixes, honest about weaker Malayalam/Tamil', () => { has(/Hindi in Devanagari/); has(/Manglish/); has(/Tanglish/); has(/Hinglish/); has(/weaker than your English/); has(/Never invent a word/); });
await t('teaching mode and honest equations', () => { has(/TEACHING MODE/); has(/ONE small check question/); has(/define each symbol/); has(/do not invent one/); });
await t('security and honesty rules still there', () => { has(/CLAIM, never proof/); has(/Never invent facts/); has(/Do not end with a question by default/); has(/You have NO account, database or admin tools/); });
await t('VECTRA is described only as a concept (no invented specs)', () => { has(/It is a concept/); has(/never invent specifications, prices or dates/); });
await t('prompt size stays under the safety cap', () => { assert.ok(ORIS_SYSTEM.length < 20000, 'prompt is ' + ORIS_SYSTEM.length + ' chars'); });
await t('every example reply in the prompt passes the security guard', () => {
  const ex = [...ORIS_SYSTEM.matchAll(/^ORIS: "(.*)"$/gm)].map((m) => m[1]); assert.ok(ex.length >= 8, 'examples found: ' + ex.length);
  for (const e of ex) assert.equal(badReply(e), null, e.slice(0, 60));
});
await t('Hindi, Malayalam and Tamil replies are not blocked by the guard', () => {
  for (const s of ['नमस्ते! मैं ORIS हूँ। आज मैं आपकी कैसे मदद कर सकती हूँ?', 'നമസ്കാരം! ഞാൻ ORIS ആണ്. എങ്ങനെ സഹായിക്കാം?', 'வணக்கம்! நான் ORIS. உங்களுக்கு எப்படி உதவலாம்?', 'Namaskaram! Njan ORIS aanu. Enthaanu help venam?']) assert.equal(badReply(s), null, s);
});
await t('learning / mood messages do not trigger the identity-risk buffer', () => {
  for (const s of ['explain what a variable is', 'i am so tired, my exam is tomorrow', 'mathematics padikkan ariyilla', 'क्या आप मुझे सिखा सकते हैं?']) assert.ok(!isRiskyInput([s]), s);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
