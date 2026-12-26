import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import * as api from './api';
import type { Conv, Msg } from './api';
import { Md } from './md';
import { CreditsChip, CreditsPanel, Gem, LowCreditsBar, Modal, useCredits } from './credits';
import './oris.css';
import { go, Link } from '../site/router';
import OrisLogin from './OrisLogin';
import { pictureRequest } from './pictureText';

const uid = () => Math.random().toString(36).slice(2);
const CHIPS: [string, string][] = [['star', 'Tell me about AKR Genesis'], ['book', 'Help me learn something new'], ['bulb', 'Explain a topic simply'], ['pen', 'Help me write something']];
const FEATURES: [string, string][] = [
  ['Talk naturally', 'Ask anything. ORIS answers in simple, clear words and can reply in your language, including Hindi, Malayalam and Tamil.'],
  ['Learn step by step', 'Ask ORIS to teach a topic slowly, with examples, until it makes sense.'],
  ['Write with you', 'Letters, messages, ideas and summaries. You stay in charge of the final words.'],
  ['Live web search', 'For news and recent facts, ORIS can search the web and show its sources. There is a small daily limit, and it may be off at times.'],
  ['Create pictures', 'Tap “Create image” under the message box and describe your picture in English. One picture costs 4 credits. Pictures are not saved, so download the ones you like.'],
  ['Video: Premium only', 'Video will be for Premium members. It is not open yet.'],
];
const Ic = ({ n, s = 22 }: { n: string; s?: number }) => {
  const d: Record<string, string> = {
    plus: 'M12 5v14M5 12h14', star: 'M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z', book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
    pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 17h.01',
    shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5', moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z', menu: 'M4 7h16M4 12h16M4 17h16', spark: 'M12 3l1.500 4.500L18 9l-4.500 1.500L12 15l-1.500-4.500L6 9l4.500-1.500z',
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d[n]} /></svg>;
};
const SUPPORT = 'mailto:akr.genesis0@gmail.com?subject=' + encodeURIComponent('Help & Support - ORIS');

export default function OrisApp() {
  const { user, loading, recovering } = useAuth();
  useEffect(() => { if (user && !recovering && location.pathname === '/login') go('/oris'); }, [user, recovering]);
  useEffect(() => { document.title = 'ORIS | AKR Genesis'; return () => { document.title = 'AKR Genesis'; }; }, []);
  if (loading) return <div className="grid min-h-[100dvh] place-items-center text-neutral-500">Loading…</div>;
  if (!user || recovering) return <OrisLogin />;
  return <Chat />;
}

function Chat() {
  const { user, signOut } = useAuth();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [cid, setCid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  // Live count from the server (after each message this visit). Shown only when the server has sent it.
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setUsage((e as CustomEvent).detail);
    window.addEventListener('oris-usage', on);
    return () => window.removeEventListener('oris-usage', on);
  }, []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [side, setSide] = useState(false); // sidebar open (phone)
  const [online, setOnline] = useState(navigator.onLine);
  const credits = useCredits();
  const [panel, setPanel] = useState(false);
  const [barOff, setBarOff] = useState(false);
  const [dlg, setDlg] = useState<null | 'features' | 'settings' | 'video'>(null);
  const [mode, setMode] = useState<'chat' | 'image'>('chat');
  const [drawing, setDrawing] = useState(false); // a picture is being made: do not leave this chat
  const follow = useRef(true); // keep the newest words in view unless the person scrolled up
  const [theme, setTheme] = useState<'light' | 'dark'>(() => { try { return localStorage.getItem('oris-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } });
  const flip = () => setTheme((t) => { const n = t === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('oris-theme', n); } catch { /* ignore */ } return n; });
  const [hist, setHist] = useState(true);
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
  useEffect(() => { if (msgs.length && follow.current) bottom.current?.scrollIntoView({ block: 'end' }); }, [msgs]);
  useEffect(() => { const b = box.current; if (!b) return; b.style.height = 'auto'; b.style.height = Math.min(b.scrollHeight, 180) + 'px'; }, [text]);

  const newChat = () => { if (drawing) return; abort.current?.abort(); setCid(null); setMsgs([]); setBusy(false); setSide(false); setMode('chat'); box.current?.focus(); };
  const open = async (id: string) => { if (drawing) return; follow.current = true; abort.current?.abort(); setBusy(false); setCid(id); setSide(false); setMode('chat'); setMsgs(await api.loadMessages(id)); };
  const remove = async (id: string) => { await api.deleteConversation(id); if (id === cid) newChat(); setConvs((c) => c.filter((x) => x.id !== id)); };

  const makePicture = async (prompt: string, retryFrom?: Msg[]) => {
    if (busy || !prompt.trim() || prompt.length > api.MAX_PICTURE_CHARS) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content: prompt, at: Date.now() }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '', pic: prompt, at: Date.now() };
    const patch = (f: (m: Msg) => Msg) => setMsgs((m) => m.map((x) => (x.id === ai.id ? f(x) : x)));
    follow.current = true;
    // one picture per "Create image" tap: the next message goes to ORIS as chat, not as a new picture
    setMode('chat');
    setMsgs([...base, ai]); setText(''); setBusy(true); setDrawing(true);
    try {
      const lastPic = [...msgs].reverse().find((m) => m.pic && !m.error)?.pic;
      const r = await api.makeImage(pictureRequest(prompt, lastPic));
      const said = `I made a picture for: “${prompt}”`;
      patch((x) => ({ ...x, content: said, image: r.image }));
      // history keeps the words only; pictures are too big for the free database
      let id = cid;
      if (!id) { const c = await api.createConversation(userId, prompt); if (c) { id = c.id; setCid(c.id); setConvs((x) => [c, ...x]); } }
      if (id) { await api.saveMessage(userId, id, 'user', prompt); await api.saveMessage(userId, id, 'assistant', `${said}. Pictures are not saved yet.`); }
    } catch (e) {
      const code = (e as api.ChatError).code;
      patch((x) => ({ ...x, content: (e as Error).message || 'Something went wrong.', error: true, noRetry: ['no_credits', 'refused', 'language', 'off', 'limit', 'network'].includes(code) }));
      if (code === 'no_credits') setBarOff(false);
    } finally { setBusy(false); setDrawing(false); void credits.refresh(); }
  };

  const send = async (raw?: string, retryFrom?: Msg[]) => {
    if (raw === undefined && !retryFrom && mode === 'image') return makePicture(text);
    const content = raw ?? text; // exactly as typed or pasted (never cut or changed)
    if (!retryFrom && (!content.trim() || busy || content.length > api.MAX_MESSAGE_CHARS)) return;
    const base: Msg[] = retryFrom ?? [...msgs, { id: uid(), role: 'user', content, at: Date.now() }];
    const ai: Msg = { id: uid(), role: 'assistant', content: '', at: Date.now() };
    follow.current = true;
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
      await api.streamChat(base.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content })), (piece) => { acc += piece; patch((x) => ({ ...x, content: acc })); },
        ctl.signal, (src) => patch((x) => ({ ...x, sources: src })), (note) => patch((x) => ({ ...x, note })), () => patch((x) => ({ ...x, cut: true })));
      if (id) void api.saveMessage(userId, id, 'assistant', acc.trim());
    } catch (e) {
      if ((e as Error).name === 'AbortError') setMsgs((m) => m.filter((x) => x.id !== ai.id || x.content));
      else patch((x) => ({ ...x, content: (e as Error).message || 'Something went wrong.', error: true }));
    } finally { setBusy(false); }
  };

  const limit = mode === 'image' ? api.MAX_PICTURE_CHARS : api.MAX_MESSAGE_CHARS;
  const over = text.length > limit;
  const clock = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');

  const initial = (name[0] || 'U').toUpperCase();
  const Sidebar = (
    <aside className={`oc-side${side ? ' open' : ''}`} aria-label="Menu">
      <Link className="oc-brand" to="/" aria-label="AKR Genesis home">
        <span className="oc-logo"><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>
        <span><b>ORIS</b><small>Your AI Companion</small></span>
      </Link>
      <nav className="oc-nav">
        <button onClick={newChat} disabled={drawing} className="oc-new"><span className="ico"><Ic n="spark" s={20} /></span>New Conversation<Ic n="plus" s={20} /></button>
        <button onClick={() => setSide(false)} className="oc-back-chat">← Back to chat</button>
        <button onClick={() => { setDlg('features'); setSide(false); }}><Ic n="grid" />Explore Features</button>
        <button onClick={() => setHist(!hist)} aria-expanded={hist}><Ic n="clock" />My History<i className="car">{hist ? '⌃' : '⌄'}</i></button>
        {hist && (
          <div className="oc-hist">
            {convs.length === 0 && <p>No conversations yet.</p>}
            {convs.map((c) => (
              <div key={c.id} className={'row' + (c.id === cid ? ' on' : '')}>
                <button onClick={() => open(c.id)} className="t">{c.title}</button>
                <button onClick={() => remove(c.id)} aria-label={`Delete ${c.title}`} className="d">✕</button>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => { setDlg('settings'); setSide(false); }}><Ic n="gear" />Settings</button>
        <a href="/oris/help"><Ic n="help" />ORIS User Guide</a>
        <a href={SUPPORT}><Ic n="help" />Help &amp; Support</a>
      </nav>
      <div className="oc-foot">
        <div className="oc-user">
          <span className="av">{initial}</span>
          <span className="who"><b>{name}</b><small>Free Plan</small></span>
        </div>
        <button className="oc-up" onClick={() => { setPanel(true); setSide(false); }}><Gem />Upgrade to Premium<i>›</i></button>
        <p>AKR Genesis © All Rights Reserved.<br /><span>Innovation • Intelligence • Infinity</span></p>
      </div>
    </aside>
  );

  return (
    <div className="oc" data-theme={theme}>
      {Sidebar}
      {side && <button aria-label="Close menu" className="oc-scrim" onClick={() => setSide(false)} />}
      <main className="oc-main">
        <header className="oc-top">
          <button onClick={() => setSide(true)} className="oc-icon oc-burger" aria-label="Open menu"><Ic n="menu" /></button>
          <span className="oc-title"><b>ORIS</b></span>
          {!online && <span className="oc-off">Offline</span>}
          <span className="oc-gap" />
          <CreditsChip bal={credits.bal} low={credits.low} onClick={() => setPanel(true)} />
          <button onClick={flip} className="oc-icon" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}><Ic n={theme === 'dark' ? 'sun' : 'moon'} /></button>
        </header>
        {credits.low && !barOff && <LowCreditsBar onOpen={() => setPanel(true)} onClose={() => setBarOff(true)} />}
        <div className="oc-scroll" onScroll={(e) => { const b = e.currentTarget; follow.current = b.scrollHeight - b.scrollTop - b.clientHeight < 120; }}>
          {msgs.length === 0 ? (
            <div className="oc-hero">
              <div className="oc-orb"><span className="halo" /><span className="coin"><img src="/site/oris-mark.webp" alt="ORIS" width="640" height="640" /></span><span className="pad" /></div>
              <h1>Hello. I’m <b>ORIS</b>,</h1>
              <p className="sub">Your AI Companion</p>
              <div className="oc-rule"><i /></div>
              <p className="ask">What would you like to explore today?</p>
              <div className="oc-chips">{CHIPS.map(([ic, c]) => <button key={c} onClick={() => send(c)}><Ic n={ic} />{c}</button>)}</div>
            </div>
          ) : (
            <div className="oc-msgs">
              {msgs.map((m) => {
                const mine = m.role === 'user';
                const last = m.id === msgs[msgs.length - 1]?.id;
                return (
                  <div key={m.id} className={'oc-m' + (mine ? ' me' : '')}>
                    {!mine && <span className="oc-av"><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>}
                    <div className={'oc-b' + (mine ? ' me' : m.error ? ' err' : '')}>
                      {m.image ? (
                        <figure className="oc-pic">
                          <img src={m.image} alt={m.pic} onLoad={() => { if (follow.current) bottom.current?.scrollIntoView({ block: 'end' }); }} />
                          <figcaption>
                            <a href={m.image} download="oris-picture.jpg" className="oc-btn sm">Download</a>
                            <span>4 credits used. Pictures are not saved, so download it now.</span>
                          </figcaption>
                        </figure>
                      ) : m.content
                        ? (mine || m.error ? m.content : <Md text={m.content} sources={m.sources} />)
                        : <span className="oc-dots" role="status" aria-label={m.pic ? 'Making your picture' : 'ORIS is thinking'}><i /><i /><i />{m.pic && <b>Making your picture…</b>}</span>}
                      {m.sources && m.sources.length > 0 && m.content && (
                        <div className="oc-src">
                          <div>Sources</div>
                          <div className="l">{m.sources.map((s, i) => <a key={i} href={s.url} target="_blank" rel="noopener noreferrer">{i + 1}. {s.title}{s.domain ? ` · ${s.domain}` : ''}{s.date ? ` · ${s.date}` : ''}</a>)}</div>
                        </div>
                      )}
                      {m.cut && m.content && !busy && last && (
                        <div className="oc-note">This answer reached the length limit and is not finished. <button onClick={() => send('Please continue exactly where you stopped. Do not repeat anything.')} className="oc-btn sm">Continue ▸</button></div>
                      )}
                      {m.note && m.content && <div className="oc-note sm">Live search did not run: {m.note}</div>}
                      {m.error && !m.noRetry && <button onClick={() => { const before = msgs.slice(0, msgs.findIndex((x) => x.id === m.id)); void (m.pic ? makePicture(m.pic, before) : send(undefined, before)); }} className="oc-retry">Try again</button>}
                      {m.at && m.content && !m.error && <div className="oc-time">{clock(m.at)}</div>}
                    </div>
                  </div>
                );
              })}
              <div ref={bottom} />
            </div>
          )}
        </div>

        <div className="oc-compose">
          <div className="oc-modes" role="group" aria-label="What to do">
            <button type="button" aria-pressed={mode === 'chat'} onClick={() => setMode('chat')}>Chat</button>
            <button type="button" aria-pressed={mode === 'image'} onClick={() => { setMode('image'); box.current?.focus(); }}>Create image <small>4 credits</small></button>
            <button type="button" onClick={() => setDlg('video')}>Video <small>Premium</small></button>
          </div>
          {text.length > limit * 0.8 && (
            <p className={'oc-count' + (over ? ' bad' : '')} role={over ? 'alert' : undefined}>
              {text.length.toLocaleString('en-US')} / {limit.toLocaleString('en-US')}{over ? ` · ${(text.length - limit).toLocaleString('en-US')} too many. ${mode === 'image' ? 'Please describe it in fewer words.' : 'Please split it into more than one message.'} Nothing was cut.` : ''}
            </p>
          )}
          <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="oc-form">
            <span className="osp"><Ic n="spark" s={24} /></span>
            <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder={mode === 'image' ? 'Describe it in English…' : 'Message ORIS…'} aria-label={mode === 'image' ? 'Picture description' : 'Message to ORIS'}
              // on phones Enter makes a new line (there is no Shift key to hold); the button sends
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !window.matchMedia('(pointer: coarse)').matches) { e.preventDefault(); void send(); } }} />
            {busy && !drawing
              ? <button type="button" onClick={() => abort.current?.abort()} className="oc-stop">Stop</button>
              : <button type="submit" disabled={!text.trim() || over || drawing} className="oc-send" aria-label={mode === 'image' ? 'Make picture' : 'Send'}>➤</button>}
          </form>
          <p className="oc-disc"><Ic n="shield" s={16} /><span>ORIS can make mistakes. Check important facts.</span><i>|</i><span>{usage ? `${Math.max(0, usage.limit - usage.used)} of ${usage.limit} messages left today` : 'Daily limit: 40 messages.'}</span></p>
        </div>
      </main>
        {panel && credits.bal !== null && <CreditsPanel bal={credits.bal} low={credits.low} onClose={() => setPanel(false)} />}
        {dlg === 'features' && (
          <Modal title="Explore ORIS" onClose={() => setDlg(null)}>
            <ul className="oc-feat">{FEATURES.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          </Modal>
        )}
        {dlg === 'settings' && (
          <Modal title="Settings" onClose={() => setDlg(null)}>
            <p className="oc-mute">Signed in as {user?.email}</p>
            <div className="oc-set">
              <span>Theme</span>
              <button onClick={flip} className="oc-btn sm">{theme === 'dark' ? 'Dark · switch to light' : 'Light · switch to dark'}</button>
            </div>
            <div className="oc-set">
              <span>Log out of this device</span>
              <button onClick={() => { void signOut(); }} className="oc-btn sm">Log out</button>
            </div>
            <div className="oc-set">
              <span>Delete all my conversations</span>
              <button onClick={async () => { if (confirm('Delete ALL your conversations? This cannot be undone.')) { await api.deleteAllConversations(userId); newChat(); setConvs([]); setDlg(null); } }} className="oc-btn sm danger">Delete all</button>
            </div>
          </Modal>
        )}
        {dlg === 'video' && (
          <Modal title="Video" onClose={() => setDlg(null)}>
            <p className="oc-warn">Video is only for Premium members. Premium is not open yet, so video is not available to anyone yet.</p>
            <button onClick={() => { setDlg(null); setPanel(true); }} className="oc-btn wide">See Premium</button>
          </Modal>
        )}
    </div>
  );
}
