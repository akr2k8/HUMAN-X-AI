import type { ReactNode } from 'react';

const links = [
  { href: '#about', label: 'About' },
  { href: '#vision', label: 'Vision' },
  { href: '#ally', label: 'ALLY' },
];

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-void/80 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <a href="#top" className="font-display text-sm tracking-[0.25em] text-gold">
            AKR GENESIS
          </a>
          <ul className="flex gap-5 text-xs tracking-widest text-white/70">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="py-2 hover:text-cyan focus-visible:text-cyan">
                  {l.label.toUpperCase()}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/50">
        AKR Genesis © All Rights Reserved.
      </footer>
    </div>
  );
}
