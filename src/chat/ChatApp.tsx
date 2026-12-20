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
import { speak, loadSetting } from '../voice/allyVoice';
import { detectGesture, doGesture } from './commands';
import { parseAnim } from './anim';
import { Md } from './md';
const uid = () => Math.random().toString(36).slice(2);

const sayAloud = (text: string) => speak(text.replace(/[*_`#]/g, ''), loadSetting());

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
  useEffect(() => { try { localStorage.setItem('hx-name', name); } catch { /* ignore */ } }, [name]);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.chat = '1';
    document.body.style.overflow = 'hidden';
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { delete html.dataset.chat; document.body.style.overflow = ''; window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('keydown', esc); abort.current?.abort(); speechSynthesis?.cancel?.(); doGesture('release'); onMode('life'); };
  }, [onClose, onMode]);

  const refresh = useCallback(async () => { setConvs(await api.listConversations()); setCredits(await api.getCredits()); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);
  useEffect(() => { onMode(busy ? (msgs[msgs.length - 1]?.content ? 'talk' : 'think') : text.trim() ? 'listen' : 'life'); }, [busy, text, msgs, onMode]);

  const newChat = () => { abort.current?.abort(); setCid(null); setMsgs([]); setDrawer(false); setBusy(false); box.current?.focus(); };
  const open = async (id: string) => { abort.current?.abort(); setBusy(false); setCid(id); setDrawer(false); setMsgs(await api.loadMessages(id)); };
  const remove = async (id: string) => { await api.deleteConversation(id); if (id === cid) newChat(); setConvs((c) => c.filter((x) => x.id !== id)); };

  useEffect(() => { const b = box.current; if (!b) return; b.style.height = 'auto'; b.style.height = Math.min(b.scrollHeight, 160) + 'px'; }, [text]);

  const send = async (raw?: string, retryFrom?: Msg[]) => {
    const content = raw ?? text;   // exactly as typed or pasted (not cut, not changed)
    if (!retryFrom && (!content.trim() || busy || content.length > api.MAX_MESSAGE_CHARS)) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content, at: Date.now() }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '', at: Date.now() };
    setMsgs([...base, ai]); setText(''); setBusy(true);
    if (!retryFrom) { const g = detectGesture(content); if (g) doGesture(g); }
    let id = cid;
    try {
      if (!retryFrom) {
        if (!id) { const c = await api.createConversation(userId, content); if (c) { id = c.id; setCid(c.id); setConvs((x) => [c, ...x]); } }
        if (id) api.saveMessage(userId, id, 'user', content);
      }
      const ctl = new AbortController(); abort.current = ctl;
      let raw = '', acted = false, shown = '';
      await api.streamChat(base.map((m) => ({ role: m.role, content: m.content })), (piece) => {
        raw += piece;
        const a = parseAnim(raw);
        if (a.found && !acted) { acted = true; if (a.gesture) doGesture(a.gesture); }
        shown = a.clean;
        setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, content: shown } : x)));
      }, ctl.signal, (src) => setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, sources: src } : x))), (note) => setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, note } : x))), () => setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, cut: true } : x))));
      const acc = shown.trim() || parseAnim(raw).clean.trim();
      if (acc !== shown) setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, content: acc } : x)));
      if (id) api.saveMessage(userId, id, 'assistant', acc);
      if (aloud) sayAloud(acc);
      setCredits(await api.getCredits());
    } catch (e) {
      if ((e as Error).name === 'AbortError') { setMsgs((m) => m.filter((x) => x.id !== ai.id || x.content)); }
      else setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, content: (e as Error).message || 'Something went wrong.', error: true } : x)));
    } finally { setBusy(false); }
  };
  const stop = () => abort.current?.abort();
  const toggleAloud = () => { const v = !aloud; setAloud(v); try { localStorage.setItem('hx-aloud', v ? '1' : '0'); } catch { /* ignore */ } if (!v) speechSynthesis?.cancel?.(); };

  const Side = (
    <nav className="flex h-full flex-col gap-1 p-4 text-[.9em]">
      <button onClick={onClose} className="mb-3 text-left font-display text-xl tracking-[0.25em] text-white" aria-label="Back to website">AKR <span className="text-gold">GENESIS</span><div className="mt-1 font-sans text-[8px] tracking-[0.1em] text-white/45 whitespace-nowrap">INNOVATION · INTELLIGENCE · INFINITY</div></button>
      <button onClick={newChat} className="flex items-center gap-3 rounded-2xl border border-cyan/70 bg-cyan/10 px-3 py-2.5 text-left shadow-[0_0_20px_rgba(79,216,232,.3)]">
        <AllyFace size={36} /><span><span className="block font-medium text-white">ALLY</span><span className="block text-[.78em] text-cyan">New chat · Your AI Companion</span></span>
      </button>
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
      <button onClick={onClose} className="mt-2 rounded-2xl border border-gold/40 bg-void/60 p-3 text-left">
        <div className="font-display text-gold">HUMAN X AI</div>
        <div className="text-[.78em] text-white/60">Intelligence Amplified by Humanity</div>
        <div className="mt-1 text-[.78em] text-gold">Back to website →</div>
      </button>
      <p className="pt-2 text-[10px] text-white/30">AKR Genesis © All Rights Reserved.</p>
    </nav>
  );

  const CreditsCard = (
    <div className="rounded-2xl border border-gold/60 bg-void/70 p-4 shadow-[0_0_24px_rgba(217,178,95,.18)]">
      <div className="text-xs text-white/60">Free Credits</div>
      <div className="mt-1 flex items-end gap-2"><span className="font-display text-4xl text-gold">{credits ? credits.balance : '–'}</span><span className="pb-1 text-xs text-white/50">/ 20</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-cyan" style={{ width: `${credits ? Math.min(100, (credits.balance / 20) * 100) : 0}%` }} /></div>
      <div className="mt-2 text-[11px] text-white/50">{credits ? `${Math.floor(credits.balance / credits.per_image)} image(s) left · one-time free gift, no refresh` : 'Credits could not load.'}</div>
    </div>
  );
  const Tools = (
    <div className="rounded-2xl border border-cyan/25 bg-void/70 p-4 text-sm">
      <div className="mb-2 text-[10px] tracking-[0.3em] text-cyan">AI TOOLS</div>
      {[['🖼 Image generation', '4 credits per image', 'Next update'], ['🌐 Web search', 'Weather, news, prices · a few a day', 'On'], ['🎬 Video generation', 'Premium only', 'Later']].map(([a, b, c]) => (
        <div key={a} className="flex items-center justify-between border-t border-white/5 py-2 first:border-0"><div><div className="text-white/85">{a}</div><div className="text-[11px] text-white/40">{b}</div></div><span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-white/50">{c}</span></div>
      ))}
    </div>
  );

  const clock = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
  const avatar = (user?.user_metadata?.avatar_url as string | undefined) || '';

  const ui = (
    <div className="chat-root fixed inset-0 z-[70] flex text-white" role="dialog" aria-label="Chat with ALLY">
      <aside className="hidden w-[240px] shrink-0 border-r border-white/10 bg-void/85 backdrop-blur-md lg:block">{Side}</aside>
      {drawer && <div className="fixed inset-0 z-10 flex lg:hidden"><div className="w-[82%] max-w-sm border-r border-white/10 bg-void">{Side}</div><button className="flex-1 bg-black/60" aria-label="Close menu" onClick={() => setDrawer(false)} /></div>}

      {/* on big screens this empty space is where the 3D ALLY stands (left of the chat) */}
      <div className="chat-ally-space hidden flex-1 min-[1100px]:block" aria-hidden="true" />

      <main className="chat-main flex min-w-0 flex-col bg-void/92 backdrop-blur-sm min-[1100px]:border-x min-[1100px]:border-cyan/20">
        <header className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5 sm:px-5">
          <button onClick={() => setDrawer(true)} className="rounded-lg border border-white/15 px-3 py-2 text-sm lg:hidden" aria-label="Open menu and chat history">☰</button>
          <AllyFace size={44} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-2 font-display text-[1.15em] text-white">ALLY <i className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-red-400'}`} title={online ? 'Online' : 'Offline'} /></div>
            <div className="truncate text-[.8em] text-white/55">Your AI Companion</div>
          </div>
          <span className="hidden rounded-full border border-gold/50 px-3 py-1 text-[.8em] text-gold min-[1700px]:hidden sm:block">✦ {credits ? credits.balance : '–'} credits</span>
          <button onClick={newChat} className="rounded-xl border border-white/20 px-3 py-2 text-[.8em] text-white/85 hover:border-cyan/60" title="Start a new chat">🗑 <span className="hidden sm:inline">Clear</span></button>
          <button onClick={toggleAloud} className={`rounded-xl border px-3 py-2 text-[.8em] ${aloud ? 'border-cyan bg-cyan/15 text-cyan' : 'border-white/20 text-white/85'}`} title="Read ALLY's replies aloud">🔊 <span className="hidden sm:inline">Voice {aloud ? 'on' : 'off'}</span></button>
          <button onClick={onClose} className="rounded-xl border border-white/25 px-3 py-2 text-[.8em] text-white/85 hover:text-white" aria-label="Close chat">✕<span className="hidden sm:inline"> Close</span></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
          {msgs.length === 0 && (
            <div className="mx-auto max-w-md pt-4 text-center sm:pt-10">
              <div className="mx-auto mb-4 w-fit"><AllyFace size={72} glow /></div>
              <h2 className="font-display text-[1.6em]">Hello, I'm <span className="text-cyan">ALLY</span>!</h2>
              <p className="mt-2 text-white/65">Hi {name}. I'm your AI companion at AKR Genesis. Ask me anything, or tell me to jump, wave or dance.</p>
            </div>
          )}
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {msgs.map((m) => {
              const mine = m.role === 'user';
              return (
                <div key={m.id} className={`flex items-end gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
                  {mine
                    ? (avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-full border border-white/20 object-cover" /> : <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-cyan/40 bg-cyan/10 text-sm">{name.slice(0, 1).toUpperCase()}</div>)
                    : <div className="shrink-0"><AllyFace size={36} /></div>}
                  <div className={`max-w-[85%] break-words rounded-2xl px-4 py-2.5 leading-relaxed ${mine ? 'whitespace-pre-wrap border border-cyan/35 bg-cyan/10' : m.error ? 'border border-red-400/40 bg-red-500/10 text-red-100' : 'border border-white/12 bg-white/[.06]'}`}>
                    {m.content ? (mine || m.error ? m.content : <Md text={m.content} sources={m.sources} />) : <span className="inline-flex gap-1 text-cyan" aria-label="ALLY is thinking"><i className="dot" /><i className="dot" style={{ animationDelay: '.15s' }} /><i className="dot" style={{ animationDelay: '.3s' }} /></span>}
                    {m.sources && m.sources.length > 0 && m.content && (
                      <div className="mt-2 border-t border-white/10 pt-2 text-[.78em]">
                        <div className="text-cyan">🌐 Searched the web · sources</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">{m.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="max-w-full truncate rounded-full border border-white/15 px-2.5 py-0.5 text-white/70 hover:border-cyan/60">{i + 1}. {s.title}{s.domain ? ` · ${s.domain}` : ''}{s.date ? ` · ${s.date}` : ''}</a>)}</div>
                      </div>
                    )}
                    {m.cut && m.content && !busy && m.id === msgs[msgs.length - 1]?.id && (
                      <div className="mt-2 border-t border-white/10 pt-2 text-[.85em]"><span className="text-gold">⚠ This answer reached the length limit and is not finished.</span> <button onClick={() => send('Please continue exactly where you stopped. Do not repeat anything.')} className="ml-1 rounded-full border border-cyan/60 px-3 py-0.5 text-cyan hover:bg-cyan/10">Continue ▸</button></div>
                    )}
                    {m.note && m.content && <div className="mt-2 border-t border-white/10 pt-2 text-[.78em] text-gold">⚠ Live search did not run: {m.note}</div>}
                    {m.error && <button onClick={() => { const i = msgs.findIndex((x) => x.id === m.id); send(undefined, msgs.slice(0, i)); }} className="mt-2 block text-xs text-gold underline">Try again</button>}
                    {m.at && m.content && !m.error && <div className="mt-1 text-right text-[10px] text-white/35">{clock(m.at)}{mine ? ' ✓✓' : ''}</div>}
                  </div>
                </div>
              );
            })}
            <div ref={bottom} />
          </div>
        </div>

        <div className="border-t border-white/10 px-3 pb-3 pt-2 sm:px-6">
          {msgs.length === 0 && (
            <div className="mx-auto mb-2 flex max-w-3xl flex-wrap gap-2">{CHIPS.map(([l, q]) => <button key={l} onClick={() => send(q)} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[.8em] text-white/80 hover:border-cyan/60">{l}</button>)}</div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-cyan/45 bg-void/80 p-2 shadow-[0_0_22px_rgba(79,216,232,.18)]">
            <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Ask anything to ALLY…" aria-label="Message to ALLY"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              className="max-h-32 min-h-[2.6rem] flex-1 resize-none bg-transparent px-2 py-2 outline-none placeholder:text-white/35" />
            {busy ? <button type="button" onClick={stop} className="h-11 rounded-xl border border-white/30 px-4 text-sm">Stop</button>
              : <button type="submit" disabled={!text.trim() || text.length > api.MAX_MESSAGE_CHARS} className="h-11 rounded-xl bg-cyan px-5 font-medium text-void disabled:opacity-40" aria-label="Send">➤</button>}
          </form>
          {text.length > api.MAX_MESSAGE_CHARS * 0.8 && (
            <p className={`mx-auto mt-1 max-w-3xl text-right text-[11px] ${text.length > api.MAX_MESSAGE_CHARS ? 'text-red-300' : 'text-white/50'}`} role={text.length > api.MAX_MESSAGE_CHARS ? 'alert' : undefined}>
              {text.length.toLocaleString('en-US')} / {api.MAX_MESSAGE_CHARS.toLocaleString('en-US')}{text.length > api.MAX_MESSAGE_CHARS ? ` · ${(text.length - api.MAX_MESSAGE_CHARS).toLocaleString('en-US')} too many. Please split it into more than one message. Nothing was cut.` : ''}
            </p>
          )}
          <p className="mt-2 text-center text-[10px] text-white/30">ALLY is an AI and can make mistakes. Check important information.</p>
        </div>
      </main>

      <aside className="hidden w-[290px] shrink-0 space-y-4 overflow-y-auto border-l border-white/10 bg-void/85 p-4 backdrop-blur-md min-[1700px]:block">
        {CreditsCard}{Tools}
        <div className="rounded-2xl border border-gold/50 bg-void/70 p-4 text-sm"><div className="text-gold">👑 ALLY X1 Premium</div><div className="mt-1 text-xs text-white/55">Unlimited premium features. ₹189 / month.</div><div className="mt-2 text-[11px] text-white/40">Payments are not open yet.</div></div>
      </aside>

      {panel && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/70 p-4" onClick={() => setPanel(null)}>
          <div className="w-full max-w-md rounded-2xl border border-cyan/40 bg-void p-6" onClick={(e) => e.stopPropagation()} role="dialog">
            {panel === 'profile' && <><h3 className="font-display text-lg text-cyan">Profile</h3><p className="mt-3 text-sm text-white/80">Name: {name}</p><p className="text-sm text-white/80">Email: {user?.email}</p><div className="mt-4">{CreditsCard}</div></>}
            {panel === 'subs' && <><h3 className="font-display text-lg text-gold">ALLY X1 Premium</h3><p className="mt-3 text-sm text-white/80">₹189 per month. Premium will include video generation and more.</p><p className="mt-2 text-sm text-white/55">Payments are not open yet. We will tell you when they are.</p></>}
            {panel === 'settings' && <>
              <h3 className="font-display text-lg text-cyan">Chat settings</h3>
              <label className="mt-4 flex items-center justify-between gap-4 text-sm"><span>Read ALLY's replies aloud<br /><span className="text-xs text-white/45">Uses your device's voice. Choose it at #voicelab.</span></span><input type="checkbox" checked={aloud} onChange={toggleAloud} className="h-5 w-5" /></label>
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

/** ALLY's round robot face (white shell, dark visor, cyan eyes). Used in the header and next to her messages. */
function AllyFace({ size = 40, glow = false }: { size?: number; glow?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label="ALLY" style={glow ? { filter: 'drop-shadow(0 0 14px rgba(79,216,232,.7))' } : undefined}>
      <circle cx="24" cy="24" r="22.5" fill="#eef2f8" stroke="#4fd8e8" strokeWidth="2" />
      <rect x="7" y="13" width="34" height="22" rx="11" fill="#090c13" />
      <path d="M14.5 27.5 q3.5 -7 7 0" stroke="#4fd8e8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M26.5 27.5 q3.5 -7 7 0" stroke="#4fd8e8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
