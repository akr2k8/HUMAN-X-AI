import { useEffect } from 'react';

// Desktop micro-interactions for the homepage.
// [data-magnetic]: the element leans toward the pointer (max 8px).
// [data-spot]: a soft light follows the pointer across the card.
// Both are off on touch screens and for reduced motion.
export function useHomeMicro() {
  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce) return;

    let active: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const mag = target?.closest?.<HTMLElement>('[data-magnetic]') ?? null;
      if (active && active !== mag) { active.style.transform = ''; }
      active = mag;
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.2;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
        const cx = Math.max(-8, Math.min(8, dx));
        const cy = Math.max(-8, Math.min(8, dy));
        mag.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      }
      const spot = target?.closest?.<HTMLElement>('[data-spot]') ?? null;
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--my', `${e.clientY - r.top}px`);
      }
    };
    const onLeave = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-magnetic]');
      if (el) el.style.transform = '';
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeave, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
      if (active) active.style.transform = '';
    };
  }, []);
}
