import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth';
import type { AllyMode } from '../components/AllyPlayer';
import * as api from './api';
import type { Conv, Credits, Msg } from './api';

const SUPPORT = 'mailto:akr.genesis0@gmail.com?subject=' + encodeURIComponent('Help & Support - HUMAN X AI');
const CHIPS: [string, string][] = [
  ['🚀 About AKR Genesis', 'Tell me about AKR Genesis.'],
  ['🤖 Meet ALLY', 'Who are you, ALLY? What can you do for me?'],
  ['💡 What is HUMAN X AI?', 'What is HUMAN X AI?'],
  ['✨ Help me learn', 'Help me learn something new today. Ask me what I am curious about.'],
];
const uid = () => Math.random().toString(36).slice(2);
const hoursLeft = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600000));

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text.replace(/[*_`#]/g, ''));
  u.pitch = 1.8; u.rate = 1.02;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

type Panel = null | 'profile' | 'subs' | 'settings';

export default function ChatApp({ onClose, onMode }: { onClose: () => void; onMode: (m: AllyMode) => void }) {
  const { user, signOut } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [cid, setCid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [aloud, setAloud] = useState(() => { try { return localStorage.getItem('hx-aloud') === '1'; } catch { return false; } });
  const [online, setOnline] = useState(navigator.onLine);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const userId = user?.id ?? '';
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || 'friend';

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.chat = '1';
    document.body.style.overflow = 'hidden';
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { delete html.dataset.chat; document.body.style.overflow = ''; window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('keydown', esc); abort.current?.abort(); speechSynthesis?.cancel?.(); onMode('life'); };
  }, [onClose, onMode]);

  const refresh = useCallback(async () => { setConvs(await api.listConversations()); setCredits(await api.getCredits()); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);
  useEffect(() => { onMode(busy ? (msgs[msgs.length - 1]?.content ? 'talk' : 'think') : text.trim() ? 'listen' : 'life'); }, [busy, text, msgs, onMode]);

  const newChat = () => { abort.current?.abort(); setCid(null); setMsgs([]); setDrawer(false); setBusy(false); box.current?.focus(); };
  const open = async (id: string) => { abort.current?.abort(); setBusy(false); setCid(id); setDrawer(false); setMsgs(await api.loadMessages(id)); };
  const remove = async (id: string) => { await api.deleteConversation(id); if (id === cid) newChat(); setConvs((c) => c.filter((x) => x.id !== id)); };

  const send = async (raw?: string, retryFrom?: Msg[]) => {
    const content = (raw ?? text).trim();
    if (!retryFrom && (!content || busy)) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '' };
    setMsgs([...base, ai]); setText(''); setBusy(true);
    let id = cid;
    try {
      if (!retryFrom) {
        if (!id) { const c = await api.createConversation(userId, content); if (c) { id = c.id; setCid(c.id); setConvs((x) => [c, ...x]); } }
        if (id) api.saveMessage(userId, id, 'user', content);
      }
      const ctl = new AbortController(); abort.current = ctl;
      let acc = '';
      await api.streamChat(base.map((m) => ({ role: m.role, content: m.content })), (t) => { acc += t; setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, content: acc } : x))); }, ctl.signal);
      if (id) api.saveMessage(userId, id, 'assistant', acc);
      if (aloud) speak(acc);
      setCredits(await api.getCredits());
    } catch (e) {
      if ((e as Error).name === 'AbortError') { setMsgs((m) => m.filter((x) => x.id !== ai.id || x.content)); }
      else setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, content: (e as Error).message || 'Something went wrong.', error: true } : x)));
    } finally { setBusy(false); }
  };
  const stop = () => abort.current?.abort();
  const toggleAloud = () => { const v = !aloud; setAloud(v); try { localStorage.setItem('hx-aloud', v ? '1' : '0'); } catch { /* ignore */ } if (!v) speechSynthesis?.cancel?.(); };

  const Side = (
    <nav className="flex h-full flex-col gap-1 p-4 text-sm">
      <div className="mb-3 font-display text-lg tracking-[0.25em] text-white">AKR <span className="text-white/60">GENESIS</span></div>
      <button onClick={newChat} className="rounded-xl border border-cyan/70 bg-cyan/10 px-4 py-3 text-left text-cyan shadow-[0_0_18px_rgba(79,216,232,.25)]">✦ New chat</button>
      <div className="mt-4 text-[10px] tracking-[0.3em] text-white/40">CHAT HISTORY</div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {convs.length === 0 && <p className="px-1 py-2 text-xs text-white/40">No chats yet. Say hello to ALLY!</p>}
        {convs.map((c) => (
          <div key={c.id} className={`group flex items-center rounded-lg ${c.id === cid ? 'bg-white/10' : 'hover:bg-white/5'}`}>
            <button onClick={() => open(c.id)} className="min-w-0 flex-1 truncate px-3 py-2 text-left text-white/80">{c.title}</button>
            <button onClick={() => remove(c.id)} aria-label="Delete chat" className="px-2 text-white/30 hover:text-red-300">✕</button>
          </div>
        ))}
      </div>
      <div className="mt-2 space-y-1 border-t border-white/10 pt-3">
        {([['profile', '👤 Profile'], ['subs', '👑 Subscriptions'], ['settings', '⚙ Settings']] as [Panel, string][]).map(([k, l]) => (
          <button key={k} onClick={() => { setPanel(k); setDrawer(false); }} className="block w-full rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/5">{l}</button>
        ))}
        <a href={SUPPORT} className="block rounded-lg px-3 py-2 text-white/80 hover:bg-white/5">🎧 Help &amp; Support</a>
        <button onClick={() => { signOut(); onClose(); }} className="block w-full rounded-lg px-3 py-2 text-left text-white/60 hover:bg-white/5">⎋ Log out</button>
      </div>
      <p className="pt-2 text-[10px] text-white/30">AKR Genesis © All Rights Reserved.</p>
    </nav>
  );

  const CreditsCard = (
    <div className="rounded-2xl border border-gold/60 bg-void/70 p-4 shadow-[0_0_24px_rgba(217,178,95,.18)]">
      <div className="text-xs text-white/60">Free Credits</div>
      <div className="mt-1 flex items-end gap-2"><span className="font-display text-4xl text-gold">{credits ? credits.balance : '–'}</span><span className="pb-1 text-xs text-white/50">/ 20</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-cyan" style={{ width: `${credits ? Math.min(100, (credits.balance / 20) * 100) : 0}%` }} /></div>
      <div className="mt-2 text-[11px] text-white/50">{credits ? `${Math.floor(credits.balance / 4)} image(s) · refreshes in about ${hoursLeft(credits.resets_at)}h` : 'Credits could not load.'}</div>
    </div>
  );
  const Tools = (
    <div className="rounded-2xl border border-cyan/25 bg-void/70 p-4 text-sm">
      <div className="mb-2 text-[10px] tracking-[0.3em] text-cyan">AI TOOLS</div>
      {[['🖼 Image generation', '4 credits per image', 'Next update'], ['🌐 Web search', 'For everyone', 'Next update'], ['🎬 Video generation', 'Premium only', 'Later']].map(([a, b, c]) => (
        <div key={a} className="flex items-center justify-between border-t border-white/5 py-2 first:border-0"><div><div className="text-white/85">{a}</div><div className="text-[11px] text-white/40">{b}</div></div><span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-white/50">{c}</span></div>
      ))}
    </div>
  );

  const ui = (
    <div className="chat-root fixed inset-0 z-[70] flex text-white" role="dialog" aria-label="Chat with ALLY">
      <aside className="hidden w-[250px] shrink-0 border-r border-white/10 bg-void/85 backdrop-blur-md lg:block">{Side}</aside>
      {drawer && <div className="fixed inset-0 z-10 flex lg:hidden"><div className="w-[82%] max-w-xs border-r border-white/10 bg-void">{Side}</div><button className="flex-1 bg-black/60" aria-label="Close menu" onClick={() => setDrawer(false)} /></div>}

      <div className="chat-ally-space hidden flex-1 min-[1400px]:block" aria-hidden="true" />

      <main className="flex min-w-0 flex-1 flex-col bg-void/90 backdrop-blur-sm xl:border-x xl:border-white/10 xl:bg-void/85 min-[1400px]:max-w-[620px] min-[1400px]:flex-none min-[1400px]:basis-[620px]">
        <header className="flex items-center gap-2 border-b border-white/10 px-3 py-3 sm:px-5">
          <button onClick={() => setDrawer(true)} className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs lg:hidden" aria-label="Open chat history">☰</button>
          <div className="min-w-0 flex-1"><div className="truncate font-display text-sm tracking-widest text-cyan"><span className="sm:hidden">ALLY</span><span className="hidden sm:inline">HUMAN X AI</span></div><div className="hidden truncate text-[11px] text-white/45 sm:block">Together for a Smarter Tomorrow</div></div>
          <span className="flex items-center gap-1.5 text-xs text-white/60"><i className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-400' : 'bg-red-400'}`} />{online ? 'Online' : 'Offline'}</span>
          <span className="rounded-full border border-gold/50 px-2.5 py-1 text-xs text-gold xl:hidden">✦ {credits ? credits.balance : '–'}</span>
          <button onClick={newChat} className="rounded-lg border border-cyan/50 px-3 py-1.5 text-xs text-cyan lg:hidden">New</button>
          <button onClick={onClose} className="rounded-lg border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:text-white" aria-label="Close chat">✕ CLOSE</button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
          {msgs.length === 0 && (
            <div className="mx-auto max-w-md pt-6 text-center sm:pt-12">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full border border-cyan/50 bg-cyan/10 text-2xl">🤖</div>
              <h2 className="font-display text-2xl">Hello, I'm <span className="text-cyan">ALLY</span>!</h2>
              <p className="mt-2 text-white/60">Hi {name}. Your AI companion at AKR Genesis. How can I help you today?</p>
            </div>
          )}
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            {msgs.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${m.role === 'user' ? 'border border-cyan/30 bg-cyan/10' : m.error ? 'border border-red-400/40 bg-red-500/10 text-red-100' : 'border border-white/10 bg-white/5'}`}>
                  {m.content || <span className="inline-flex gap-1 text-cyan" aria-label="ALLY is thinking"><i className="dot" /><i className="dot" style={{ animationDelay: '.15s' }} /><i className="dot" style={{ animationDelay: '.3s' }} /></span>}
                  {m.error && <button onClick={() => { const i = msgs.findIndex((x) => x.id === m.id); send(undefined, msgs.slice(0, i)); }} className="mt-2 block text-xs text-gold underline">Try again</button>}
                </div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
        </div>

        <div className="border-t border-white/10 px-3 pb-3 pt-2 sm:px-6">
          {msgs.length === 0 && (
            <div className="mx-auto mb-2 flex max-w-2xl flex-wrap gap-2">{CHIPS.map(([l, q]) => <button key={l} onClick={() => send(q)} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80 hover:border-cyan/60">{l}</button>)}</div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-cyan/40 bg-void/80 p-2 shadow-[0_0_22px_rgba(79,216,232,.15)]">
            <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000} placeholder="Ask anything to ALLY…" aria-label="Message to ALLY"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-white/35" />
            {busy ? <button type="button" onClick={stop} className="h-10 rounded-xl border border-white/30 px-4 text-sm">Stop</button>
              : <button type="submit" disabled={!text.trim()} className="h-10 rounded-xl bg-cyan px-5 text-sm font-medium text-void disabled:opacity-40" aria-label="Send">➤</button>}
          </form>
          <p className="mt-2 text-center text-[10px] text-white/30">ALLY is an AI and can make mistakes. Check important information.</p>
        </div>
      </main>

      <aside className="hidden w-[290px] shrink-0 space-y-4 overflow-y-auto border-l border-white/10 bg-void/85 p-4 backdrop-blur-md xl:block">
        {CreditsCard}{Tools}
        <div className="rounded-2xl border border-gold/50 bg-void/70 p-4 text-sm"><div className="text-gold">👑 ALLY X1 Premium</div><div className="mt-1 text-xs text-white/55">Unlimited premium features. ₹189 / month.</div><div className="mt-2 text-[11px] text-white/40">Payments are not open yet.</div></div>
      </aside>

      {panel && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/70 p-4" onClick={() => setPanel(null)}>
          <div className="w-full max-w-md rounded-2xl border border-cyan/40 bg-void p-6" onClick={(e) => e.stopPropagation()} role="dialog">
            {panel === 'profile' && <><h3 className="font-display text-lg text-cyan">Profile</h3><p className="mt-3 text-sm text-white/80">Name: {name}</p><p className="text-sm text-white/80">Email: {user?.email}</p></>}
            {panel === 'subs' && <><h3 className="font-display text-lg text-gold">ALLY X1 Premium</h3><p className="mt-3 text-sm text-white/80">₹189 per month. Premium will include video generation and more.</p><p className="mt-2 text-sm text-white/55">Payments are not open yet, so you cannot buy it today. We will announce it when it opens.</p></>}
            {panel === 'settings' && <>
              <h3 className="font-display text-lg text-cyan">Chat settings</h3>
              <label className="mt-4 flex items-center justify-between gap-4 text-sm"><span>Read ALLY's replies aloud<br /><span className="text-xs text-white/45">Uses your device's voice.</span></span><input type="checkbox" checked={aloud} onChange={toggleAloud} className="h-5 w-5 accent-cyan" /></label>
              <p className="mt-4 text-xs text-white/50">Daily limit: 40 messages (resets at midnight, India time).</p>
              <button onClick={async () => { if (confirm('Delete ALL your chats? This cannot be undone.')) { await api.deleteAllConversations(userId); newChat(); setConvs([]); setPanel(null); } }} className="mt-4 rounded-lg border border-red-400/50 px-4 py-2 text-xs text-red-200">Delete all my chats</button>
            </>}
            <button onClick={() => setPanel(null)} className="mt-5 block text-xs text-white/50 hover:text-white">Close</button>
          </div>
        </div>
      )}
    </div>
  );
  return createPortal(ui, document.body);
}
