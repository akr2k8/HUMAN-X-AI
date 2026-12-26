// Light touches for buttons across the whole site: a soft spark burst on press.
// Pure CSS for the border light (see styles/global.css). Only this small script runs.
// Skipped when the person asks for reduced motion.
const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const SELECTOR = 'button:not(:disabled), a.lit, .mo, .mr, .rs-btn, .lg-google, .sh-cta a';
const NS = 'http://www.w3.org/2000/svg';

function burst(target: HTMLElement, x: number, y: number) {
  const host = target;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lit-spark');
  svg.setAttribute('viewBox', '-30 -30 60 60');
  svg.style.left = `${x}px`;
  svg.style.top = `${y}px`;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
    const len = 14 + Math.random() * 18;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', '0');
    l.setAttribute('y1', '0');
    l.setAttribute('x2', String(Math.cos(a) * len));
    l.setAttribute('y2', String(Math.sin(a) * len));
    l.style.animationDelay = `${Math.random() * 60}ms`;
    svg.appendChild(l);
  }
  host.appendChild(svg);
  svg.addEventListener('animationend', () => svg.remove(), { once: true });
  window.setTimeout(() => svg.remove(), 900);
}

export function initLightFx() {
  if (reduce) return;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as HTMLElement | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      burst(el, e.clientX - r.left, e.clientY - r.top);
    },
    { passive: true },
  );
}
