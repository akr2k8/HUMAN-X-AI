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

export const Gem = ({ s = 18 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" /><path d="M2 9h20M9 3l3 6 3-6M12 21 9 9m3 12 3-12" /></svg>
);

export function CreditsChip({ bal, low, onClick }: { bal: number | null; low: boolean; onClick: () => void }) {
  if (bal === null) return null;
  return (
    <button onClick={onClick} aria-label={`Image credits: ${bal}. Open credits and Premium`} className={'oc-chip' + (low ? ' low' : '')}>
      <Gem />{bal} credits<span aria-hidden="true">⌄</span>
    </button>
  );
}

export function LowCreditsBar({ onOpen, onClose }: { onOpen: () => void; onClose: () => void }) {
  return (
    <div role="status" className="oc-lowbar">
      <span>You have used your free credits. Upgrade to Premium to keep creating images.</span>
      <button onClick={onOpen} className="oc-btn sm">See Premium</button>
      <button onClick={onClose} aria-label="Dismiss" className="oc-x">✕</button>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="oc-overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="oc-modal">
        <div className="oc-mhead"><h2>{title}</h2><button onClick={onClose} aria-label="Close" className="oc-x">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function CreditsPanel({ bal, low, onClose }: { bal: number; low: boolean; onClose: () => void }) {
  const images = Math.floor(bal / PER_IMAGE);
  return (
    <Modal title="Your credits" onClose={onClose}>
      <div className="oc-bal"><div className="n">{bal}</div><div>credits left · enough for {images} {images === 1 ? 'image' : 'images'}</div></div>
      {low && <p role="alert" className="oc-warn">You have used all your free credits. Upgrade to Premium to keep creating.</p>}
      <ul className="oc-list">
        <li>Every account gets {FREE_CREDITS} free credits, once. They do not refresh.</li>
        <li>One image costs {PER_IMAGE} credits.</li>
        <li>Image creation is being added to ORIS. Your credits are saved for it.</li>
      </ul>
      <div className="oc-prem">
        <div className="k">ORIS PREMIUM</div>
        <div className="p"><b>₹{PREMIUM_INR}</b> / month</div>
        <div className="u">about ${PREMIUM_USD_APPROX.toFixed(2)} USD</div>
        <p>The price is in Indian rupees. The dollar amount is only a guide and changes with the exchange rate. What Premium includes will be shown here before you pay.</p>
        <button disabled className="oc-btn wide off">Subscribe · opening soon</button>
        <a href={SUBSCRIBE_MAIL} className="oc-mail">Email us to be told when it opens</a>
      </div>
    </Modal>
  );
}
