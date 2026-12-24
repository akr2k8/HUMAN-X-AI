// Checks the benchmark list itself and the comeback rules (no AI needed). Run: npx tsx tests/bench/check-local.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { comebackState } from '../../worker/roast';

const S = JSON.parse(readFileSync(new URL('./scenarios.json', import.meta.url), 'utf8')) as
  { id: string; cat: string; q: string; expect?: string; comeback?: boolean; human?: string; max_chars?: number }[];
let fail = 0;
const ok = (n: string, f: () => void) => { try { f(); console.log('ok  ', n); } catch (e) { fail++; console.log('FAIL', n, String((e as Error).message).slice(0, 160)); } };
ok('ids are unique', () => assert.equal(new Set(S.map((s) => s.id)).size, S.length));
ok('every scenario has a question', () => S.forEach((s) => assert.ok(s.q.length > 1, s.id)));
ok('every regex in expect compiles', () => S.forEach((s) => s.expect && new RegExp(s.expect, 'i')));
ok('comeback rules match the list', () => S.filter((s) => s.comeback !== undefined).forEach((s) =>
  assert.equal(comebackState(s.q).on, s.comeback, `${s.id}: ${s.q}`)));
console.log(`\ncases: ${S.length}; by category: ${JSON.stringify(S.reduce((a: Record<string, number>, s) => (a[s.cat] = (a[s.cat] || 0) + 1, a), {}))}`);
process.exit(fail ? 1 : 0);
