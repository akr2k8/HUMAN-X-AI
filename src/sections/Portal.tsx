import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';

export const TRAVEL_FLAG = 'hxai-travel';

const I = {
  mail: 'M4 6h16v12H4z M4 7l8 6 8-6',
  lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 20a8 8 0 0 1 16 0',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M3 3l18 18 M10.6 6.2A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9 M6.5 6.7A17 17 0 0 0 2 12s4 7 10 7a9.6 9.6 0 0 0 3.9-.8',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
};
function Icon({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3A12 12 0 1 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 1 0 44 24c0-1.3-.1-2.7-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8A12 12 0 0 1 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7A20 20 0 0 0 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  );
}

function Field({
  icon, label, type = 'text', value, onChange, placeholder, autoComplete,
}: {
  icon: string; label: string; type?: string; value: string; onChange: (v: string) => void; placeholder: string; autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <label className="gate-field block">
      <span className="mb-1.5 block text-[11px] font-medium tracking-wide text-cyan">{label}</span>
      <span className="gate-input flex items-center gap-3 rounded-xl border border-white/15 bg-void/55 px-4">
        <Icon d={icon} className="h-[18px] w-[18px] shrink-0 text-white/55" />
        <input
          className="w-full bg-transparent py-3 text-sm text-white placeholder-white/35 outline-none"
          type={isPw && show ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
        />
        {isPw && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="text-white/55 hover:text-white">
            <Icon d={show ? I.eyeOff : I.eye} className="h-[18px] w-[18px]" />
          </button>
        )}
      </span>
    </label>
  );
}

function Card({ title, sub, children, className = '' }: { title: string; sub: string; children: ReactNode; className?: string }) {
  return (
    <div className={`gate-card relative w-full rounded-2xl border border-white/15 bg-void/55 p-6 backdrop-blur-md sm:p-8 ${className}`}>
      <i className="gate-corner tl" /><i className="gate-corner tr" /><i className="gate-corner bl" /><i className="gate-corner br" />
      <p className="text-center font-display text-lg tracking-[0.18em] text-white">
        HUMAN <span className="gate-x">X</span> AI
      </p>
      <h3 className="mt-3 text-center text-2xl font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-center text-sm font-light text-white/70">{sub}</p>
      <div className="mx-auto my-5 flex items-center justify-center gap-3 text-gold">
        <span className="h-px w-16 bg-gradient-to-r from-transparent to-gold/70" />✦<span className="h-px w-16 bg-gradient-to-l from-transparent to-gold/70" />
      </div>
      {children}
    </div>
  );
}

const Or = () => (
  <div className="my-4 flex items-center gap-3 text-[10px] tracking-[0.3em] text-white/45">
    <span className="h-px flex-1 bg-white/15" />OR<span className="h-px flex-1 bg-white/15" />
  </div>
);
const Msg = ({ text }: { text: string | null }) =>
  text ? (
    <p role="alert" className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold">{text}</p>
  ) : null;

/** ALLY waits at the gateway. Plays only while visible, to save battery. */
function AllyAtGate() {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      const v = vid.current;
      if (!v) return;
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="gate-ally relative mx-auto">
      <div className="gate-bubble">
        <b>Hey there!</b>
        <span>Welcome to HUMAN X AI.</span>
        <em>— ALLY</em>
      </div>
      <div className="gate-ally-frame">
        <video ref={vid} src="/videos/ally/idle.mp4" poster="/images/ally-home.webp" muted loop playsInline preload="metadata" aria-label="ALLY waiting at the gateway" />
      </div>
      <div className="gate-platform" aria-hidden="true" />
    </div>
  );
}

function GateBackdrop() {
  return (
    <div className="gate-bg" aria-hidden="true">
      <div className="gate-stars" />
      <div className="gate-aurora" />
      <div className="gate-sun" />
      <div className="gate-earth"><div className="gate-lights" /></div>
      <div className="gate-sat gate-sat1" />
      <div className="gate-sat gate-sat2" />
      <i className="gate-frame l" /><i className="gate-frame r" />
    </div>
  );
}

const social: [string, string, string][] = [
  ['Instagram', 'https://www.instagram.com/akr.genesis', 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M17.5 6.5h.01'],
  ['Facebook', 'https://www.facebook.com/akr.genesis', 'M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5A.5.5 0 0 1 14 8z'],
  ['X', 'https://x.com/AKRGENESIS', 'M4 4l16 16 M20 4L4 20'],
];

/** The Gateway: the login scene. Logging in opens it and carries you to ALLY. */
export default function Portal() {
  const { user, loading, configured, signIn, signUp, signInWithGoogle, signOut } = useAuth();
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [busy, setBusy] = useState(false);
  const [msgIn, setMsgIn] = useState<string | null>(null);
  const [msgUp, setMsgUp] = useState<string | null>(null);
  const [inEmail, setInEmail] = useState('');
  const [inPw, setInPw] = useState('');
  const [name, setName] = useState('');
  const [upEmail, setUpEmail] = useState('');
  const [upPw, setUpPw] = useState('');
  const [upPw2, setUpPw2] = useState('');
  const [adult, setAdult] = useState(false);

  const mark = () => { try { sessionStorage.setItem(TRAVEL_FLAG, '1'); } catch { /* ignore */ } };
  const unmark = () => { try { sessionStorage.removeItem(TRAVEL_FLAG); } catch { /* ignore */ } };

  // Coming back with the Back button must not stay on "PLEASE WAIT"; Google errors show kindly.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(false); unmark(); } };
    window.addEventListener('pageshow', onShow);
    const q = new URLSearchParams(window.location.hash.replace(/^#/, '') || window.location.search);
    if (q.get('error') || q.get('error_description')) {
      unmark();
      setMsgIn('Google sign-in did not finish. Please try again.');
      window.history.replaceState(null, '', window.location.pathname);
    }
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  async function doSignIn(e: FormEvent) {
    e.preventDefault();
    setMsgIn(null);
    if (!inEmail.trim()) return setMsgIn('Please enter your email.');
    if (inPw.length < 8) return setMsgIn('Password must be at least 8 characters.');
    setBusy(true); mark();
    const r = await signIn(inEmail.trim(), inPw);
    setBusy(false);
    if (r.error) { unmark(); setMsgIn(r.error); }
  }
  async function doSignUp(e: FormEvent) {
    e.preventDefault();
    setMsgUp(null);
    if (!name.trim()) return setMsgUp('Please enter your full name.');
    if (!upEmail.trim()) return setMsgUp('Please enter your email.');
    if (upPw.length < 8) return setMsgUp('Password must be at least 8 characters.');
    if (upPw !== upPw2) return setMsgUp('The two passwords do not match.');
    if (!adult) return setMsgUp('Please confirm that you are 18 or older.');
    setBusy(true); mark();
    const r = await signUp(upEmail.trim(), upPw, name.trim());
    setBusy(false);
    if (r.error) { unmark(); setMsgUp(r.error); }
  }
  async function google(which: 'in' | 'up') {
    const set = which === 'in' ? setMsgIn : setMsgUp;
    set(null);
    if (which === 'up' && !adult) return set('Please confirm that you are 18 or older.');
    setBusy(true); mark();
    const r = await signInWithGoogle();
    if (r.error) { unmark(); setBusy(false); set(r.error); }
  }

  const btn =
    'gate-btn relative w-full overflow-hidden rounded-xl border border-cyan/60 py-3.5 text-sm font-semibold tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-50';
  const gbtn =
    'flex w-full items-center justify-center gap-3 rounded-xl border border-white/25 bg-white/5 py-3 text-sm font-medium text-white hover:border-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50';
  const display = (user?.user_metadata?.full_name as string | undefined) || user?.email || '';

  return (
    <section id="gateway" data-layer="gate" className="gate relative flex min-h-screen flex-col items-center overflow-hidden px-5 pb-10 pt-24 sm:pt-28">
      <GateBackdrop />

      <header className="gate-brand reveal relative z-10 text-center">
        <p className="font-display text-xl tracking-[0.3em] text-white sm:text-2xl">
          AKR <span className="text-gold">GENESIS</span>
        </p>
        <p className="mt-1 text-[9px] tracking-[0.35em] text-white/60 sm:text-[10px]">INNOVATION · INTELLIGENCE · INFINITY</p>
        <p className="mt-3 font-display text-lg tracking-[0.25em] text-white sm:text-xl">
          HUMAN <span className="gate-x">X</span> AI
        </p>
      </header>

      <div className="relative z-10 mt-6 grid w-full max-w-6xl items-center gap-6 lg:mt-8 lg:grid-cols-[minmax(240px,1fr)_minmax(0,1.9fr)] lg:gap-10">
        <AllyAtGate />

        {loading ? (
          <p className="py-16 text-center text-sm tracking-widest text-white/60">OPENING THE GATEWAY…</p>
        ) : user ? (
          <Card title={`Welcome, ${display}`} sub="The gateway is open. ALLY is waiting for you." className="mx-auto max-w-md">
            <a href="#ally" className={`${btn} gate-btn-go block text-center`}>
              GO TO ALLY
            </a>
            <button onClick={signOut} className="mt-4 block w-full text-xs tracking-widest text-white/55 hover:text-white">
              LOG OUT
            </button>
          </Card>
        ) : (
          <div>
            <div className="mx-auto mb-5 grid max-w-sm grid-cols-2 rounded-full border border-white/20 bg-void/60 p-1 text-sm backdrop-blur lg:hidden">
              {(['in', 'up'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTab(t)}
                  className={`rounded-full py-2.5 ${tab === t ? 'bg-cyan/25 text-white' : 'text-white/60'}`}>
                  {t === 'in' ? 'Sign In' : 'Create Account'}
                </button>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className={`${tab === 'in' ? '' : 'hidden'} lg:block`}>
                <Card title="Welcome Back" sub="Enter the future of human and AI collaboration." className="gate-card-in">
                  <form onSubmit={doSignIn} className="space-y-4" noValidate>
                    <Field icon={I.mail} label="Email Address" type="email" value={inEmail} onChange={setInEmail} placeholder="Enter your email" autoComplete="email" />
                    <Field icon={I.lock} label="Password" type="password" value={inPw} onChange={setInPw} placeholder="Enter your password" autoComplete="current-password" />
                    <Msg text={msgIn} />
                    <button disabled={busy || !configured} className={btn}>
                      {busy ? 'PLEASE WAIT…' : <span className="inline-flex items-center gap-2">Sign In <Icon d={I.arrow} className="h-4 w-4" /></span>}
                    </button>
                  </form>
                  <Or />
                  <button type="button" onClick={() => google('in')} disabled={busy || !configured} className={gbtn}>
                    <GoogleG /> Continue with Google
                  </button>
                  <p className="mt-5 text-center text-sm text-white/70">
                    Don&apos;t have an account?{' '}
                    <button type="button" onClick={() => setTab('up')} className="text-gold hover:underline lg:pointer-events-none">
                      Create an Account →
                    </button>
                  </p>
                  <p className="mt-2 text-center text-[11px] text-white/45">By continuing, you confirm that you are 18 or older.</p>
                </Card>
              </div>

              <div className={`${tab === 'up' ? '' : 'hidden'} lg:block`}>
                <Card title="Create Account" sub="Join the next generation of intelligence." className="gate-card-up">
                  <form onSubmit={doSignUp} className="space-y-4" noValidate>
                    <Field icon={I.user} label="Full Name" value={name} onChange={setName} placeholder="e.g. Alex Mercer" autoComplete="name" />
                    <Field icon={I.mail} label="Email Address" type="email" value={upEmail} onChange={setUpEmail} placeholder="e.g. alex@example.com" autoComplete="email" />
                    <div className="grid gap-4">
                      <Field icon={I.lock} label="Password" type="password" value={upPw} onChange={setUpPw} placeholder="At least 8 characters" autoComplete="new-password" />
                      <Field icon={I.lock} label="Confirm Password" type="password" value={upPw2} onChange={setUpPw2} placeholder="Re-enter password" autoComplete="new-password" />
                    </div>
                    <label className="flex items-start gap-3 text-xs font-light leading-relaxed text-white/75">
                      <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#4fd8e8]" />
                      I confirm that I am 18 years old or older.
                    </label>
                    <Msg text={msgUp} />
                    <button disabled={busy || !configured} className={btn}>
                      {busy ? 'PLEASE WAIT…' : <span className="inline-flex items-center gap-2">Create Account <Icon d={I.arrow} className="h-4 w-4" /></span>}
                    </button>
                  </form>
                  <Or />
                  <button type="button" onClick={() => google('up')} disabled={busy || !configured} className={gbtn}>
                    <GoogleG /> Register with Google
                  </button>
                  <p className="mt-5 text-center text-sm text-white/70">
                    Already have an account?{' '}
                    <button type="button" onClick={() => setTab('in')} className="text-gold hover:underline lg:pointer-events-none">
                      Sign In →
                    </button>
                  </p>
                </Card>
              </div>
            </div>
            {!configured && <p className="mt-4 text-center text-xs text-white/50">Login is being connected. It opens very soon.</p>}
          </div>
        )}
      </div>

      <footer className="relative z-10 mt-10 flex w-full max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-white/55 sm:flex-row">
        <span>AKR Genesis © All Rights Reserved.</span>
        <span className="flex gap-4">
          {social.map(([label, href, d]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="text-white/70 hover:text-gold">
              <Icon d={d} className="h-5 w-5" />
            </a>
          ))}
        </span>
      </footer>
    </section>
  );
}

/** Full-screen "time travel" when the gateway opens after login. */
export function PortalTravel() {
  return (
    <div className="travel" aria-hidden="true">
      <div className="travel-ring" />
      <div className="travel-ring travel-ring2" />
      <div className="travel-flash" />
      <p className="travel-text">CROSSING THE GATEWAY</p>
    </div>
  );
}
