import { useEffect, useRef, useState } from 'react';
import { go } from '../router';
import { ARTBOARD_STYLE, ARTBOARD_MARKUP, ARTBOARD_SCRIPTS } from './artboard';
import { destFor } from './links';
import HomeMobile from './HomeMobile';
import './mobile.css';

// Desktop: the supplied artboard, run unchanged (same markup, CSS and scripts).
function HomeDesktop() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const style = document.createElement('style');
    style.id = 'home3-style';
    style.textContent = ARTBOARD_STYLE;
    document.head.appendChild(style);
    const prevBg = document.body.style.background;
    const prevOx = document.body.style.overflowX;
    document.body.style.background = '#0b0808';
    document.body.style.overflowX = 'hidden';

    el.innerHTML = ARTBOARD_MARKUP;
    el.querySelectorAll('a[href]').forEach((a) => {
      const dest = destFor(a.getAttribute('href') || '');
      if (dest) {
        a.setAttribute('href', dest);
        if (/^https?:/.test(dest)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
      } else {
        a.setAttribute('href', '#');
        a.setAttribute('data-todo', '1');
        a.setAttribute('aria-disabled', 'true');
      }
    });

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (a.hasAttribute('data-todo') || href === '#') { e.preventDefault(); return; }
      if (href.startsWith('/') && !href.includes('#')) { e.preventDefault(); go(href); }
    };
    el.addEventListener('click', onClick);

    ARTBOARD_SCRIPTS.forEach((src) => {
      try { new Function(src)(); } catch (err) { console.error('homepage script', err); }
    });

    return () => {
      el.removeEventListener('click', onClick);
      window.onresize = null;
      style.remove();
      document.body.style.background = prevBg;
      document.body.style.overflowX = prevOx;
      el.innerHTML = '';
    };
  }, []);

  return <div ref={host} className="home3-host" />;
}

function useIsMobile() {
  const q = '(max-width: 760px)';
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setMobile(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return mobile;
}

export default function HomeArtboard() {
  const mobile = useIsMobile();
  return mobile ? <HomeMobile /> : <HomeDesktop />;
}
