import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

// Cloudflare Turnstile (free bot check). Only active when VITE_TURNSTILE_SITE_KEY is set.
// The site key is PUBLIC by design. The secret key goes only into the Supabase dashboard, never here.
export const TURNSTILE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '';

type TS = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
declare global { interface Window { turnstile?: TS } }

let loading: Promise<void> | null = null;
function load(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('turnstile')); };
    document.head.appendChild(s);
  });
  return loading;
}

export type TurnstileHandle = { reset: () => void };
const Turnstile = forwardRef<TurnstileHandle, { onToken: (t: string) => void }>(function Turnstile({ onToken }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string>();
  useImperativeHandle(ref, () => ({ reset: () => { onToken(''); if (id.current) window.turnstile?.reset(id.current); } }), [onToken]);
  useEffect(() => {
    if (!TURNSTILE_KEY) return;
    let gone = false;
    load().then(() => {
      if (gone || !box.current || !window.turnstile) return;
      id.current = window.turnstile.render(box.current, {
        sitekey: TURNSTILE_KEY, appearance: 'interaction-only', theme: 'light',
        callback: (t: string) => onToken(t), 'expired-callback': () => onToken(''), 'error-callback': () => onToken(''),
      });
    }).catch(() => onToken(''));
    return () => { gone = true; if (id.current) window.turnstile?.remove(id.current); };
  }, [onToken]);
  return TURNSTILE_KEY ? <div ref={box} className="lg-ts" /> : null;
});
export default Turnstile;
