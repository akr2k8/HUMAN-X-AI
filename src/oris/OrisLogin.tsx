import { useCallback, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Link } from '../site/router';
import Turnstile, { TURNSTILE_KEY, type TurnstileHandle } from './Turnstile';
import './login.css';

type Mode = 'in' | 'up' | 'forgot' | 'new';

const Eye = ({ off }: { off: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);
const GoogleG = () => (
  <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
    <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

/** Login screen for ORIS (email + password, Google, forgot password, create account). Uses Supabase auth. */
export default function OrisLogin() {
  const { signIn, signUp, signInWithGoogle, resetPassword, updatePassword, recovering, configured, loading } = useAuth();
  const [mode, setMode] = useState<Mode>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<{ t: 'err' | 'ok'; s: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cap, setCap] = useState('');
  const ts = useRef<TurnstileHandle>(null);
  const onToken = useCallback((t: string) => setCap(t), []);
  const m: Mode = recovering ? 'new' : mode;
  const go = (x: Mode) => { setMode(x); setMsg(null); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setMsg(null);
    if (m !== 'new' && !email.includes('@')) return setMsg({ t: 'err', s: 'Please enter a valid email address.' });
    if (m !== 'forgot' && pw.length < 8) return setMsg({ t: 'err', s: 'Password must be at least 8 characters.' });
    if (TURNSTILE_KEY && m !== 'new' && !cap) return setMsg({ t: 'err', s: 'Please wait a moment for the security check, then try again.' });
    setBusy(true);
    const r =
      m === 'in' ? await signIn(email.trim(), pw, cap)
      : m === 'up' ? await signUp(email.trim(), pw, name.trim() || undefined, cap)
      : m === 'forgot' ? await resetPassword(email.trim(), cap)
      : await updatePassword(pw);
    setBusy(false);
    ts.current?.reset();   // a check token works only once
    if (r.error) setMsg({ t: r.error.startsWith('Account created') ? 'ok' : 'err', s: r.error });
    else if (m === 'forgot') setMsg({ t: 'ok', s: 'If this email has an account, a reset link is on its way. Please check your inbox.' });
  };

  const title = m === 'in' ? <>Welcome <b>Back</b></> : m === 'up' ? <>Create <b>Account</b></> : m === 'forgot' ? <>Reset <b>Password</b></> : <>New <b>Password</b></>;
  const sub = m === 'in' ? 'Sign in to continue your journey with AKR Genesis'
    : m === 'up' ? 'Join AKR Genesis and meet ORIS, your AI companion'
    : m === 'forgot' ? 'Enter your email and we will send you a reset link'
    : 'Choose a new password for your account';
  const cta = m === 'in' ? 'Sign In' : m === 'up' ? 'Create Account' : m === 'forgot' ? 'Send Reset Link' : 'Save Password';

  return (
    <div className="lg">
      <div className="lg-art" aria-hidden="true"><img src="/site/coin.webp" alt="" width="900" height="900" /></div>
      <Link to="/" className="lg-back"><span aria-hidden="true">←</span> Back to Home</Link>
      <Link className="lg-top" to="/">AKR Genesis <i /></Link>
      <div className="lg-stage">
      <Link className="lg-home" to="/" aria-label="AKR Genesis home" tabIndex={-1} />
      <form className={'lg-card ' + m} onSubmit={submit} noValidate>
        <img className="lg-coin" src="/site/coin-sm.webp" alt="AKR Genesis" width="300" height="300" />
        <p className="lg-brand">AKR.GENESIS</p>
        <p className="lg-tag">Building the Future with Robotics &amp; AI</p>
        <div className="lg-rule"><i /></div>
        <h1>{title}</h1>
        <p className="lg-sub">{sub}</p>

        {m === 'up' && (
          <label className="lg-f">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" /></svg>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" autoComplete="name" maxLength={40} aria-label="Your name" />
          </label>
        )}
        {m !== 'new' && (
          <label className="lg-f">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" autoComplete="email" aria-label="Email address" />
          </label>
        )}
        {m !== 'forgot' && (
          <label className="lg-f">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            <input type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder={m === 'in' ? 'Password' : 'Password (8+ characters)'} autoComplete={m === 'in' ? 'current-password' : 'new-password'} aria-label="Password" />
            <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><Eye off={!show} /></button>
          </label>
        )}
        {m === 'in' && <button type="button" className="lg-forgot" onClick={() => go('forgot')}>Forgot Password?</button>}

        {msg && <p role="alert" className={'lg-msg ' + msg.t}>{msg.s}</p>}
        {!configured && !loading && <p role="alert" className="lg-msg err">Login is being connected. Please try again soon.</p>}

        <Turnstile ref={ts} onToken={onToken} />
        <button className="lg-go" disabled={busy || loading}>
          <span>{busy ? 'Please wait…' : cta}</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>

        {(m === 'in' || m === 'up') && (
          <>
            <div className="lg-or"><span>OR</span></div>
            <button type="button" className="lg-google" onClick={async () => { const r = await signInWithGoogle(); if (r.error) setMsg({ t: 'err', s: r.error }); }}>
              <GoogleG /> Continue with Google
            </button>
          </>
        )}
        <p className="lg-switch">
          {m === 'in' ? <>Don’t have an account? <button type="button" onClick={() => go('up')}>Create Account</button></>
            : m === 'new' ? null
            : <>{m === 'up' ? 'Already have an account?' : 'Remembered it?'} <button type="button" onClick={() => go('in')}>Sign In</button></>}
        </p>
      </form>
      </div>
      <p className="lg-copy"><i />© AKR Genesis. All Rights Reserved.</p>
      <p className="lg-motto">Dream <b>•</b> Build <b>•</b> Innovate</p>
    </div>
  );
}
