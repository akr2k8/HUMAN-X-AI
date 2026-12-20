// Tests supabase/founder.sql on a throw-away in-memory Postgres (PGlite). Needs: npm i @electric-sql/pglite (in a scratch folder, not in the project).
// Run: node tests/founder-sql.test.mjs   (set PGLITE to the pglite module path if needed)
import fs from 'fs';
const { PGlite } = await import(process.env.PGLITE || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users(id uuid primary key, email text);
create role anon; create role authenticated; create role service_role;
grant usage on schema public, auth to anon, authenticated, service_role;`);
const A = '00000000-0000-0000-0000-000000000001', B = '00000000-0000-0000-0000-000000000002';
await db.exec(`insert into auth.users values ('${A}','founder@example.com'),('${B}','visitor@example.com')`);
const sql = fs.readFileSync(new URL('../supabase/founder.sql', import.meta.url), 'utf8');
await db.exec(sql); await db.exec(sql);                    // running twice must be safe
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : (fail++, console.log('FAIL', n)); console.log(c ? 'ok  ' : 'FAIL', n); };
const denied = async (role, q) => { await db.exec(`reset role; set role ${role}`); try { await db.query(q); return false; } catch { return true; } finally { await db.exec('reset role'); } };
const val = async (role, q) => { await db.exec(`reset role; set role ${role}`); try { return (await db.query(q)).rows[0]; } finally { await db.exec('reset role'); } };

await db.exec(`insert into public.founders(user_id,note) select id,'founder' from auth.users where email='founder@example.com'`);   // the owner adds the founder by hand
for (const role of ['anon', 'authenticated']) {
  ok(`${role} cannot read founders`, await denied(role, 'select * from public.founders'));
  ok(`${role} cannot add itself to founders`, await denied(role, `insert into public.founders(user_id) values ('${B}')`));
  ok(`${role} cannot read audit_log`, await denied(role, 'select * from public.audit_log'));
  ok(`${role} cannot write audit_log`, await denied(role, `insert into public.audit_log(action,ok) values ('x',true)`));
  ok(`${role} cannot call is_founder`, await denied(role, `select public.is_founder('${A}')`));
  ok(`${role} cannot call log_audit`, await denied(role, `select public.log_audit(null,'x',true)`));
}
ok('server: founder account is a founder', (await val('service_role', `select public.is_founder('${A}') r`)).r === true);
ok('server: normal account is NOT a founder', (await val('service_role', `select public.is_founder('${B}') r`)).r === false);
ok('server: random id is NOT a founder', (await val('service_role', `select public.is_founder('00000000-0000-0000-0000-0000000000ff') r`)).r === false);
await db.exec('set role service_role'); await db.query(`select public.log_audit('${B}','login_attempt',false,'{"why":"test"}'::jsonb)`); await db.exec('reset role');
ok('server can write the audit log', (await db.query('select count(*)::int c from public.audit_log')).rows[0].c === 1);
let blocked = 0; for (const q of [`update public.audit_log set ok=true`, `delete from public.audit_log`, `truncate public.audit_log`]) { try { await db.query(q); } catch { blocked++; } }
ok('audit log: update, delete and truncate are all blocked (even for the owner)', blocked === 3);
ok('audit log still has its row', (await db.query('select count(*)::int c from public.audit_log')).rows[0].c === 1);
let big = false; try { await db.query(`insert into public.audit_log(action,ok) values ('${'x'.repeat(81)}',true)`); } catch { big = true; }
ok('audit action longer than 80 chars is refused', big);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
