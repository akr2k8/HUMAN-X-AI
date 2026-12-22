import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import * as api from './api';
import type { Conv, Msg } from './api';
import { Md } from './md';
import { CreditsChip, CreditsPanel, LowCreditsBar, useCredits } from './credits';
import { go } from '../site/router';
import OrisLogin from './OrisLogin';

const uid = () => Math.random().toString(36).slice(2);
const WELCOME = "Hello. I'm ORIS, your AI companion. What would you like to explore today?";
const CHIPS = ['Tell me about AKR Genesis', 'Help me learn something new', 'Explain a topic simply', 'Help me write something'];
const SUPPORT = 'mailto:akr.genesis0@gmail.com?subject=' + encodeURIComponent('Help & Support - ORIS');

export default function OrisApp() {
  const { user, loading, recovering } = useAuth();
  useEffect(() => { if (user && !recovering && location.pathname === '/login') go('/oris'); }, [user, recovering]);
  useEffect(() => { document.title = 'ORIS | AKR Genesis'; return () => { document.title = 'AKR Genesis'; }; }, []);
  if (loading) return <div className="grid min-h-[100dvh] place-items-center bg-[#07080c] text-white/50">Loading…</div>;
  if (!user || recovering) return <OrisLogin />;
  return <Chat />;
}

function Chat() {
  const { user, signOut } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [cid, setCid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [side, setSide] = useState(false); // sidebar open (phone)
  const [online, setOnline] = useState(navigator.onLine);
  const credits = useCredits();
  const [panel, setPanel] = useState(false);
  const [barOff, setBarOff] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const userId = user?.id ?? '';
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'you';

  useEffect(() => { try { localStorage.setItem('hx-name', name); } catch { /* ignore */ } }, [name]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); abort.current?.abort(); };
  }, []);
  const refresh = useCallback(async () => setConvs(await api.listConversations()), []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (msgs.length) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);
  useEffect(() => { const b = box.current; if (!b) return; b.style.height = 'auto'; b.style.height = Math.min(b.scrollHeight, 180) + 'px'; }, [text]);

  const newChat = () => { abort.current?.abort(); setCid(null); setMsgs([]); setBusy(false); setSide(false); box.current?.focus(); };
  const open = async (id: string) => { abort.current?.abort(); setBusy(false); setCid(id); setSide(false); setMsgs(await api.loadMessages(id)); };
  const remove = async (id: string) => { await api.deleteConversation(id); if (id === cid) newChat(); setConvs((c) => c.filter((x) => x.id !== id)); };

  const send = async (raw?: string, retryFrom?: Msg[]) => {
    const content = raw ?? text; // exactly as typed or pasted (never cut or changed)
    if (!retryFrom && (!content.trim() || busy || content.length > api.MAX_MESSAGE_CHARS)) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content, at: Date.now() }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '', at: Date.now() };
    setMsgs([...base, ai]); setText(''); setBusy(true);
    let id = cid;
    const patch = (f: (m: Msg) => Msg) => setMsgs((m) => m.map((x) => (x.id === ai.id ? f(x) : x)));
    try {
      if (!retryFrom) {
        if (!id) { const c = await api.createConversation(userId, content); if (c) { id = c.id; setCid(c.id); setConvs((x) => [c, ...x]); } }
        if (id) void api.saveMessage(userId, id, 'user', content);
      }
      const ctl = new AbortController(); abort.current = ctl;
      let acc = '';
      await api.streamChat(base.map((m) => ({ role: m.role, content: m.content })), (piece) => { acc += piece; patch((x) => ({ ...x, content: acc })); },
        ctl.signal, (src) => patch((x) => ({ ...x, sources: src })), (note) => patch((x) => ({ ...x, note })), () => patch((x) => ({ ...x, cut: true })));
      if (id) void api.saveMessage(userId, id, 'assistant', acc.trim());
    } catch (e) {
      if ((e as Error).name === 'AbortError') setMsgs((m) => m.filter((x) => x.id !== ai.id || x.content));
      else patch((x) => ({ ...x, content: (e as Error).message || 'Something went wrong.', error: true }));
    } finally { setBusy(false); }
  };

  const over = text.length > api.MAX_MESSAGE_CHARS;
  const clock = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

  const Sidebar = (
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-[17rem] flex-col border-r border-white/10 bg-[#0a0b10] transition-transform md:static md:translate-x-0 ${side ? 'translate-x-0' : '-translate-x-full'}`} aria-label="Conversations">
      <div className="flex items-center gap-3 px-4 py-4">
        <a href="/" aria-label="AKR Genesis home"><img src="/site/mark-light.webp" alt="" width="936" height="844" className="h-9 w-auto" /></a>
        <span className="font-display text-xl tracking-[0.3em] text-gold">ORIS</span>
      </div>
      <button onClick={newChat} className="mx-3 mb-2 rounded-xl border border-gold/40 px-3 py-2.5 text-left text-sm text-gold transition hover:bg-gold/10">＋ New conversation</button>
      <div className="px-4 pb-1 pt-3 text-[10px] tracking-[0.25em] text-white/40">HISTORY</div>
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {convs.length === 0 && <p className="px-3 py-2 text-xs text-white/40">No conversations yet.</p>}
        {convs.map((c) => (
          <div key={c.id} className={`group flex items-center rounded-lg ${c.id === cid ? 'bg-white/10' : 'hover:bg-white/5'}`}>
            <button onClick={() => open(c.id)} className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-white/85">{c.title}</button>
            <button onClick={() => remove(c.id)} aria-label={`Delete ${c.title}`} className="px-3 text-white/30 hover:text-red-300">✕</button>
          </div>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-white/10 p-3 text-sm">
        <div className="truncate px-3 pb-1 text-xs text-white/50">{user?.email}</div>
        <a href={SUPPORT} className="block rounded-lg px-3 py-2 text-white/80 hover:bg-white/5">Help &amp; support</a>
        <a href="/" className="block rounded-lg px-3 py-2 text-white/80 hover:bg-white/5">← AKR Genesis</a>
        <button onClick={() => { void signOut(); }} className="block w-full rounded-lg px-3 py-2 text-left text-white/60 hover:bg-white/5">Log out</button>
        <button onClick={async () => { if (confirm('Delete ALL your conversations? This cannot be undone.')) { await api.deleteAllConversations(userId); newChat(); setConvs([]); } }} className="block w-full rounded-lg px-3 py-2 text-left text-xs text-red-300/70 hover:bg-white/5">Delete all my conversations</button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-[100dvh] bg-[#07080c] text-white">
      {Sidebar}
      {side && <button aria-label="Close menu" className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={() => setSide(false)} />}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-white/10 px-3 py-3 md:px-6">
          <button onClick={() => setSide(true)} className="grid h-10 w-10 place-items-center rounded-lg border border-white/15 md:hidden" aria-label="Open menu">☰</button>
          <div className="leading-tight"><div className="font-display tracking-[0.25em] text-gold">ORIS</div><div className="text-[11px] text-white/50">Your AI Companion</div></div>
          <CreditsChip bal={credits.bal} low={credits.low} onClick={() => setPanel(true)} />
          {!online && <span className={`${credits.bal === null ? 'ml-auto ' : ''}text-xs text-red-300`}>Offline</span>}
        </header>
        {credits.low && !barOff && <LowCreditsBar onOpen={() => setPanel(true)} onClose={() => setBarOff(true)} />}
        {panel && credits.bal !== null && <CreditsPanel bal={credits.bal} low={credits.low} onClose={() => setPanel(false)} />}

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 md:px-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {msgs.length === 0 && (
              <div className="py-10 text-center md:py-20">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold/50 font-display text-xl text-gold shadow-[0_0_30px_rgba(217,178,95,.25)]">O</div>
                <h2 className="mx-auto mt-5 max-w-md text-xl text-white/90">{WELCOME}</h2>
                <div className="mt-6 flex flex-wrap justify-center gap-2">{CHIPS.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-cyan/60 hover:text-white">{c}</button>)}</div>
              </div>
            )}
            {msgs.map((m) => {
              const mine = m.role === 'user';
              const last = m.id === msgs[msgs.length - 1]?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'gap-3'}`}>
                  {!mine && <div className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/50 font-display text-xs text-gold">O</div>}
                  <div className={`min-w-0 max-w-[92%] break-words leading-relaxed ${mine ? 'whitespace-pre-wrap rounded-2xl bg-[#1a1d27] px-4 py-2.5' : m.error ? 'rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-red-100' : 'pt-1 text-white/90'}`}>
                    {m.content
                      ? (mine || m.error ? m.content : <Md text={m.content} sources={m.sources} />)
                      : <span className="inline-flex gap-1 text-cyan" role="status" aria-label="ORIS is thinking"><i className="h-2 w-2 animate-bounce rounded-full bg-current" /><i className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:.15s]" /><i className="h-2 w-2 animate-bounce rounded-full bg-current [animation-delay:.3s]" /></span>}
                    {m.sources && m.sources.length > 0 && m.content && (
                      <div className="mt-3 border-t border-white/10 pt-2 text-xs">
                        <div className="text-cyan">Searched the web · sources</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">{m.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="max-w-full truncate rounded-full border border-white/20 px-2.5 py-0.5 text-white/70 hover:border-cyan/60">{i + 1}. {s.title}{s.domain ? ` · ${s.domain}` : ''}{s.date ? ` · ${s.date}` : ''}</a>)}</div>
                      </div>
                    )}
                    {m.cut && m.content && !busy && last && (
                      <div className="mt-2 text-sm text-gold">This answer reached the length limit and is not finished. <button onClick={() => send('Please continue exactly where you stopped. Do not repeat anything.')} className="ml-1 rounded-full border border-cyan/60 px-3 py-0.5 text-cyan hover:bg-cyan/10">Continue ▸</button></div>
                    )}
                    {m.note && m.content && <div className="mt-2 text-xs text-gold">Live search did not run: {m.note}</div>}
                    {m.error && <button onClick={() => { const i = msgs.findIndex((x) => x.id === m.id); void send(undefined, msgs.slice(0, i)); }} className="mt-2 block text-xs text-gold underline">Try again</button>}
                    {m.at && m.content && !m.error && <div className={`mt-1 text-[10px] text-white/35 ${mine ? 'text-right' : ''}`}>{clock(m.at)}</div>}
                  </div>
                </div>
              );
            })}
            <div ref={bottom} />
          </div>
        </div>

        <div className="px-3 pb-3 md:px-6 md:pb-5">
          <div className="mx-auto max-w-3xl">
            {text.length > api.MAX_MESSAGE_CHARS * 0.8 && (
              <p className={`mb-1 text-right text-[11px] ${over ? 'text-red-300' : 'text-white/60'}`} role={over ? 'alert' : undefined}>
                {text.length.toLocaleString('en-US')} / {api.MAX_MESSAGE_CHARS.toLocaleString('en-US')}{over ? ` · ${(text.length - api.MAX_MESSAGE_CHARS).toLocaleString('en-US')} too many. Please split it into more than one message. Nothing was cut.` : ''}
              </p>
            )}
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 rounded-3xl border border-white/15 bg-[#0e1016] p-2 shadow-[0_0_30px_rgba(79,216,232,.08)] focus-within:border-cyan/50">
              <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Message ORIS…" aria-label="Message to ORIS"
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
                className="max-h-44 min-h-[2.75rem] flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-white/40" />
              {busy
                ? <button type="button" onClick={() => abort.current?.abort()} className="h-11 shrink-0 rounded-full border border-white/40 px-4 text-sm">Stop</button>
                : <button type="submit" disabled={!text.trim() || over} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-lg text-black disabled:opacity-30" aria-label="Send">➤</button>}
            </form>
            <p className="mt-2 text-center text-[11px] text-white/35">ORIS can make mistakes. Check important facts. Daily limit: 40 messages. AKR Genesis © All Rights Reserved.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
