import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth';
import type { AllyMode } from '../components/AllyPlayer';
import { chatModeFor } from '../components/habitat';
import * as api from './api';
import type { Conv, Credits, Msg } from './api';

const SUPPORT = 'mailto:akr.genesis0@gmail.com?subject=' + encodeURIComponent('Help & Support - HUMAN X AI');
/** What ALLY says when the visitor arrives while she is asleep in her bed (22:00-06:00 India time). */
const WAKE_LINE = "Hey! You're here. Give me a moment to wake up... I'm ready now!";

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

type Panel = null | 'profile' | 'subs' | 'settings' | 'explore' | 'ally' | 'tools' | 'more' | 'image' | 'novoice';

export default function ChatApp({ onClose, onMode }: { onClose: () => void; onMode: (m: AllyMode) => void }) {
  const atNight = document.documentElement.dataset.night === '1';
  const { user, signOut } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [cid, setCid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [listening, setListening] = useState(false);
  const [ally3d, setAlly3d] = useState(() => { try { return localStorage.getItem('hx-ally3d') !== '0'; } catch { return true; } });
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

  useEffect(() => {
    const html = document.documentElement;
    const set = () => { html.dataset.chatmode = chatModeFor(window.innerWidth, window.innerHeight); };
    set(); window.addEventListener('resize', set);
    return () => { window.removeEventListener('resize', set); delete html.dataset.chatmode; delete html.dataset.chatstate; delete html.dataset.chatAlly; };
  }, []);
  useEffect(() => { document.documentElement.dataset.chatstate = msgs.length ? 'active' : 'empty'; }, [msgs.length]);
  useEffect(() => { document.documentElement.dataset.chatAlly = ally3d ? '1' : '0'; }, [ally3d]);

  const refresh = useCallback(async () => { setConvs(await api.listConversations()); setCredits(await api.getCredits()); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { if (msgs.length) bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);
  useEffect(() => { onMode(busy ? (msgs[msgs.length - 1]?.content ? 'talk' : 'think') : text.trim() ? 'listen' : 'life'); }, [busy, text, msgs, onMode]);

  const newChat = () => { abort.current?.abort(); setCid(null); setMsgs([]); setPanel(null); setBusy(false); box.current?.focus(); };
  const open = async (id: string) => { abort.current?.abort(); setBusy(false); setCid(id); setPanel(null); setMsgs(await api.loadMessages(id)); };
  const remove = async (id: string) => { await api.deleteConversation(id); if (id === cid) newChat(); setConvs((c) => c.filter((x) => x.id !== id)); };

  useEffect(() => { const b = box.current; if (!b) return; b.style.height = 'auto'; b.style.height = Math.min(b.scrollHeight, 160) + 'px'; }, [text]);

  const send = async (raw?: string, retryFrom?: Msg[]) => {
    const content = raw ?? text;   // exactly as typed or pasted (not cut, not changed)
    if (!retryFrom && (!content.trim() || busy || content.length > api.MAX_MESSAGE_CHARS)) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content, at: Date.now() }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '', at: Date.now() };
    setMsgs([...base, ai]); setText(''); setBusy(true);
    // a move the user asked for by name (kick, lie down...) is played at once; ALLY's reply tag must not replace it
    const asked = !retryFrom ? detectGesture(content) : null;
    if (asked) doGesture(asked);
    let id = cid;
    try {
      if (!retryFrom) {
        if (!id) { const c = await api.createConversation(userId, content); if (c) { id = c.id; setCid(c.id); setConvs((x) => [c, ...x]); } }
        if (id) api.saveMessage(userId, id, 'user', content);
      }
      const ctl = new AbortController(); abort.current = ctl;
      let raw = '', acted = !!asked, shown = '';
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

  // ---- Voice Chat: speak your question (device speech recognition), ALLY answers and reads it aloud ----
  const startVoice = () => {
    type SR = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) { setPanel('novoice'); return; }
    if (listening) return;
    const r = new Ctor();
    r.lang = navigator.language || 'en-IN'; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      const said = Array.from(e.results).map((x) => x[0].transcript).join('');
      setText(said);
      if (last.isFinal) { r.stop(); setAloud(true); window.setTimeout(() => send(said), 150); }
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    setListening(true); r.start();
  };
  const fullscreen = () => { const d = document; if (d.fullscreenElement) void d.exitFullscreen(); else void d.documentElement.requestFullscreen?.(); };
  const toggle3d = () => { const v = !ally3d; setAlly3d(v); try { localStorage.setItem('hx-ally3d', v ? '1' : '0'); } catch { /* ignore */ } };

  const clock = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
  const avatar = (user?.user_metadata?.avatar_url as string | undefined) || '';
  const over = text.length > api.MAX_MESSAGE_CHARS;
  const empty = msgs.length === 0;

  const CreditsCard = (
    <div className="glass glass-gold rounded-2xl p-4">
      <div className="text-xs text-white/60">Free Credits</div>
      <div className="mt-1 flex items-end gap-2"><span className="font-display text-4xl text-gold">{credits ? credits.balance : '–'}</span><span className="pb-1 text-xs text-white/50">/ 20</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-cyan" style={{ width: `${credits ? Math.min(100, (credits.balance / 20) * 100) : 0}%` }} /></div>
      <div className="mt-2 text-[11px] text-white/55">{credits ? `${Math.floor(credits.balance / credits.per_image)} image(s) left · one-time free gift, no refresh` : 'Credits could not load.'}</div>
    </div>
  );

  const NAV: [string, Panel | 'chat', string][] = [['💬', 'chat', 'Chat'], ['▦', 'explore', 'Explore'], ['★', 'ally', 'ALLY'], ['⚙', 'settings', 'Settings']];
  const RAIL: [string, string, () => void][] = [['🎙', listening ? 'Listening…' : 'Voice Chat', startVoice], ['🖼', 'Image Gen', () => setPanel('image')], ['🛠', 'Tools', () => setPanel('tools')], ['⋯', 'More', () => setPanel('more')]];

  const ui = (
    <div className="chat-root text-white" role="dialog" aria-label="Chat with ALLY">
      {/* top: logo | menu pill | you */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 pt-3 sm:px-6 landscape:flex-nowrap landscape:pt-2">
        <button onClick={onClose} className="text-left leading-none" aria-label="Back to website">
          <span className="font-display text-[1.5em] tracking-[0.2em] text-white drop-shadow-[0_0_8px_rgba(217,178,95,.7)]">AKR <span className="text-gold">GENESIS</span></span>
          <span className="mt-1 block text-[7px] tracking-[0.12em] text-white/70 sm:text-[8px] landscape:max-lg:hidden">INNOVATION · INTELLIGENCE · INFINITY</span>
        </button>
        <nav className="glass order-3 mx-auto flex w-full max-w-md items-center justify-between gap-1 rounded-full p-1 sm:order-none sm:w-auto sm:max-w-none landscape:order-none landscape:mx-0 landscape:w-auto" aria-label="Chat menu">
          {NAV.map(([ic, k, l]) => {
            const on = k === 'chat' ? panel === null : panel === k;
            return <button key={l} onClick={() => setPanel(k === 'chat' ? null : k)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[.85em] sm:flex-none sm:px-5 ${on ? 'bg-cyan/20 text-white shadow-[0_0_16px_rgba(79,216,232,.5)] ring-1 ring-cyan/70' : 'text-white/80'}`}><span aria-hidden>{ic}</span>{l}</button>;
          })}
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setPanel('more')} className="glass flex max-w-[11rem] items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[.85em]" aria-label="Your account and menu">
            {avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan/20">{name.slice(0, 1).toUpperCase()}</span>}
            <span className="hidden truncate sm:block">{name}</span><span aria-hidden>▾</span>
          </button>
          <button onClick={fullscreen} className="glass only-side hidden h-10 w-10 rounded-xl text-lg sm:!block" aria-label="Full screen" title="Full screen">⛶</button>
          <button onClick={onClose} className="glass h-10 w-10 rounded-xl text-lg" aria-label="Close chat" title="Close">✕</button>
        </div>
      </header>

      <div className="chat-body">
        {/* big screens: this empty space is where the 3D ALLY stands */}
        <div className="chat-ally-space" aria-hidden="true" />
        <div className="chat-col">
          <section className="glass relative mr-[74px] flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px]">
            {credits && <span className="glass glass-gold absolute right-3 top-3 z-[2] hidden rounded-full px-3 py-1 text-[.8em] text-gold sm:block">★ {credits.balance} Credits</span>}
            <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
              {empty && (
                <div className="mx-auto flex min-h-full max-w-xl flex-col items-center text-center"><div className="m-auto flex w-full flex-col items-center py-2">
                  <div className="only-side"><div className="text-5xl text-cyan drop-shadow-[0_0_14px_rgba(79,216,232,.8)]" aria-hidden>💬</div></div>
                  <h2 className="only-side mt-3 font-display text-[1.5em]">{atNight ? WAKE_LINE : 'Start a conversation with ALLY…'}</h2>
                  <p className="only-side mt-1 text-white/70">Ask. Explore. Create. Together.</p>
                  <div className="only-top glass rounded-3xl p-4 text-left">
                    <div className="flex items-center gap-3"><AllyFace size={40} /><span className="font-display text-[1.25em]">{atNight ? 'Hey! 😴' : 'Hi there! 👋'}</span></div>
                    {atNight
                      ? <p className="mt-2 text-white/85">{WAKE_LINE.replace('Hey! ', '')}</p>
                      : <><p className="mt-2 text-white/85">I'm <b className="text-cyan">ALLY</b> — your AI companion from <b className="text-gold">HUMAN X AI</b>.</p>
                        <p className="mt-2 text-white/85">What would you like to explore today?</p></>}
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">{CHIPS.map(([l, q]) => <button key={l} onClick={() => send(q)} className="glass rounded-full px-3 py-1.5 text-[.8em] text-white/90 hover:bg-cyan/10">{l}</button>)}</div>
                </div></div>
              )}
              <div className="mx-auto flex max-w-3xl flex-col gap-4">
                {msgs.map((m) => {
                  const mine = m.role === 'user';
                  return (
                    <div key={m.id} className={`flex items-end gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
                      {mine
                        ? (avatar ? <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-8 w-8 shrink-0 rounded-full border border-white/20 object-cover" /> : <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-cyan/40 bg-cyan/10 text-sm">{name.slice(0, 1).toUpperCase()}</div>)
                        : <div className="shrink-0"><AllyFace size={34} pulse={busy && m.id === msgs[msgs.length - 1]?.id} /></div>}
                      <div className={`max-w-[88%] break-words rounded-2xl px-4 py-2.5 leading-relaxed ${mine ? 'bub-me whitespace-pre-wrap' : m.error ? 'border border-red-400/50 bg-red-500/15 text-red-100' : 'bub-ai'}`}>
                        {m.content ? (mine || m.error ? m.content : <Md text={m.content} sources={m.sources} />) : <span className="inline-flex gap-1 text-cyan" aria-label="ALLY is thinking"><i className="dot" /><i className="dot" style={{ animationDelay: '.15s' }} /><i className="dot" style={{ animationDelay: '.3s' }} /></span>}
                        {m.sources && m.sources.length > 0 && m.content && (
                          <div className="mt-2 border-t border-white/10 pt-2 text-[.78em]">
                            <div className="text-cyan">🌐 Searched the web · sources</div>
                            <div className="mt-1 flex flex-wrap gap-1.5">{m.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="max-w-full truncate rounded-full border border-white/20 px-2.5 py-0.5 text-white/75 hover:border-cyan/60">{i + 1}. {s.title}{s.domain ? ` · ${s.domain}` : ''}{s.date ? ` · ${s.date}` : ''}</a>)}</div>
                          </div>
                        )}
                        {m.cut && m.content && !busy && m.id === msgs[msgs.length - 1]?.id && (
                          <div className="mt-2 border-t border-white/10 pt-2 text-[.85em]"><span className="text-gold">⚠ This answer reached the length limit and is not finished.</span> <button onClick={() => send('Please continue exactly where you stopped. Do not repeat anything.')} className="ml-1 rounded-full border border-cyan/60 px-3 py-0.5 text-cyan hover:bg-cyan/10">Continue ▸</button></div>
                        )}
                        {m.note && m.content && <div className="mt-2 border-t border-white/10 pt-2 text-[.78em] text-gold">⚠ Live search did not run: {m.note}</div>}
                        {m.error && <button onClick={() => { const i = msgs.findIndex((x) => x.id === m.id); send(undefined, msgs.slice(0, i)); }} className="mt-2 block text-xs text-gold underline">Try again</button>}
                        {m.at && m.content && !m.error && <div className="mt-1 text-right text-[10px] text-white/45">{clock(m.at)}{mine ? ' ✓✓' : ''}</div>}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>
            </div>
          </section>

          {/* tool rail (right edge) */}
          <div className="chat-rail glass flex w-[64px] flex-col items-center gap-0.5 rounded-[24px] py-2" role="toolbar" aria-label="ALLY tools">
            {RAIL.map(([ic, l, fn]) => (
              <button key={l} onClick={fn} className={`flex w-full flex-col items-center gap-0.5 px-1 py-2 text-[10px] leading-tight text-white/85 ${l === 'Listening…' ? 'animate-pulse text-cyan' : ''}`}><span className="text-xl" aria-hidden>{ic}</span><span className="text-center">{l}</span></button>
            ))}
          </div>

          {/* phone upright: ALLY stands in this space, bottom-left */}
          <div className="chat-ally-top" aria-hidden="true" />

          <div className="mr-[74px] mt-2">
            {text.length > api.MAX_MESSAGE_CHARS * 0.8 && (
              <p className={`mb-1 text-right text-[11px] ${over ? 'text-red-300' : 'text-white/70'}`} role={over ? 'alert' : undefined}>
                {text.length.toLocaleString('en-US')} / {api.MAX_MESSAGE_CHARS.toLocaleString('en-US')}{over ? ` · ${(text.length - api.MAX_MESSAGE_CHARS).toLocaleString('en-US')} too many. Please split it into more than one message. Nothing was cut.` : ''}
              </p>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="glass flex items-end gap-2 rounded-[26px] p-2 shadow-[0_0_28px_rgba(79,216,232,.3)]">
              <button type="button" onClick={newChat} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-cyan/60 text-2xl text-white" aria-label="New chat" title="New chat">+</button>
              <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Type your message…" aria-label="Message to ALLY"
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                className="max-h-40 min-h-[2.75rem] flex-1 resize-none bg-transparent px-2 py-2.5 outline-none placeholder:text-white/50" />
              {busy ? <button type="button" onClick={stop} className="h-11 shrink-0 rounded-full border border-white/40 px-4 text-sm">Stop</button>
                : <button type="submit" disabled={!text.trim() || over} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan to-blue-500 text-lg text-void shadow-[0_0_18px_rgba(79,216,232,.7)] disabled:opacity-40" aria-label="Send">➤</button>}
            </form>
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-3 px-4 pb-2 pt-2 sm:px-6">
        <div className="leading-tight"><div className="font-display text-[.95em] text-gold">HUMAN <span className="text-white">X</span> AI</div><div className="text-[10px] text-white/70 sm:text-[11px]">Built by humans. Accelerated by AI.</div></div>
        <div className="flex items-center gap-3">
          {!online && <span className="text-xs text-red-300">Offline</span>}
          {credits && <span className="glass glass-gold rounded-full px-3 py-1 text-[.8em] text-gold sm:hidden">★ {credits.balance} Credits</span>}
          <span className="only-side font-display text-lg tracking-widest text-cyan" style={{ textShadow: '0 0 10px rgba(79,216,232,.8)' }}>ALLY ∞</span>
        </div>
      </footer>

      {panel && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/60 p-4" onClick={() => setPanel(null)}>
          <div className="glass max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-[#060d22]/95 p-6" onClick={(e) => e.stopPropagation()} role="dialog">
            {panel === 'explore' && <>
              <h3 className="font-display text-lg text-cyan">Explore HUMAN X AI</h3>
              <p className="mt-3 text-sm text-white/85">Working today:</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-white/80"><li>Chat with ALLY</li><li>Live web search (weather, news, prices)</li><li>Voice: read-aloud and Voice Chat</li><li>ALLY moves when you ask or feel something</li></ul>
              <p className="mt-4 text-sm text-white/85">Future AI departments <span className="text-gold">(COMING SOON)</span>:</p>
              <div className="mt-2 flex flex-wrap gap-2">{['ARIES', 'FORGE', 'NOVA', 'VITAL', 'ATLAS', 'APEX', 'BOLT', 'SPROUT', 'TERRALORE'].map((d) => <span key={d} className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/70">{d}</span>)}</div>
              <p className="mt-3 text-xs text-white/50">These are ideas for the future. Only ALLY is active now.</p>
            </>}
            {panel === 'ally' && <>
              <div className="flex items-center gap-3"><AllyFace size={52} glow /><div><h3 className="font-display text-lg text-cyan">ALLY</h3><div className="text-xs text-white/60">Your AI companion · robot, no gender</div></div></div>
              <p className="mt-3 text-sm text-white/85">I'm the official AI companion of AKR Genesis and the first AI of HUMAN X AI.</p>
              <p className="mt-3 text-sm text-white/85">Try telling me:</p>
              <div className="mt-2 flex flex-wrap gap-2">{['ally jump', 'dance', 'wave', 'salute', 'thumbs up', 'go to sleep', 'wake up', 'I am sad'].map((c) => <button key={c} onClick={() => { setPanel(null); send(c); }} className="rounded-full border border-cyan/40 px-3 py-1 text-xs text-cyan">{c}</button>)}</div>
              <p className="mt-3 text-xs text-white/50">Choose my voice at <a className="text-cyan underline" href="#voicelab">#voicelab</a>.</p>
            </>}
            {panel === 'tools' && <>
              <h3 className="font-display text-lg text-cyan">AI Tools</h3>
              {[['🌐 Web search', 'Weather, news, prices · a few a day', 'On'], ['🎙 Voice Chat', 'Speak to ALLY, she answers aloud', 'On'], ['🖼 Image generation', '4 credits per image', 'Next update'], ['🎬 Video generation', 'Premium only', 'Later']].map(([a, b, c]) => (
                <div key={a} className="flex items-center justify-between border-t border-white/10 py-3 first:border-0"><div><div className="text-white/90">{a}</div><div className="text-[11px] text-white/50">{b}</div></div><span className={`rounded-full border px-2 py-0.5 text-[10px] ${c === 'On' ? 'border-cyan/60 text-cyan' : 'border-white/20 text-white/55'}`}>{c}</span></div>
              ))}
            </>}
            {panel === 'image' && <>
              <h3 className="font-display text-lg text-cyan">Image generation</h3>
              <p className="mt-3 text-sm text-white/85">Not ready yet. It comes in the next update.</p>
              <p className="mt-2 text-sm text-white/70">Every new account gets 20 free credits, one time. Each image will cost 4 credits (5 free images).</p>
              <div className="mt-4">{CreditsCard}</div>
            </>}
            {panel === 'more' && <>
              <h3 className="font-display text-lg text-cyan">{name}</h3>
              <div className="text-xs text-white/50">{user?.email}</div>
              <button onClick={newChat} className="mt-4 w-full rounded-xl border border-cyan/50 bg-cyan/10 px-3 py-2 text-left text-sm">＋ New chat</button>
              <div className="mt-4 text-[10px] tracking-[0.3em] text-white/50">CHAT HISTORY</div>
              <div className="mt-1 max-h-48 space-y-1 overflow-y-auto">
                {convs.length === 0 && <p className="py-2 text-xs text-white/50">No chats yet. Say hello to ALLY!</p>}
                {convs.map((c) => (
                  <div key={c.id} className={`flex items-center rounded-lg ${c.id === cid ? 'bg-white/10' : 'hover:bg-white/5'}`}>
                    <button onClick={() => open(c.id)} className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-white/85">{c.title}</button>
                    <button onClick={() => remove(c.id)} aria-label="Delete chat" className="px-3 text-white/40 hover:text-red-300">✕</button>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-sm">
                <button onClick={() => setPanel('profile')} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/5">👤 Profile &amp; credits</button>
                <button onClick={() => setPanel('subs')} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/5">👑 Subscriptions</button>
                <a href={SUPPORT} className="block rounded-lg px-3 py-2 hover:bg-white/5">🎧 Help &amp; Support</a>
                <button onClick={onClose} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/5">← Back to website</button>
                <button onClick={() => { signOut(); onClose(); }} className="block w-full rounded-lg px-3 py-2 text-left text-white/60 hover:bg-white/5">⎋ Log out</button>
              </div>
              <p className="pt-3 text-[10px] text-white/35">AKR Genesis © All Rights Reserved.</p>
            </>}
            {panel === 'profile' && <><h3 className="font-display text-lg text-cyan">Profile</h3><p className="mt-3 text-sm text-white/80">Name: {name}</p><p className="text-sm text-white/80">Email: {user?.email}</p><div className="mt-4">{CreditsCard}</div></>}
            {panel === 'subs' && <><h3 className="font-display text-lg text-gold">ALLY X1 Premium</h3><p className="mt-3 text-sm text-white/80">₹189 per month. Premium will include video generation and more.</p><p className="mt-2 text-sm text-white/55">Payments are not open yet. We will tell you when they are.</p></>}
            {panel === 'novoice' && <><h3 className="font-display text-lg text-cyan">Voice Chat</h3><p className="mt-3 text-sm text-white/80">This browser cannot listen to your voice. Please use Chrome on Android, or type your message.</p></>}
            {panel === 'settings' && <>
              <h3 className="font-display text-lg text-cyan">Chat settings</h3>
              <label className="mt-4 flex items-center justify-between gap-4 text-sm"><span>Read ALLY's replies aloud<br /><span className="text-xs text-white/50">Uses your device's voice. Choose it at #voicelab.</span></span><input type="checkbox" checked={aloud} onChange={toggleAloud} className="h-5 w-5" /></label>
              <label className="mt-4 flex items-center justify-between gap-4 text-sm"><span>Show 3D ALLY in the chat<br /><span className="text-xs text-white/50">Turn off if your phone feels slow.</span></span><input type="checkbox" checked={ally3d} onChange={toggle3d} className="h-5 w-5" /></label>
              <p className="mt-4 text-xs text-white/55">Daily limit: 40 messages (resets at midnight, India time).</p>
              <button onClick={async () => { if (confirm('Delete ALL your chats? This cannot be undone.')) { await api.deleteAllConversations(userId); newChat(); setConvs([]); setPanel(null); } }} className="mt-4 rounded-lg border border-red-400/50 px-4 py-2 text-xs text-red-200">Delete all my chats</button>
            </>}
            <button onClick={() => setPanel(null)} className="mt-5 block text-xs text-white/60 hover:text-white">Close</button>
          </div>
        </div>
      )}
    </div>
  );
  return createPortal(ui, document.body);
}

/** ALLY's round robot face (white shell, dark visor, cyan eyes). Used in the header and next to her messages. */
function AllyFace({ size = 40, glow = false, pulse = false }: { size?: number; glow?: boolean; pulse?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} role="img" aria-label="ALLY" className={pulse ? 'animate-pulse' : undefined} style={glow || pulse ? { filter: 'drop-shadow(0 0 12px rgba(79,216,232,.8))' } : undefined}>
      <circle cx="24" cy="24" r="22.5" fill="#eef2f8" stroke="#4fd8e8" strokeWidth="2" />
      <rect x="7" y="13" width="34" height="22" rx="11" fill="#090c13" />
      <path d="M14.5 27.5 q3.5 -7 7 0" stroke="#4fd8e8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M26.5 27.5 q3.5 -7 7 0" stroke="#4fd8e8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
