import { useEffect, useState, type ReactNode } from 'react';
import { useActiveLayer } from '../hooks/useLayers';
import { useAuth } from '../hooks/useAuth';

const links = [
  { href: '#top', label: 'Home', layer: 1 },
  { href: '#philosophy', label: 'About', layer: 2 },
  { href: '#ally', label: 'ALLY', layer: 3 },
];

export default function MainLayout({ children, entering }: { children: ReactNode; entering: boolean }) {
  const layer = useActiveLayer();
  const { user, signOut } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);

  // Nav tucks away while scrolling down and returns when scrolling up.
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = window.scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) > 8) {
        setHidden(y > last && y > 160);
        last = y;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <header
        className={`fixed inset-x-0 top-0 z-20 transition-all duration-500 ${entering ? 'opacity-0' : 'rise'} ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        } ${solid ? 'bg-void/60 backdrop-blur-md' : ''}`}
      >
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#top" className="font-display text-sm tracking-[0.3em] text-white">
            AKR <span className="text-white/60">GENESIS</span>
          </a>
          <ul className="flex gap-4 whitespace-nowrap text-[10px] tracking-[0.2em] text-white/75 sm:gap-7 sm:text-[11px] sm:tracking-[0.25em]">
            {links.map((l) => ({ ...l, href: l.layer === 3 && !user ? '#gateway' : l.href })).map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={layer === l.layer ? 'true' : undefined}
                  className={`block py-2 hover:text-gold focus-visible:text-gold ${
                    layer === l.layer ? 'text-gold' : ''
                  }`}
                >
                  {l.label.toUpperCase()}
                </a>
              </li>
            ))}
            {user && (
              <li>
                <button onClick={signOut} className="block py-2 text-white/55 hover:text-gold">
                  LOG OUT
                </button>
              </li>
            )}
          </ul>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/10 bg-void/70 py-6 text-center text-xs text-white/50 backdrop-blur-sm">
        AKR Genesis © All Rights Reserved.
      </footer>
    </div>
  );
}
