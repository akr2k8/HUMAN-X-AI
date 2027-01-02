import { Link } from './router';
import { EMAIL } from './brand';

// Top enterprise bar. Only links with a real destination are shown.
// Omitted until real pages exist: Developers, Partners, Enterprise, Newsroom, Careers.
export default function SiteUtilityBar() {
  return (
    <div className="sub" role="region" aria-label="Top bar">
      <div className="sub-in">
        <nav className="sub-left" aria-label="Utility">
          <Link to="/guides">Documentation</Link>
          <a className="sub-mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </nav>
        <nav className="sub-right" aria-label="Account">
          <Link to="/login">Sign In</Link>
          <Link to="/contact" className="sub-contact">Contact</Link>
        </nav>
      </div>
    </div>
  );
}
