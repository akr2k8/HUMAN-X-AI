import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, authConfigured } from '../lib/supabase';

type Result = { error: string | null };
type Auth = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  signUp: (email: string, password: string, name?: string, captcha?: string) => Promise<Result>;
  signIn: (email: string, password: string, captcha?: string) => Promise<Result>;
  signInWithGoogle: () => Promise<Result>;
  recovering: boolean;
  resetPassword: (email: string, captcha?: string) => Promise<Result>;
  updatePassword: (password: string) => Promise<Result>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

function friendly(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is not correct.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'This email already has an account. Please log in instead.';
  if (m.includes('password') && m.includes('characters')) return 'Password must be at least 8 characters.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Please wait a little and try again.';
  if (m.includes('email') && m.includes('invalid')) return 'Please enter a valid email address.';
  if (m.includes('network') || m.includes('fetch')) return 'Connection problem. Check your internet and try again.';
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(authConfigured);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      setSession(s);
      if (e === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const notReady = { error: 'Login is being connected. Please try again soon.' };
  const value: Auth = {
    user: session?.user ?? null,
    loading,
    configured: authConfigured,
    async signUp(email, password, name, captcha) {
      if (!supabase) return notReady;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: name ? { full_name: name } : {}, captchaToken: captcha || undefined },
      });
      if (error) return { error: friendly(error.message) };
      // With "Confirm email" off, Supabase returns a session straight away.
      if (!data.session) return { error: 'Account created. Please log in.' };
      return { error: null };
    },
    async signIn(email, password, captcha) {
      if (!supabase) return notReady;
      const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: captcha || undefined } });
      return { error: error ? friendly(error.message) : null };
    },
    async signInWithGoogle() {
      if (!supabase) return notReady;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + window.location.pathname },
      });
      return { error: error ? friendly(error.message) : null };
    },
    recovering,
    async resetPassword(email, captcha) {
      if (!supabase) return notReady;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/login', captchaToken: captcha || undefined });
      return { error: error ? friendly(error.message) : null };
    },
    async updatePassword(password) {
      if (!supabase) return notReady;
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) setRecovering(false);
      return { error: error ? friendly(error.message) : null };
    },
    async signOut() {
      await supabase?.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
