import { useEffect, useRef } from 'react';

// Homepage scroll section: a human hand and an AI robot hand reaching toward a shared spark.
// As you scroll they move closer, the picture zooms in slightly and the spark glows brighter.
// Scrolling back reverses it. Scroll is eased. Reduced motion: still picture at the final pose.
// No text. Picture is the supplied handshake artwork.
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export default function ScrollStory() {
  const wrap = useRef<HTMLElement>(null);
  const pic = useRef<HTMLDivElement>(null);
  const spark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current, p1 = pic.current, g = spark.current;
    if (!el || !p1 || !g) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const paint = (p: number, t: number) => {
      const e = p * p * (3 - 2 * p);
      p1.style.transform = `translate3d(${(-5 * (1 - e)).toFixed(2)}%, 0, 0) scale(${(1.02 + 0.06 * e).toFixed(4)})`;
      g.style.opacity = clamp01(0.35 + 0.65 * e + 0.08 * Math.sin(t * 2.2)).toFixed(3);
      g.style.transform = `translate(-50%, -50%) scale(${(0.8 + 0.6 * e + 0.04 * Math.sin(t * 2.2)).toFixed(3)})`;
    };

    const progress = () => {
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      return clamp01(-r.top / Math.max(1, total));
    };
    const targetP = { v: progress() };
    const eased = { v: targetP.v };
    const onScroll = () => {
      targetP.v = progress();
      if (reduce) paint(targetP.v, 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      eased.v += (targetP.v - eased.v) * (1 - Math.exp(-dt * 5));
      paint(eased.v, now / 1000);
      raf = requestAnimationFrame(draw);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce) { paint(targetP.v, 0); return; }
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
    <section className="ss ss-hands" ref={wrap} aria-label="A human hand and an AI robot hand almost touching">
      <div className="ss-stick">
        <div className="ss-hands-wrap">
          <div className="ss-hands-pic" ref={pic}>
            <img src="/site/home/handshake.png" alt="" aria-hidden="true" loading="lazy" decoding="async" />
          </div>
          <div className="ss-spark" ref={spark} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
