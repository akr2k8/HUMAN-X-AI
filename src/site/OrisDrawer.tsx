// Quick ORIS drawer on the homepage. It uses the same streaming client and endpoint as the ORIS page
// (streamChat in src/oris/api.ts), with the same signed-in session. It does not save conversations.
import { useEffect, useRef, useState } from 'react';
import { Link } from './router';
import * as api from '../oris/api';

type Turn = { role: api.Role; content: string; error?: boolean };

const STARTERS = ['Explain VECTRA Unit A1 architecture', 'Summarize AKR Research', 'Build a workflow'];

export default function OrisDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 60); }, [open]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const el = log.current; if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || busy || content.length > api.MAX_MESSAGE_CHARS) return;
    const history = [...turns, { role: 'user' as const, content }];
    setTurns([...history, { role: 'assistant', content: '' }]);
    setText(''); setBusy(true);
    const ctl = new AbortController(); abort.current = ctl;
    let acc = '';
    try {
      await api.streamChat(
        history.filter((t) => !t.error).map((t) => ({ role: t.role, content: t.content })),
        (piece) => { acc += piece; setTurns((x) => x.map((m, i) => (i === x.length - 1 ? { ...m, content: acc } : m))); },
        ctl.signal,
      );
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        const msg = (e as Error).message || 'ORIS could not answer right now.';
        setTurns((x) => x.map((m, i) => (i === x.length - 1 ? { role: 'assistant', content: msg, error: true } : m)));
      }
    } finally { setBusy(false); abort.current = null; }
  };

  const stop = () => abort.current?.abort();
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(text); }
  };

  return (
    <div className={`od${open ? ' open' : ''}`} aria-hidden={!open}>
      <div className="od-scrim" onClick={onClose} />
      <section className="od-panel" role="dialog" aria-modal="true" aria-label="Ask ORIS">
        <header className="od-head">
          <div><p className="od-kicker">ORIS AI</p><h2>Quick ask</h2></div>
          <button type="button" className="od-x" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="od-log" ref={log} aria-live="polite">
          {turns.length === 0 && (
            <div className="od-starters">
              {STARTERS.map((s) => (
                <button key={s} type="button" className="od-chip" onClick={() => void send(s)}>{s}</button>
              ))}
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className={`od-msg ${t.role}${t.error ? ' err' : ''}`}>
              <span className="od-who">{t.role === 'user' ? 'You' : 'ORIS'}</span>
              <p>{t.content || (busy && i === turns.length - 1 ? '…' : '')}</p>
            </div>
          ))}
        </div>
        <footer className="od-foot">
          <textarea
            ref={input}
            className="od-input"
            rows={1}
            value={text}
            placeholder="Ask ORIS anything"
            maxLength={api.MAX_MESSAGE_CHARS}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Message to ORIS"
          />
          {busy
            ? <button type="button" className="od-send" onClick={stop}>Stop</button>
            : <button type="button" className="od-send" onClick={() => void send(text)} disabled={!text.trim()}>Send</button>}
        </footer>
        <p className="od-note">Signed-in users only. <Link to="/oris" onClick={onClose}>Open the full ORIS page</Link></p>
      </section>
    </div>
  );
}
