import { useEffect, useState, type ReactNode } from 'react';
import { useActiveLayer } from '../hooks/useLayers';
import { useAuth } from '../hooks/useAuth';

const JOIN_HREF =
  'mailto:akr.genesis0@gmail.com?subject=' +
  encodeURIComponent('Join Our Team - AKR Genesis') +
  '&body=' +
  encodeURIComponent(
    'Hello AKR Genesis team,\n\nI would like to join your team.\n\nName:\nRole I am interested in:\nMy skills:\nLinks (portfolio / GitHub / LinkedIn):\nWhy I want to join:\n',
  );

const SUPPORT_HREF =
  'mailto:akr.genesis0@gmail.com?subject=' +
  encodeURIComponent('Help & Support - HUMAN X AI') +
  '&body=' +
  encodeURIComponent('Hello AKR Genesis team,\n\nI need help with:\n\n');

// Services = ALLY, Works = Humanity in Action. Layers after the gateway need a login,
// so before login those links lead to the gateway (Contact leads to the public contact strip).
const links = (loggedIn: boolean) => [
  { href: '#top', label: 'Home', layer: 1 },
  { href: '#philosophy', label: 'About', layer: 2 },
  { href: loggedIn ? '#ally' : '#gateway', label: 'Services', layer: 3 },
  { href: loggedIn ? '#action' : '#gateway', label: 'Works / Projects', layer: 5 },
  { href: loggedIn ? '#genesis' : '#contact', label: 'Contact Us', layer: 7 },
  { href: SUPPORT_HREF, label: 'Help & Support', layer: 0 },
];

export default function MainLayout({ children, entering }: { children: ReactNode; entering: boolean }) {
  const layer = useActiveLayer();
  const { user, signOut } = useAuth();
  const [solid, setSolid] = useState(false);

  // Nav is always visible; it gets a glass background after scrolling.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = window.scrollY;
      setSolid(y > 40);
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
          'translate-y-0'
        } ${solid ? 'bg-void/60 backdrop-blur-md' : ''}`}
      >
        <nav className="mx-auto flex max-w-7xl flex-col px-4 py-2 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-4" aria-label="Main">
          <a href="#top" className="font-display text-sm tracking-[0.3em] text-white">
            AKR <span className="text-white/60">GENESIS</span>
          </a>
          <ul className="mt-1 flex flex-wrap items-center gap-x-4 text-[10px] tracking-[0.15em] text-white/80 lg:mt-0 lg:gap-x-6 lg:whitespace-nowrap lg:text-[11px] lg:tracking-[0.2em]">
            {links(!!user).map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  aria-current={layer === l.layer ? 'true' : undefined}
                  className={`block py-1.5 hover:text-gold focus-visible:text-gold ${layer === l.layer ? 'text-gold' : ''}`}
                >
                  {l.label.toUpperCase()}
                </a>
              </li>
            ))}
            <li>
              <a
                href={JOIN_HREF}
                className="inline-block rounded-full border border-gold/80 bg-gold/10 px-4 py-1.5 text-gold hover:bg-gold/25"
              >
                JOIN OUR TEAM
              </a>
            </li>
            {!user && (
              <li>
                <a href="#gateway" className="block py-2 text-cyan hover:text-gold">
                  SIGN IN
                </a>
              </li>
            )}
            {user && (
              <li>
                <button onClick={() => signOut()} className="block py-2 text-white/55 hover:text-gold">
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
