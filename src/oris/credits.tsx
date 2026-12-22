import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Official credit and price rules (founder, 19 and 22 Dec 2026). The database enforces the credit rules; this file only SHOWS them.
export const FREE_CREDITS = 20;       // given once per account, never refreshed
export const PER_IMAGE = 4;
export const PREMIUM_INR = 129;       // per month, Indian rupees
export const PREMIUM_USD_APPROX = 1.39; // guide only: 129 x 0.01077 (Wise, 22 Dec 2026). Changes with the exchange rate.
const SUBSCRIBE_MAIL = 'mailto:akr.genesis0@gmail.com?subject=' + encodeURIComponent('Tell me when ORIS Premium opens');

export function useCredits() {
  const [bal, setBal] = useState<number | null>(null);
  const refresh = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.rpc('get_credits');
      if (error || !data || data.ok !== true) return;
      setBal(Number(data.balance));
    } catch { /* leave as unknown: the chip then stays hidden */ }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return { bal, refresh, low: bal !== null && bal < PER_IMAGE };
}

export function CreditsChip({ bal, low, onClick }: { bal: number | null; low: boolean; onClick: () => void }) {
  if (bal === null) return null;
  return (
    <button onClick={onClick} aria-label={`Image credits: ${bal}. Open credits and Premium`}
      className={`ml-auto flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition ${low ? 'border-amber-300/60 bg-amber-300/10 text-amber-200' : 'border-gold/40 text-gold hover:bg-gold/10'}`}>
      <span aria-hidden="true">✦</span>{bal} credits
    </button>
  );
}

export function LowCreditsBar({ onOpen, onClose }: { onOpen: () => void; onClose: () => void }) {
  return (
    <div role="status" className="flex items-center gap-3 border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm text-amber-100">
      <span className="min-w-0 flex-1">You have used your free credits. Upgrade to Premium to keep creating images.</span>
      <button onClick={onOpen} className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-black hover:brightness-110">See Premium</button>
      <button onClick={onClose} aria-label="Dismiss" className="shrink-0 text-amber-100/60 hover:text-amber-100">✕</button>
    </div>
  );
}

export function CreditsPanel({ bal, low, onClose }: { bal: number; low: boolean; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const images = Math.floor(bal / PER_IMAGE);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Credits and Premium" onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#0e1016] p-5 shadow-[0_20px_60px_rgba(0,0,0,.6)]">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-medium">Your credits</h2>
          <button onClick={onClose} aria-label="Close" className="text-white/50 hover:text-white">✕</button>
        </div>
        <div className="mt-3 rounded-xl border border-gold/30 bg-gold/5 px-4 py-4 text-center">
          <div className="text-4xl font-semibold text-gold">{bal}</div>
          <div className="mt-1 text-sm text-white/70">credits left · enough for {images} {images === 1 ? 'image' : 'images'}</div>
        </div>
        {low && (
          <p role="alert" className="mt-3 rounded-xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
            You have used all your free credits. Upgrade to Premium to keep creating.
          </p>
        )}
        <ul className="mt-4 space-y-1.5 text-sm text-white/70">
          <li>• Every account gets {FREE_CREDITS} free credits, once. They do not refresh.</li>
          <li>• One image costs {PER_IMAGE} credits.</li>
          <li>• Image creation is being added to ORIS. Your credits are saved for it.</li>
        </ul>
        <div className="mt-5 rounded-xl border border-cyan/30 bg-cyan/5 p-4">
          <div className="text-xs tracking-[0.2em] text-cyan">ORIS PREMIUM</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-semibold">₹{PREMIUM_INR}</span><span className="text-white/60">/ month</span>
          </div>
          <div className="text-sm text-white/60">about ${PREMIUM_USD_APPROX.toFixed(2)} USD</div>
          <p className="mt-2 text-xs text-white/50">The price is in Indian rupees. The dollar amount is only a guide and changes with the exchange rate. What Premium includes will be shown here before you pay.</p>
          <button disabled className="mt-3 w-full cursor-not-allowed rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white/60">Subscribe · opening soon</button>
          <a href={SUBSCRIBE_MAIL} className="mt-2 block text-center text-xs text-cyan hover:underline">Email us to be told when it opens</a>
        </div>
      </div>
    </div>
  );
}
