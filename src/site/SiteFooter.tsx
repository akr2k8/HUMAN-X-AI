import { Link } from './router';
import { AKR_LOGO_SRC, EMAIL, SOCIAL } from './brand';

// Minimal footer. Only real destinations and confirmed public channels.
export default function SiteFooter() {
  return (
    <footer className="sf">
      <div className="sf-brand">
        {AKR_LOGO_SRC ? <img className="sf-logo" src={AKR_LOGO_SRC} alt="AKR Genesis" width="192" height="192" loading="lazy" /> : null}
        <span className="sf-name">AKR GENESIS</span>
        <p className="sf-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
      </div>
      <nav className="sf-links" aria-label="Site">
        <Link to="/contact">Contact</Link>
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of Use</Link>
        <Link to="/demo">Request Demo</Link>
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
      </nav>
      <nav className="sf-social" aria-label="Social media">
        <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href={SOCIAL.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
        <a href={SOCIAL.x} target="_blank" rel="noopener noreferrer">X</a>
      </nav>
      <p className="sf-copy">© AKR Genesis. All rights reserved.</p>
    </footer>
  );
}
