// Tests for "change the last picture" and for the one-sentence expansion. Run: npx --yes tsx tests/picture-text.test.ts
import assert from 'node:assert/strict';
import { pictureRequest } from '../src/oris/pictureText';
import { expand, CHAT_MODEL, type ImageDeps } from '../worker/image';

let pass = 0, fail = 0;
const t = async (n: string, f: () => unknown) => { try { await f(); pass++; console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, '\n     ', String((e as Error).message).split('\n')[0]); } };

await t('a new picture request is sent unchanged', () => assert.equal(pictureRequest('a red fox in snow', 'tree image'), 'a red fox in snow'));
await t('"add a monkey on that tree" carries the last picture description', () =>
  assert.equal(pictureRequest('add a monkey on that tree', 'a tall tree with green leaves'), 'a tall tree with green leaves. Change it: add a monkey on that tree'));
await t('no last picture: the words are sent unchanged', () => assert.equal(pictureRequest('add a monkey', undefined), 'add a monkey'));
await t('the carried description is capped at 300 characters', () => {
  const long = 'x'.repeat(500);
  assert.equal(pictureRequest('add a bird', long), 'x'.repeat(300) + '. Change it: add a bird');
});
await t('expansion: a clear sentence from the chat model is used', async () => {
  const deps = { ai: async (m: string) => (m === CHAT_MODEL ? { response: 'A tall tree with green leaves under a blue sky.' } : {}) } as unknown as ImageDeps;
  assert.equal(await expand('tree image', deps), 'A tall tree with green leaves under a blue sky.');
});
await t('expansion: a failing chat model returns null (the checked words are used)', async () => {
  const deps = { ai: async () => { throw new Error('down'); } } as unknown as ImageDeps;
  assert.equal(await expand('tree image', deps), null);
});
await t('expansion: a sentence with a blocked word is rejected', async () => {
  const deps = { ai: async () => ({ response: 'a naked person in a field' }) } as unknown as ImageDeps;
  assert.equal(await expand('field image', deps), null);
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
