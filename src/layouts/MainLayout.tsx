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
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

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
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4" aria-label="Main">
          <a href="#top" className="font-display text-sm tracking-[0.3em] text-white">
            AKR <span className="text-white/60">GENESIS</span>
          </a>
          <button
            className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span className={`h-px w-6 bg-white transition ${open ? 'translate-y-[6px] rotate-45' : ''}`} />
            <span className={`h-px w-6 bg-white transition ${open ? 'opacity-0' : ''}`} />
            <span className={`h-px w-6 bg-white transition ${open ? '-translate-y-[6px] -rotate-45' : ''}`} />
          </button>
          <ul
            className={`${
              open ? 'max-lg:translate-y-0 max-lg:opacity-100' : 'max-lg:pointer-events-none max-lg:-translate-y-3 max-lg:opacity-0'
            } absolute inset-x-0 top-full flex flex-col gap-1 transition duration-300 ease-out lg:transition-none border-t border-white/10 bg-void/90 px-5 py-4 text-xs tracking-[0.25em] text-white/80 backdrop-blur-md lg:static lg:flex lg:flex-row lg:items-center lg:gap-6 lg:border-0 lg:bg-transparent lg:p-0 lg:text-[11px] lg:backdrop-blur-none`}
          >
            {links(!!user).map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={layer === l.layer ? 'true' : undefined}
                  className={`block py-3 hover:text-gold focus-visible:text-gold lg:py-2 ${
                    layer === l.layer ? 'text-gold' : ''
                  }`}
                >
                  {l.label.toUpperCase()}
                </a>
              </li>
            ))}
            <li>
              <a
                href={JOIN_HREF}
                onClick={() => setOpen(false)}
                className="mt-2 inline-block rounded-full border border-gold/80 bg-gold/10 px-5 py-2.5 text-gold hover:bg-gold/25 lg:mt-0"
              >
                JOIN OUR TEAM
              </a>
            </li>
            {!user && (
              <li>
                <a href="#gateway" onClick={() => setOpen(false)} className="block py-3 text-cyan hover:text-gold lg:py-2">
                  SIGN IN
                </a>
              </li>
            )}
            {user && (
              <li>
                <button
                  onClick={() => {
                    setOpen(false);
                    signOut();
                  }}
                  className="block py-3 text-white/55 hover:text-gold lg:py-2"
                >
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
