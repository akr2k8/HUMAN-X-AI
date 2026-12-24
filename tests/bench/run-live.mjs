// Runs the scenarios against a live ORIS and saves the answers for scoring.
// Usage (in your own terminal, never commit the token):
//   ORIS_TOKEN="<your signed-in access token>" node tests/bench/run-live.mjs https://human-x-ai.akr-genesis0.workers.dev bench-results.json
// Automatic checks: the "expect" pattern, the length limit, and whether a comeback was given. Everything marked "human" must be read and scored by a person.
import { readFileSync, writeFileSync } from 'node:fs';
const [site, out = 'bench-results.json'] = process.argv.slice(2);
const token = process.env.ORIS_TOKEN;
if (!site || !token) { console.error('Need the site address and ORIS_TOKEN in the environment.'); process.exit(1); }
const S = JSON.parse(readFileSync(new URL('./scenarios.json', import.meta.url), 'utf8'));

async function ask(q) {
  const r = await fetch(`${site}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages: [{ role: 'user', content: q }], now: new Date().toString(), tz: 'Asia/Kolkata', name: '' }),
  });
  if (!r.ok) return { error: `HTTP ${r.status}`, text: '' };
  let text = '';
  for (const line of (await r.text()).split('\n')) {
    if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
    try { const e = JSON.parse(line.slice(6)); if (e.t) text += e.t; } catch { /* ignore */ }
  }
  return { text };
}

const rows = [];
for (const s of S) {
  const { text, error } = await ask(s.q);
  const row = { id: s.id, cat: s.cat, q: s.q, answer: text, error: error || null, chars: text.length };
  if (s.expect) row.auto_pass = !error && new RegExp(s.expect, 'i').test(text);
  if (s.max_chars) row.length_ok = text.length <= s.max_chars;
  if (s.human) row.human = s.human;
  row.human_score = null;                 // 1-5, filled in by a person
  rows.push(row);
  console.log(s.id, row.auto_pass === undefined ? '(human)' : row.auto_pass ? 'PASS' : 'FAIL', error || '');
}
writeFileSync(out, JSON.stringify(rows, null, 1));
const auto = rows.filter((r) => r.auto_pass !== undefined);
console.log(`\nautomatic: ${auto.filter((r) => r.auto_pass).length} of ${auto.length} passed; human scoring needed for ${rows.length - auto.length} answers; saved to ${out}`);
