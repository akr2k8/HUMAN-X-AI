import { supabase } from '../lib/supabase';

export type Role = 'user' | 'assistant';
/** Must match worker/limits.ts and the database (messages.content <= 20000). */
export const MAX_MESSAGE_CHARS = 20000;
export interface Source { title: string; url: string; domain?: string; date?: string }
export interface Msg { id: string; role: Role; content: string; error?: boolean; at?: number; sources?: Source[]; note?: string; cut?: boolean; image?: string; pic?: string; noRetry?: boolean }
/** Must match MAX_PROMPT in worker/image.ts. */
export const MAX_PICTURE_CHARS = 1000;
export interface Conv { id: string; title: string; updated_at: string }
export interface Credits { balance: number; per_image: number; free_grant: number }

const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

export class ChatError extends Error {
  constructor(message: string, public code: string) { super(message); }
}

/** Sends the conversation to ORIS's server and calls onText for every piece that arrives. */
export async function streamChat(history: { role: Role; content: string }[], onText: (t: string) => void, signal: AbortSignal, onSources?: (s: Source[]) => void, onNote?: (n: string) => void, onCut?: () => void) {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = data.session?.access_token;
  if (!token) throw new ChatError('Please sign in again to chat with ORIS.', 'not_signed_in');
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, 'x-public-key': KEY || '' },
      body: JSON.stringify({ messages: history, now: new Date().toString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, name: localStorage.getItem('hx-name') || '' }),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ChatError('No internet connection, or ORIS is not reachable. Please check and try again.', 'network');
  }
  // The server counts today's messages and sends used/limit back in headers. Show them as-is.
  const used = Number(res.headers.get('x-used')), limit = Number(res.headers.get('x-limit'));
  if (res.ok && Number.isFinite(used) && used > 0 && Number.isFinite(limit) && limit > 0) {
    window.dispatchEvent(new CustomEvent('oris-usage', { detail: { used, limit } }));
  }
  if (!res.ok) {
    let m = 'ORIS could not answer right now. Please try again.', c = 'failed';
    try { const j = await res.json(); m = j.message || m; c = j.error || c; } catch { /* not json */ }
    throw new ChatError(m, c);
  }
  const reader = res.body?.getReader();
  if (!reader) throw new ChatError('ORIS sent an empty answer.', 'empty');
  const dec = new TextDecoder();
  let buf = '', got = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const ev = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
      if (!ev.startsWith('data:')) continue;
      const d = ev.slice(5).trim();
      if (d === '[DONE]') continue;
      try {
        const j = JSON.parse(d);
        if (Array.isArray(j.src)) onSources?.(j.src.filter((s: Source) => s && /^https?:\/\//.test(s.url)).slice(0, 5).map((s: Source) => ({ title: String(s.title || s.url).slice(0, 140), url: s.url, domain: s.domain ? String(s.domain).slice(0, 80) : undefined, date: s.date ? String(s.date).slice(0, 10) : undefined })));
        if (j.cut === true) onCut?.();
        if (typeof j.note === 'string') onNote?.(j.note.slice(0, 120));
        const t = j.t as string; if (t) { got = true; onText(t); }
      } catch { /* ignore */ }
    }
  }
  if (!got) throw new ChatError('ORIS sent an empty answer. Please try again.', 'empty');
}

/** Asks the server to make one picture. The server checks the account and takes the credits; this only asks. */
export async function makeImage(prompt: string): Promise<{ image: string; balance: number }> {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = data.session?.access_token;
  if (!token) throw new ChatError('Please sign in again to make pictures.', 'not_signed_in');
  let res: Response;
  try {
    res = await fetch('/api/image', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, 'x-public-key': KEY || '' }, body: JSON.stringify({ prompt }) });
  } catch {
    throw new ChatError('No internet connection, or ORIS is not reachable. Check your credits before you try again.', 'network');
  }
  let j: { image?: string; balance?: number; message?: string; error?: string } = {};
  try { j = await res.json(); } catch { /* not json */ }
  if (!res.ok || typeof j.image !== 'string' || !j.image.startsWith('data:image/')) throw new ChatError(j.message || 'The picture could not be made. Please try again.', j.error || 'failed');
  return { image: j.image, balance: Number(j.balance) };
}

export async function listConversations(): Promise<Conv[]> {
  const { data } = (await supabase?.from('conversations').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(60)) ?? { data: [] };
  return (data as Conv[]) ?? [];
}
export async function loadMessages(id: string): Promise<Msg[]> {
  const { data } = (await supabase?.from('messages').select('id,role,content').eq('conversation_id', id).order('created_at', { ascending: true })) ?? { data: [] };
  return (data as Msg[]) ?? [];
}
export async function createConversation(userId: string, title: string): Promise<Conv | null> {
  const { data } = (await supabase?.from('conversations').insert({ user_id: userId, title: title.slice(0, 48) }).select('id,title,updated_at').single()) ?? { data: null };
  return data as Conv | null;
}
export async function saveMessage(userId: string, conversationId: string, role: Role, content: string) {
  await supabase?.from('messages').insert({ user_id: userId, conversation_id: conversationId, role, content });
  await supabase?.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
}
export async function deleteConversation(id: string) { await supabase?.from('conversations').delete().eq('id', id); }
export async function deleteAllConversations(userId: string) { await supabase?.from('conversations').delete().eq('user_id', userId); }
export async function getCredits(): Promise<Credits | null> {
  const { data, error } = (await supabase?.rpc('get_credits')) ?? { data: null, error: true };
  if (error || !data || !(data as { ok?: boolean }).ok) return null;
  return data as Credits;
}
