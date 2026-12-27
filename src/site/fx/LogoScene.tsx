import { useEffect, useRef } from 'react';

// Homepage scroll section: the AKR logo turns and rises on a glowing ring,
// and the name "AKR GENESIS" reveals letter by letter as you scroll.
// Scrolling back reverses it. Transform and opacity only. Reduced motion: final frame, no movement.
const WORD = 'AKR GENESIS'.split('');

export default function LogoScene() {
  const wrap = useRef<HTMLElement>(null);
  const coin = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const letters = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    const el = wrap.current, c = coin.current, r = ring.current;
    if (!el || !c || !r) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (x: number) => Math.min(1, Math.max(0, x));

    const paint = (p: number) => {
      const turn = reduce ? 0 : p * 540;
      c.style.transform = `translate3d(0, ${((1 - p) * 40).toFixed(2)}px, 0) rotateY(${turn.toFixed(1)}deg) scale(${(0.8 + 0.2 * p).toFixed(3)})`;
      r.style.transform = `translate(-50%, -50%) rotateX(68deg) rotateZ(${(reduce ? 0 : p * 200).toFixed(1)}deg) scale(${(0.9 + 0.15 * p).toFixed(3)})`;
      r.style.opacity = String(clamp(0.2 + 0.8 * p));
      letters.current.forEach((s, i) => {
        if (!s) return;
        const k = clamp((p - i * 0.05) * 3);
        s.style.opacity = String(k);
        s.style.transform = `translate3d(0, ${((1 - k) * 28).toFixed(2)}px, 0)`;
      });
    };

    const progress = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      return clamp(-rect.top / Math.max(1, total));
    };
    const target = { v: progress() }, eased = { v: target.v };
    const onScroll = () => { target.v = progress(); if (reduce) paint(target.v); };
    window.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      eased.v += (target.v - eased.v) * (1 - Math.exp(-dt * 5));
      paint(eased.v);
      raf = requestAnimationFrame(draw);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce) { paint(target.v); return; }
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); }
    };
    document.addEventListener('visibilitychange', start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section className="ss ls" ref={wrap} aria-label="AKR Genesis">
      <div className="ls-stick">
        <div className="ls-stage">
          <div className="ls-ring" ref={ring} aria-hidden="true" />
          <div className="ls-coin" ref={coin}>
            <img src="/site/akr-coin-sm.webp" alt="" width="192" height="192" loading="lazy" decoding="async" />
          </div>
        </div>
        <p className="ls-word" aria-label="AKR GENESIS">
          {WORD.map((ch, i) => (
            <span key={i} aria-hidden="true" ref={(n) => { if (n) letters.current[i] = n; }} className={ch === ' ' ? 'ls-sp' : ''}>{ch === ' ' ? '\u00A0' : ch}</span>
          ))}
        </p>
      </div>
    </section>
  );
}
