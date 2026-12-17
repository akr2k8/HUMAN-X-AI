import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';

export const TRAVEL_FLAG = 'hxai-travel';

/** The Gateway: a time-travel portal. Logging in opens it and carries you to ALLY. */
export default function Portal() {
  const { user, loading, configured, signIn, signUp, signInWithGoogle, signOut } = useAuth();
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const mark = () => {
    try { sessionStorage.setItem(TRAVEL_FLAG, '1'); } catch { /* ignore */ }
  };
  const unmark = () => {
    try { sessionStorage.removeItem(TRAVEL_FLAG); } catch { /* ignore */ }
  };

  // Coming back with the Back button (page restored from memory) must not stay on "PLEASE WAIT".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setBusy(false);
        unmark();
      }
    };
    window.addEventListener('pageshow', onShow);
    // Google or Supabase can send us back with an error in the address: show it kindly.
    const q = new URLSearchParams(window.location.hash.replace(/^#/, '') || window.location.search);
    if (q.get('error') || q.get('error_description')) {
      unmark();
      setTab('in');
      setMsg('Google sign-in did not finish. Please try again.');
      window.history.replaceState(null, '', window.location.pathname);
    }
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (tab === 'up' && !adult) return setMsg('Please confirm that you are 18 or older.');
    if (password.length < 8) return setMsg('Password must be at least 8 characters.');
    setBusy(true);
    mark();
    const r = tab === 'in' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (r.error) {
      unmark();
      setMsg(r.error);
    }
  }

  async function google() {
    setMsg(null);
    if (tab === 'up' && !adult) return setMsg('Please confirm that you are 18 or older.');
    setBusy(true);
    mark();
    const r = await signInWithGoogle();
    if (r.error) {
      unmark();
      setBusy(false);
      setMsg(r.error);
    }
  }

  const field =
    'w-full rounded-lg border border-white/20 bg-void/60 px-4 py-3 text-sm text-white placeholder-white/35 outline-none focus:border-cyan/70';

  return (
    <section
      id="gateway"
      data-layer="gate"
      className="relative flex min-h-screen scroll-mt-0 flex-col items-center justify-center overflow-hidden px-6 py-24"
    >
      <p className="reveal flex items-center gap-4 text-[11px] tracking-[0.4em] text-cyan">
        <span className="h-px w-10 bg-cyan/60" />
        THE GATEWAY
        <span className="h-px w-10 bg-cyan/60" />
      </p>
      <h2 className="reveal mt-5 text-center font-display text-3xl tracking-wide text-white sm:text-5xl">
        Step through to <span className="text-gold">meet ALLY</span>
      </h2>
      <p className="reveal mt-4 max-w-md text-center font-light text-white/75">
        {user
          ? 'The gateway is open. ALLY is waiting for you.'
          : 'Create a free account or log in. The gateway will open and carry you to ALLY.'}
      </p>

      <div className="portal reveal relative mt-10 flex w-full max-w-md items-center justify-center">
        <div className="portal-ring" aria-hidden="true" />
        <div className="portal-ring portal-ring2" aria-hidden="true" />
        <div className="portal-core" aria-hidden="true" />
        <div className="portal-sparks" aria-hidden="true" />

        <div className="portal-panel relative z-10 w-full rounded-2xl border border-gold/40 bg-void/70 p-6 backdrop-blur-md sm:p-7">
          {loading ? (
            <p className="py-10 text-center text-sm tracking-widest text-white/60">OPENING THE GATEWAY…</p>
          ) : user ? (
            <div className="py-3 text-center">
              <p className="text-xs tracking-[0.3em] text-cyan">YOU ARE IN</p>
              <p className="mt-3 break-all text-sm text-white/80">{user.email}</p>
              <a
                href="#ally"
                className="mt-6 inline-block rounded-full border border-gold/80 bg-gold/10 px-7 py-3 text-xs tracking-[0.25em] text-white hover:bg-gold/25"
              >
                GO TO ALLY
              </a>
              <button onClick={signOut} className="mt-4 block w-full text-xs tracking-widest text-white/50 hover:text-white">
                LOG OUT
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 rounded-full border border-white/15 p-1 text-[11px] tracking-[0.25em]">
                {(['in', 'up'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setTab(t); setMsg(null); }}
                    className={`rounded-full py-2 ${tab === t ? 'bg-gold/20 text-white' : 'text-white/55 hover:text-white'}`}
                  >
                    {t === 'in' ? 'LOG IN' : 'SIGN UP'}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="space-y-3" noValidate>
                <input
                  className={field}
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <input
                  className={field}
                  type="password"
                  autoComplete={tab === 'in' ? 'current-password' : 'new-password'}
                  placeholder="Password (8 or more characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {tab === 'up' && (
                  <label className="flex items-start gap-3 text-xs font-light leading-relaxed text-white/70">
                    <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#d9b25f]" />
                    I confirm that I am 18 years old or older.
                  </label>
                )}
                {msg && (
                  <p role="alert" className="rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold">
                    {msg}
                  </p>
                )}
                <button
                  disabled={busy || !configured}
                  className="w-full rounded-full border border-gold/80 bg-gold/15 py-3 text-xs tracking-[0.3em] text-white hover:bg-gold/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? 'PLEASE WAIT…' : tab === 'in' ? 'OPEN THE GATEWAY' : 'CREATE ACCOUNT'}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3 text-[10px] tracking-[0.3em] text-white/40">
                <span className="h-px flex-1 bg-white/15" />OR<span className="h-px flex-1 bg-white/15" />
              </div>
              <button
                type="button"
                onClick={google}
                disabled={busy || !configured}
                className="w-full rounded-full border border-white/30 bg-white/5 py-3 text-xs tracking-[0.25em] text-white/90 hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                CONTINUE WITH GOOGLE
              </button>
              {!configured && (
                <p className="mt-4 text-center text-[11px] text-white/45">Login is being connected. It opens very soon.</p>
              )}
            </>
          )}
        </div>
      </div>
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
