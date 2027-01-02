import data from './pages.json';
import { Link } from './router';
import ContactScene from './fx/ContactScene';

type Block = [string, string];
const PAGES = data as unknown as Record<string, { title: string; blocks: Block[] }>;
const KEY: Record<string, string> = { '/partners': 'partners', '/enterprise': 'enterprise', '/newsroom': 'newsroom', '/careers': 'careers', '/keynote': 'keynote', '/developers/sdk': 'developers-sdk', '/architecture': 'architecture', '/security': 'security', '/legal/service-level-agreement': 'sla', '/status': 'status', '/about': 'about', '/contact': 'contact', '/privacy': 'privacy', '/terms': 'terms', '/guides': 'guides', '/guides/what-is-robotics': 'guide-what-is-robotics', '/guides/how-ai-helps-robots': 'guide-how-ai-helps-robots', '/guides/how-to-start-learning': 'guide-how-to-start-learning', '/guides/safety-and-responsibility': 'guide-safety-and-responsibility' };

const ABOUT_ICONS: Record<string, string> = { 'Our Vision': '/site/about/icon-vision.png', 'Our Mission': '/site/about/icon-mission.png' };

const SOCIAL: Record<string, string> = {
  'Instagram: @akr.genesis': 'https://www.instagram.com/akr.genesis',
  'X: @AKRGENESIS': 'https://x.com/AKRGENESIS',
};

// Turns email addresses into mailto links. Nothing else is changed in the text.
function Text({ s }: { s: string }) {
  if (SOCIAL[s]) {
    const [name, handle] = s.split(': ');
    return <>{name}: <a href={SOCIAL[s]} target="_blank" rel="noopener noreferrer">{handle}</a></>;
  }
  const parts = s.split(/([\w.+-]+@[\w.-]+\.\w+)/);
  return <>{parts.map((p, i) => (i % 2 ? <a key={i} href={`mailto:${p}`}>{p}</a> : p))}</>;
}

// Back buttons on every guide page, at the top and the bottom.
function GuideBack() {
  return (
    <nav className="sp-backs" aria-label="Guide navigation">
      <Link to="/guides" className="sp-btn sp-btn-main">← Back to guides</Link>
      <Link to="/" className="sp-btn">← Back to home</Link>
    </nav>
  );
}

// Section headings get an id so links like /security#compliance can jump to them.
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function SitePage({ path, title }: { path: string; title: string }) {
  // Guides are found by their address: /guides/<name> reads the page 'guide-<name>' in pages.json.
  const key = KEY[path] ?? (path.startsWith('/guides/') ? 'guide-' + path.slice('/guides/'.length) : '');
  const page = PAGES[key];
  if (!page) {
    return (
      <section className="sp"><div className="sp-in">
        <h1>{title}</h1>
        <p>This page could not be found. <Link to="/">Back to home</Link></p>
      </div></section>
    );
  }
  const out: JSX.Element[] = [];
  let list: string[] = [];
  const flush = (k: number) => { if (list.length) { const l = list; out.push(<ul key={'u' + k}>{l.map((x, i) => <li key={i}><Text s={x} /></li>)}</ul>); list = []; } };
  page.blocks.forEach(([t, s], i) => {
    if (t === 'li') { list.push(s); return; }
    flush(i);
    if (t === 'h2') {
      const icon = key === 'about' ? ABOUT_ICONS[s] : undefined;
      out.push(<h2 key={i} id={slug(s)} className={icon ? 'sp-h2-icon' : undefined}>{icon && <img src={icon} alt="" aria-hidden="true" loading="lazy" decoding="async" />}{s}</h2>);
    }
    else if (t === 'h3') out.push(<h3 key={i}>{s}</h3>);
    else if (t === 'meta') out.push(<p key={i} className="sp-meta">{s}</p>);
    else if (t === 'img') { const [src, alt] = s.split('|'); out.push(<figure key={i} className="sp-art"><img src={src} alt={alt} loading="lazy" decoding="async" /></figure>); }
    else if (t === 'link') { const [label, to] = s.split('|'); out.push(<p key={i}><Link to={to}>{label}</Link></p>); }
    else out.push(<p key={i}><Text s={s} /></p>);
  });
  flush(9999);
  return (
    <section className="sp"><div className="sp-in">
      {key === 'about' && <figure className="sp-hero-art"><img src="/site/about/hero-rings.png" alt="" aria-hidden="true" decoding="async" /></figure>}
      {key === 'contact' && <ContactScene />}
      {path.startsWith('/guides/') && <GuideBack />}
      <h1>{page.title}</h1>
      {out}
      {path.startsWith('/guides/') && <GuideBack />}
    </div></section>
  );
}
