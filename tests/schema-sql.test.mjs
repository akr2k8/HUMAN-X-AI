// Tests supabase/schema.sql, search.sql and hardening.sql on a throw-away in-memory Postgres (PGlite).
// Run: PGLITE=/path/to/@electric-sql/pglite node tests/schema-sql.test.mjs
import fs from 'fs';
const { PGlite } = await import(process.env.PGLITE || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users(id uuid primary key, email text);
create role anon; create role authenticated; create role service_role;
grant usage on schema public, auth to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;`);
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b';
await db.exec(`insert into auth.users values ('${A}','a@example.com'),('${B}','b@example.com')`);
for (const f of ['schema', 'search', 'hardening']) { const s = fs.readFileSync(new URL(`../supabase/${f}.sql`, import.meta.url), 'utf8'); await db.exec(s); await db.exec(s); }   // twice = must be safe
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', n); };
const as = async (role, uid, q) => { await db.exec(`reset role; select set_config('test.uid','${uid || ''}',false); set role ${role}`); try { return { rows: (await db.query(q)).rows }; } catch (e) { return { err: String(e.message) }; } finally { await db.exec('reset role'); } };

// chat history isolation
const c1 = (await as('authenticated', A, `insert into public.conversations(user_id,title) values ('${A}','A chat') returning id`)).rows[0].id;
ok('A can create own conversation', !!c1);
ok('B cannot create a conversation as A', !!(await as('authenticated', B, `insert into public.conversations(user_id) values ('${A}')`)).err);
ok('B cannot see A conversations', (await as('authenticated', B, 'select * from public.conversations')).rows.length === 0);
ok('B cannot add a message into A conversation', !!(await as('authenticated', B, `insert into public.messages(conversation_id,user_id,role,content) values ('${c1}','${B}','user','hi')`)).err);
ok('B cannot add a message as A', !!(await as('authenticated', B, `insert into public.messages(conversation_id,user_id,role,content) values ('${c1}','${A}','user','hi')`)).err);
ok('A can add a message', !(await as('authenticated', A, `insert into public.messages(conversation_id,user_id,role,content) values ('${c1}','${A}','user','hi')`)).err);
ok('message over 20,000 characters is refused', !!(await as('authenticated', A, `insert into public.messages(conversation_id,user_id,role,content) values ('${c1}','${A}','user','${'x'.repeat(20001)}')`)).err);
ok('B cannot delete A conversation (0 rows)', (await as('authenticated', B, `delete from public.conversations where id='${c1}' returning id`)).rows.length === 0);
ok('anon cannot read conversations', !!(await as('anon', '', 'select * from public.conversations')).err);

// credits
ok('A gets exactly 20 credits', (await as('authenticated', A, 'select public.get_credits() r')).rows[0].r.balance === 20);
for (let i = 0; i < 3; i++) await as('authenticated', A, 'select public.get_credits()');
ok('asking again never adds credits', (await as('authenticated', A, 'select public.get_credits() r')).rows[0].r.balance === 20);
ok('A cannot edit own balance', !!(await as('authenticated', A, `update public.credits set balance=999 where user_id='${A}'`)).err);
ok('A cannot insert credits', !!(await as('authenticated', A, `insert into public.credits(user_id,balance) values ('${A}',999)`)).err);
ok('A cannot edit the ledger', !!(await as('authenticated', A, `delete from public.credit_ledger`)).err);
ok('A cannot call spend_credits', !!(await as('authenticated', A, `select public.spend_credits('${A}',4)`)).err);
ok('A cannot call grant_credits', !!(await as('authenticated', A, `select public.grant_credits('${A}',100,'x')`)).err);
ok('anon cannot call get_credits', !!(await as('anon', '', 'select public.get_credits()')).err);
ok('B sees only own credits, never A', (await as('authenticated', B, 'select user_id from public.credits')).rows.every((x) => x.user_id === B));
let r = (await as('service_role', '', `select public.spend_credits('${A}',4,'img1') r`)).rows[0].r;
ok('server spends 4 → 16 left', r.ok && r.balance === 16);
for (let i = 0; i < 4; i++) r = (await as('service_role', '', `select public.spend_credits('${A}',4,'img') r`)).rows[0].r;
ok('server spends down to 0', r.ok && r.balance === 0);
r = (await as('service_role', '', `select public.spend_credits('${A}',4,'img') r`)).rows[0].r;
ok('cannot go below zero', !r.ok && r.reason === 'not_enough');
ok('signup_grant cannot be granted again', (await as('service_role', '', `select public.grant_credits('${A}',20,'signup_grant') r`)).rows[0].r.ok === false);

// daily limit
for (let i = 0; i < 3; i++) await as('authenticated', B, 'select public.use_chat_message(3)');
ok('4th message of a limit of 3 is refused', (await as('authenticated', B, 'select public.use_chat_message(3) r')).rows[0].r.ok === false);
ok('user cannot touch usage_daily', !!(await as('authenticated', B, 'update public.usage_daily set chat_count=0')).err);
ok('user cannot touch search_usage', !!(await as('authenticated', B, 'delete from public.search_usage')).err);

// picture tries
const tryq = (u, ul, sc) => `select public.use_image_try('${u}',${ul},${sc}) r`;
ok('users cannot call use_image_try', !!(await as('authenticated', A, tryq(A, 99, 99))).err);
ok('users cannot touch image_usage', !!(await as('authenticated', A, 'delete from public.image_usage')).err);
ok('server counts a try', (await as('service_role', '', tryq(A, 2, 3))).rows[0].r.ok === true);
await as('service_role', '', tryq(A, 2, 3));
ok('per-person daily limit holds', (await as('service_role', '', tryq(A, 2, 3))).rows[0].r.reason === 'user_limit');
await as('service_role', '', tryq(B, 2, 3));
ok('site-wide daily limit holds', (await as('service_role', '', tryq(B, 2, 3))).rows[0].r.reason === 'site_limit');

// row caps
await db.exec(`reset role; insert into public.conversations(user_id) select '${B}' from generate_series(1,300)`);
ok('conversation cap: the 301st is refused', !!(await as('authenticated', B, `insert into public.conversations(user_id) values ('${B}')`)).err);
ok('cap_user_rows cannot be called by users', !!(await as('authenticated', B, 'select public.cap_user_rows()')).err);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
