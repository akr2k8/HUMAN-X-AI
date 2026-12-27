import { useEffect } from 'react';

// Scroll-linked reveals for every section and card on a page.
// Adds .fx-in as elements enter the view, with a short stagger between siblings.
// Content is only hidden once JavaScript has run (html.fx-ready), so nothing disappears without it.
export function useScrollFx(deps: unknown[] = []) {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll<HTMLElement>('main section, main h2, main h3, main .fx-item');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target as HTMLElement;
        const sib = Array.from(el.parentElement?.children ?? []).indexOf(el);
        el.style.transitionDelay = `${Math.min(Math.max(sib, 0), 6) * 90}ms`;
        el.classList.add('fx-in');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((el) => { el.classList.add('fx'); io.observe(el); });
    root.classList.add('fx-ready');
    return () => io.disconnect();
  }, deps);
}
