import { useEffect } from 'react';

// Cursor-tracked warm glint for elements marked data-glint (navbar, CTA buttons).
// One delegated pointermove listener, no per-element state. Sets --mx / --my (px) on the element
// and the glint layer follows the cursor. Off for touch and reduced-motion users.
export function useGlint() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (reduce || !fine) return;
    let raf = 0;
    let target: HTMLElement | null = null;
    let lastX = 0, lastY = 0;

    const apply = () => {
      raf = 0;
      if (!target) return;
      const r = target.getBoundingClientRect();
      const glint = target.querySelector<HTMLElement>(':scope > .glint');
      if (!glint) return;
      glint.style.setProperty('--mx', `${(lastX - r.left).toFixed(1)}px`);
      glint.style.setProperty('--my', `${(lastY - r.top).toFixed(1)}px`);
    };

    const onMove = (e: PointerEvent) => {
      lastX = e.clientX; lastY = e.clientY;
      const el = (e.target as Element | null)?.closest?.('[data-glint]') as HTMLElement | null;
      if (el !== target) {
        target = el;
        if (el && !el.querySelector(':scope > .glint')) {
          const g = document.createElement('span');
          g.className = 'glint';
          g.setAttribute('aria-hidden', 'true');
          el.appendChild(g);
        }
      }
      if (target && !raf) raf = requestAnimationFrame(apply);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}
