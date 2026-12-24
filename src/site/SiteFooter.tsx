import { Link } from './router';

export default function SiteFooter() {
  return (
    <footer className="sf">
      <img className="sf-logo" src="/site/akr-coin-sm.webp" alt="AKR Genesis" width="192" height="192" loading="lazy" />
      <p className="sf-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
      <nav className="sf-links" aria-label="Legal">
        <Link to="/about">About</Link>
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms &amp; Conditions</Link>
        <Link to="/contact">Contact</Link>
        <a href="mailto:akr.genesis0@gmail.com">akr.genesis0@gmail.com</a>
      </nav>
      <nav className="sf-links" aria-label="Social media">
        <a href="https://www.instagram.com/akr.genesis" target="_blank" rel="noopener noreferrer">Instagram @akr.genesis</a>
        <a href="https://x.com/AKRGENESIS" target="_blank" rel="noopener noreferrer">X @AKRGENESIS</a>
      </nav>
      <p className="sf-copy">AKR Genesis © All Rights Reserved.</p>
    </footer>
  );
}
