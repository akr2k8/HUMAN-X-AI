import { useEffect, useRef } from 'react';
import { Link } from './router';

export default function SiteHome() {
  const bg = useRef<HTMLDivElement>(null);

  // Gentle depth: the picture drifts a few pixels with the pointer (only where there is a mouse).
  useEffect(() => {
    const el = bg.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = (e.clientX / innerWidth - 0.5) * -14;
        const y = (e.clientY / innerHeight - 0.5) * -8;
        el.style.setProperty('--px', `${x.toFixed(1)}px`);
        el.style.setProperty('--py', `${y.toFixed(1)}px`);
      });
    };
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="sh" id="top">
      <div className="sh-bg" ref={bg} aria-hidden="true">
        <picture>
          <source media="(max-width: 760px)" srcSet="/site/hero-tall.webp" />
          <img src="/site/hero-wide.webp" alt="" fetchPriority="high" decoding="async" />
        </picture>
        <i className="sh-sweep" />
      </div>
      <div className="sh-scrim" aria-hidden="true" />

      <div className="sh-copy">
        <p className="sh-tag">
          Innovation <b>•</b> Intelligence <b>•</b> Infinity
        </p>
        <h1 className="sh-title">
          AKR<span>.</span>GENESIS
        </h1>
        <p className="sh-sub">Building the Future with Robotics &amp; AI</p>
        <span className="sh-rule" aria-hidden="true" />
        <div className="sh-cta">
          <Link to="/oris" className="mo">
            <span className="mo-orb" aria-hidden="true"><i /><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>
            <span className="mo-txt"><small>Your AI Companion</small>Meet ORIS</span>
            <svg className="mo-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
          <Link to="/vectra" className="mv">Explore VECTRA <span aria-hidden="true">→</span></Link>
        </div>
      </div>

      <button className="sh-scroll" onClick={() => window.scrollBy({ top: innerHeight * 0.9, behavior: 'smooth' })}>
        <span className="sh-play" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
        </span>
        Scroll Down
        <svg className="sh-down" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
      </button>
      <span className="sh-vline" aria-hidden="true" />

      <ul className="sh-dots" aria-hidden="true">
        <li className="on" /><li /><li /><li /><li />
      </ul>
    </section>
  );
}
