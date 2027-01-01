import { Link } from './router';

// Top utility bar, shown on every site page. Only real destinations are listed.
// Facebook is left out until its page URL can be verified.
const EMAIL = 'akr.genesis0@gmail.com';
const WEBSITE = 'https://akrgenesis.co.in';
const ORIS_PLATFORM = 'https://human-x-ai.akr-genesis0.workers.dev';

export default function SiteUtilityBar() {
  return (
    <div className="sub" role="region" aria-label="Quick links">
      <div className="sub-in">
        <nav className="sub-left" aria-label="Utility">
          <a href={WEBSITE} target="_blank" rel="noopener noreferrer">akrgenesis.co.in</a>
          <a href={ORIS_PLATFORM} target="_blank" rel="noopener noreferrer">ORIS Platform</a>
          <Link to="/contact">Support</Link>
          <a className="sub-mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </nav>
        <nav className="sub-right" aria-label="Social media">
          <a href="https://www.instagram.com/akr.genesis" target="_blank" rel="noopener noreferrer" aria-label="Instagram @akr.genesis">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" /></svg>
            <span className="sub-handle">@akr.genesis</span>
          </a>
          <a href="https://x.com/AKRGENESIS" target="_blank" rel="noopener noreferrer" aria-label="X @AKRGENESIS">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.2 2.3h3.4l-7.4 8.5 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9.1L.9 2.3h7l4.8 6.4zm-1.2 17.9h1.9L7.1 4.2H5.1z" /></svg>
            <span className="sub-handle">@AKRGENESIS</span>
          </a>
        </nav>
      </div>
    </div>
  );
}
