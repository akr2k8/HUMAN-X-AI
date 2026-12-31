import { useState } from 'react';
import { Link } from './router';

const JOIN_HREF =
  'mailto:akr.genesis0@gmail.com?subject=' +
  encodeURIComponent('Join Our Team - AKR Genesis') +
  '&body=' +
  encodeURIComponent(
    'Hello AKR Genesis team,\n\nI would like to join your team.\n\nName:\nRole I am interested in:\nMy skills:\nLinks (portfolio / GitHub / LinkedIn):\nWhy I want to join:\n',
  );

export const NAV: [string, string][] = [
  ['Home', '/'],
  ['About', '/about'],
  ['Guides', '/guides'],
  ['Research', '/research'],
  ['ORIS', '/oris'],
  ['Contact', '/contact'],
];

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function SiteNav({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sn" data-glint>
      <Link to="/" className="sn-logo" aria-label="AKR Genesis home" onClick={() => setOpen(false)}>
        <img src="/site/akr-coin-sm.webp" alt="AKR Genesis" width="192" height="192" decoding="async" />
      </Link>
      {path === '/' && (
        <span className="sn-wordmark" aria-hidden="true">
          <b>AKR <span>GENESIS</span></b>
          <small>INNOVATION <i>•</i> INTELLIGENCE <i>•</i> INFINITY</small>
        </span>
      )}
      <nav className="sn-links" aria-label="Main">
        {NAV.map(([label, to]) => (
          <Link key={to} to={to} className={path === to ? 'on' : ''} aria-current={path === to ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {/* The homepage has its own single ORIS button in the first section; other pages keep this one. */}
      {path !== '/' && <Link to="/oris" className="sn-oris" onClick={() => setOpen(false)}><i aria-hidden="true" />Meet ORIS</Link>}
      <a className="sn-join" href={JOIN_HREF} data-glint data-magnetic>
        Join Our Team <Arrow />
      </a>
      <button className="sn-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      {open && (
        <div className="sn-sheet">
          {NAV.map(([label, to]) => (
            <Link key={to} to={to} className={path === to ? 'on' : ''} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          {path !== '/' && <Link to="/oris" className="sn-oris" onClick={() => setOpen(false)}><i aria-hidden="true" />Meet ORIS</Link>}
          <a className="sn-join" href={JOIN_HREF}>
            Join Our Team <Arrow />
          </a>
        </div>
      )}
    </header>
  );
}
