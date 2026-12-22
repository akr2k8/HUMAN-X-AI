import { useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';

/** Login / create account for ORIS. Uses Supabase email+password and Google (set up earlier). */
export default function OrisLogin() {
  const { signIn, signUp, signInWithGoogle, configured, loading } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setMsg(null);
    if (!email.includes('@')) return setMsg('Please enter a valid email address.');
    if (pw.length < 8) return setMsg('Password must be at least 8 characters.');
    setBusy(true);
    const r = mode === 'in' ? await signIn(email.trim(), pw) : await signUp(email.trim(), pw, name.trim() || undefined);
    setBusy(false);
    if (r.error) setMsg(r.error);
  };

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#07080c] px-4 py-10 text-white">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <img src="/site/mark-light.webp" alt="AKR Genesis" width="936" height="844" className="mx-auto h-14 w-auto" />
          <h1 className="mt-4 font-display text-3xl tracking-[0.3em] text-gold">ORIS</h1>
          <p className="mt-1 text-sm text-white/60">Your AI Companion</p>
        </div>
        <form onSubmit={submit} className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-[#0e1016] p-5 shadow-[0_20px_60px_rgba(0,0,0,.5)]">
          <h2 className="text-lg font-medium">{mode === 'in' ? 'Log in to ORIS' : 'Create your account'}</h2>
          {mode === 'up' && (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" autoComplete="name" maxLength={40}
              className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm outline-none placeholder:text-white/40 focus:border-cyan/70" />
          )}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" required
            className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm outline-none placeholder:text-white/40 focus:border-cyan/70" />
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password (8+ characters)" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required
            className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm outline-none placeholder:text-white/40 focus:border-cyan/70" />
          {msg && <p role="alert" className="text-sm text-amber-300">{msg}</p>}
          {!configured && !loading && <p role="alert" className="text-sm text-amber-300">Login is being connected. Please try again soon.</p>}
          <button disabled={busy || loading} className="w-full rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50">
            {busy ? 'Please wait…' : mode === 'in' ? 'Log in' : 'Create account'}
          </button>
          <div className="flex items-center gap-3 text-xs text-white/40"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
          <button type="button" onClick={async () => { const r = await signInWithGoogle(); if (r.error) setMsg(r.error); }}
            className="w-full rounded-xl border border-white/20 px-4 py-3 text-sm transition hover:bg-white/5">Continue with Google</button>
          <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }} className="block w-full pt-1 text-center text-xs text-cyan hover:underline">
            {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Log in'}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-white/40">
          <a href="/" className="hover:text-white/70">← Back to AKR Genesis</a>
        </p>
      </div>
    </div>
  );
}
