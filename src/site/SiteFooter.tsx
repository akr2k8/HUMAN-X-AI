import { Link } from './router';

// Footer. Only real destinations. Facebook is left out until its page URL is verified.
export default function SiteFooter() {
  return (
    <footer className="sf">
      <img className="sf-logo" src="/site/akr-genesis-logo.webp" alt="AKR Genesis" width="192" height="192" loading="lazy" />
      <p className="sf-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
      <nav className="sf-links" aria-label="Site">
        <Link to="/about">About</Link>
        <Link to="/contact">Support</Link>
        <Link to="/demo">Request Demo</Link>
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms &amp; Conditions</Link>
      </nav>
      <nav className="sf-links" aria-label="Contact and social media">
        <a href="mailto:akr.genesis0@gmail.com">akr.genesis0@gmail.com</a>
        <a href="https://www.instagram.com/akr.genesis" target="_blank" rel="noopener noreferrer">Instagram @akr.genesis</a>
        <a href="https://x.com/AKRGENESIS" target="_blank" rel="noopener noreferrer">X @AKRGENESIS</a>
      </nav>
      <p className="sf-copy">AKR Genesis © All Rights Reserved.</p>
    </footer>
  );
}
