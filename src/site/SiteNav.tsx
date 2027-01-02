import { useEffect, useRef, useState } from 'react';
import { Link } from './router';
import { AKR_LOGO_SRC, ORIS_PLATFORM } from './brand';

type Child = { label: string; to?: string; href?: string };
type Item = { label: string; to: string; children?: Child[] };

// Header items, with dropdown contents from the approved section list.
export const NAV: Item[] = [
  { label: 'Home', to: '/' },
  {
    label: 'Solutions',
    to: '/solutions',
    children: [
      { label: 'Artificial Intelligence', to: '/oris' },
      { label: 'Robotics', to: '/vectra' },
      { label: 'Research & Innovation', to: '/research' },
      { label: 'Intelligent Digital Experiences', to: '/about' },
    ],
  },
  {
    label: 'HUMAN X AI',
    to: '/solutions#human-x-ai',
    children: [
      { label: 'Human–AI Coexistence', to: '/solutions#human-x-ai' },
      { label: 'Our Vision', to: '/about' },
      { label: 'Coexistence Research', to: '/research' },
      { label: 'Future of Human–AI Collaboration', to: '/solutions#human-x-ai' },
    ],
  },
  {
    label: 'ORIS AI',
    to: '/oris',
    children: [
      { label: 'About ORIS', to: '/oris' },
      { label: 'ORIS Capabilities', to: '/oris' },
      { label: 'Launch ORIS', href: ORIS_PLATFORM },
      { label: 'ORIS Guides', to: '/guides' },
    ],
  },
  {
    label: 'VECTRA',
    to: '/vectra',
    children: [
      { label: 'VECTRA UNIT A1', to: '/vectra' },
      { label: 'Robotics Development', to: '/vectra' },
      { label: 'Concept Overview', to: '/vectra' },
      { label: 'Future Robotics Projects', to: '/vectra' },
    ],
  },
  { label: 'Research & Labs', to: '/research' },
  { label: 'Pricing', to: '/pricing' },
];

const Chev = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);

function ChildLink({ c, onDone }: { c: Child; onDone?: () => void }) {
  if (c.href) {
    return <a href={c.href} target="_blank" rel="noopener noreferrer" onClick={onDone}>{c.label}</a>;
  }
  if (c.to!.includes('#')) {
    return <a href={c.to} onClick={onDone}>{c.label}</a>;
  }
  return <Link to={c.to!} onClick={onDone}>{c.label}</Link>;
}

export default function SiteNav({ path }: { path: string }) {
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const wrap = useRef<HTMLElement>(null);

  // Close an open dropdown on Escape or a click outside it.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    const click = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener('keydown', key);
    document.addEventListener('mousedown', click);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('mousedown', click); };
  }, []);

  const isOn = (to: string) => (to.includes('#') ? false : path === to);

  return (
    <header className="sn" ref={wrap}>
      <Link to="/" className="sn-logo" aria-label="AKR Genesis home" onClick={() => setSheet(false)}>
        {AKR_LOGO_SRC ? <img src={AKR_LOGO_SRC} alt="AKR Genesis" width="512" height="512" decoding="async" /> : null}
        <span className="sn-brand">AKR GENESIS</span>
      </Link>

      <nav className="sn-links" aria-label="Main">
        {NAV.map((item) => (
          <div key={item.label} className={`sn-item${item.children ? ' has-menu' : ''}${menu === item.label ? ' open' : ''}`}
            onMouseEnter={() => item.children && setMenu(item.label)}
            onMouseLeave={() => item.children && setMenu(null)}>
            {item.to.includes('#')
              ? <a href={item.to} className="sn-link">{item.label}</a>
              : <Link to={item.to} className={`sn-link${isOn(item.to) ? ' on' : ''}`} aria-current={isOn(item.to) ? 'page' : undefined}>{item.label}</Link>}
            {item.children && (
              <button type="button" className="sn-caret" aria-label={`${item.label} menu`} aria-haspopup="menu" aria-expanded={menu === item.label}
                onClick={() => setMenu(menu === item.label ? null : item.label)}>
                <Chev />
              </button>
            )}
            {item.children && (
              <div className="sn-menu" role="menu">
                {item.children.map((c) => (
                  <div role="none" key={c.label}><ChildLink c={c} onDone={() => setMenu(null)} /></div>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      <div className="sn-cta">
        <a className="sn-red" href={ORIS_PLATFORM} target="_blank" rel="noopener noreferrer">Launch Platform <Arrow /></a>
        <Link className="sn-outline" to="/demo">Request Demo</Link>
      </div>

      <button className="sn-burger" aria-label="Menu" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
        <span /><span /><span />
      </button>

      {sheet && (
        <div className="sn-sheet">
          {NAV.map((item) => (
            <div key={item.label} className="sn-sheet-group">
              {item.to.includes('#')
                ? <a href={item.to} onClick={() => setSheet(false)}>{item.label}</a>
                : <Link to={item.to} onClick={() => setSheet(false)}>{item.label}</Link>}
              {item.children && item.children.map((c) => <div className="sn-sub" key={c.label}><ChildLink c={c} onDone={() => setSheet(false)} /></div>)}
            </div>
          ))}
          <a className="sn-red" href={ORIS_PLATFORM} target="_blank" rel="noopener noreferrer">Launch Platform <Arrow /></a>
          <Link className="sn-outline" to="/demo" onClick={() => setSheet(false)}>Request Demo</Link>
        </div>
      )}
    </header>
  );
}
