// Server-side founder check. The chat NEVER grants a role: only a row in public.founders (added by hand by the project owner) can.
// Nothing calls this for ORIS's chat yet (no founder powers exist at launch). Founder Mode will call it before every privileged action.
// It needs the service-role key, which must exist ONLY as a Cloudflare Secret (SUPABASE_SERVICE_ROLE_KEY), never in the website or in GitHub.
interface RoleEnv { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY?: string }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function serviceRpc(env: RoleEnv, name: string, body: unknown): Promise<unknown> {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('no service key');
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, { method: 'POST', headers: { authorization: `Bearer ${key}`, apikey: key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`rpc ${name} ${r.status}`);
  return r.json();
}

/** Fails CLOSED: any error, missing key or odd id means "not a founder". */
export async function isFounder(env: RoleEnv, userId: string): Promise<boolean> {
  if (!UUID.test(userId)) return false;
  try { return (await serviceRpc(env, 'is_founder', { p_user: userId })) === true; } catch { return false; }
}

/** Writes to the append-only admin log. Returns false when it could not be written (callers must then refuse the action). */
export async function audit(env: RoleEnv, actor: string | null, action: string, ok: boolean, detail: Record<string, unknown> = {}): Promise<boolean> {
  try { await serviceRpc(env, 'log_audit', { p_actor: actor && UUID.test(actor) ? actor : null, p_action: action, p_ok: ok, p_detail: detail }); return true; } catch { return false; }
}
