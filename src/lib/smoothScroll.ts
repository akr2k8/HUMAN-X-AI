import Lenis from 'lenis';

// Smooth, inertial page scrolling (Lenis). Off when the visitor prefers reduced motion.
// Returns a cleanup function. Only transforms the scroll position; no layout changes.
export function startSmoothScroll(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const lenis = new Lenis({ duration: 1.1, easing: (t: number) => 1 - Math.pow(2, -10 * t), smoothWheel: true });
  let raf = 0;
  const loop = (time: number) => {
    lenis.raf(time);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    lenis.destroy();
  };
}
