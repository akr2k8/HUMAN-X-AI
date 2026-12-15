import type { ReactNode } from 'react';

const links = [
  { href: '#top', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#ally', label: 'ALLY' },
];

export default function MainLayout({ children, entering }: { children: ReactNode; entering: boolean }) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <header className={`fixed inset-x-0 top-0 z-20 ${entering ? 'opacity-0' : 'rise'}`} style={entering ? undefined : { animationDelay: '0s' }}>
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#top" className="font-display text-sm tracking-[0.3em] text-white">
            AKR <span className="text-white/60">GENESIS</span>
          </a>
          <ul className="flex gap-6 text-[11px] tracking-[0.25em] text-white/75">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="py-2 hover:text-gold focus-visible:text-gold">
                  {l.label.toUpperCase()}
                </a>
              </li>
            ))}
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
