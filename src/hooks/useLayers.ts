import { useEffect, useState } from 'react';

/** Tracks which homepage layer is at the middle of the screen, and tells the
 *  background (via <html data-layer>) so the world can change mood smoothly. */
export function useActiveLayer() {
  const [layer, setLayer] = useState(1);
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-layer]'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const raw = (e.target as HTMLElement).dataset.layer ?? '';
            document.documentElement.dataset.layer = raw; // 'gate' is the login portal
            if (!Number.isNaN(Number(raw))) setLayer(Number(raw));
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    els.forEach((el) => io.observe(el));
    // layers that appear later (after login) are picked up too
    const mo = watchDom(() =>
      document.querySelectorAll<HTMLElement>('[data-layer]').forEach((el) => io.observe(el)),
    );
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return layer;
}

/** Fades content in once, as it first scrolls into view. */
export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.reveal');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    const mo = watchDom(() =>
      document.querySelectorAll<HTMLElement>('.reveal:not(.in)').forEach((el) => io.observe(el)),
    );
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
}

/** Runs `scan` (once per frame at most) whenever the page content changes. */
function watchDom(scan: () => void): MutationObserver {
  let raf = 0;
  const mo = new MutationObserver(() => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      scan();
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return mo;
}
