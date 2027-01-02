import { useEffect, useMemo, useState } from 'react';
import { Link } from '../site/router';
import Wallpaper from './Wallpaper';

// Extra pictures shown after the main one, per paper slug.
const EXTRA: Record<string, string[]> = {
  'symbiotic-intelligence': ['/research/art/extra/symbiotic-woman.jpg'],
  'reimagining-ai-education': ['/research/art/extra/education-book.jpg', '/research/art/extra/education-classroom.jpg', '/research/art/extra/education-infographic.jpg', '/research/art/extra/education-change.jpg'],
  'future-proofing-careers': ['/research/art/extra/careers-jobs.jpg', '/research/art/extra/careers-humanoid.jpg'],
  'akr-genesis-architecting-the-future': ['/research/art/extra/architecting-poster.jpg'],
};
// Pictures made by AKR Genesis for each paper (files in public/research/art).
const ART: Record<string, string> = {
  'symbiotic-intelligence': '/research/art/symbiotic-intelligence.jpg',
  'embodied-intelligence': '/research/art/embodied-intelligence.jpg',
  'reimagining-ai-education': '/research/art/reimagining-ai-education.jpg',
  'between-disruption-and-augmentation': '/research/art/between-disruption-and-augmentation.jpg',
  'future-proofing-careers': '/research/art/future-proofing-careers.jpg',
  'together-by-design': '/research/art/together-by-design.jpg',
  'akr-genesis-architecting-the-future': '/research/art/akr-genesis-architecting-the-future.jpg',
};
import { PAPERS, PILLARS, getPaper, slugId } from './index';
import type { Paper } from './types';
import './research.css';

const SITE = 'https://human-x-ai.akr-genesis0.workers.dev';

function setMeta(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
  el.content = content;
}
function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el); }
  el.href = href;
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

// Fades elements in as they scroll into view. Shows them immediately if the browser cannot observe.
function useReveal(deps: unknown[]) {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>('.rs-reveal'));
    if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function PaperCard({ p, index }: { p: Paper; index: number }) {
  const [hot, setHot] = useState(false);
  return (
    <article
      className={'rs-card rs-reveal ' + (index % 2 ? 'rs-card-b' : 'rs-card-a')}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
    >
      <div className="rs-card-bg" aria-hidden="true">{ART[p.slug] ? <img src={ART[p.slug]} alt="" loading="lazy" decoding="async" /> : <Wallpaper theme={p.theme} speed={hot ? 1.2 : 0.45} />}</div>
      <div className="rs-card-scrim" aria-hidden="true" />
      <span className="rs-tag">Research Paper</span>
      <Link to={`/research/${p.slug}`} className="rs-card-link" aria-label={p.title} />
      <div className="rs-card-body">
        <p className="rs-cat">{p.category.split(',')[0]}</p>
        <h3 className="rs-card-title">{p.title}</h3>
        <p className="rs-by">By {p.author}</p>
        <div className="rs-card-foot">
          <span className="rs-date">{p.date}</span>
          <span className="rs-read" aria-hidden="true">Read <Arrow /></span>
        </div>
      </div>
    </article>
  );
}

// Hub: full-height animated hero, a pillar filter, and a staggered grid of animated paper cards.
export function ResearchHub() {
  const [pillar, setPillar] = useState('All');
  const flagship = PAPERS.find((p) => p.flagship)!;
  const rest = PAPERS.filter((p) => !p.flagship);
  const list = useMemo(() => (pillar === 'All' ? rest : rest.filter((p) => p.pillar === pillar)), [pillar]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.title = 'Research | AKR Genesis';
    setMeta('description', 'AKR Genesis research: papers on symbiotic AI, embodied intelligence and collaborative robotics, AI education, ethics and careers in the AI era.');
    upsertCanonical(`${SITE}/research`);
  }, []);
  useReveal([list.length]);

  return (
    <div className="rs">
      <section className="rs-hero">
        <div className="rs-hero-bg" aria-hidden="true"><Wallpaper theme="manifesto" speed={0.5} /></div>
        <div className="rs-hero-scrim" aria-hidden="true" />
        <div className="rs-in rs-hero-in">
          <p className="rs-kicker rs-enter">AKR Research Division · December 2026</p>
          <h1 className="rs-hero-title rs-enter rs-enter-2">Architecting the Future of <span>Human-AI Coexistence</span></h1>
          <p className="rs-lede rs-enter rs-enter-3">{flagship.abstract}</p>
          <div className="rs-actions rs-enter rs-enter-4">
            <Link to={`/research/${flagship.slug}`} className="rs-btn rs-btn-primary">Read Manifesto <Arrow /></Link>
            <a href="#explore" className="rs-btn rs-btn-ghost">Explore Research</a>
          </div>
        </div>
        <a href="#explore" className="rs-scroll" aria-label="Scroll to research papers"><span /></a>
      </section>

      <section className="rs-in rs-explore" id="explore">
        <div className="rs-filter-row rs-reveal">
          <div>
            <p className="rs-kicker">Research collection</p>
            <h2 className="rs-h2">Explore Research</h2>
            <p className="rs-muted">Papers on the systems, skills and safeguards that shape how humans and AI work together.</p>
          </div>
          <label className="rs-select-wrap">
            <span className="rs-sr">Filter by pillar</span>
            <select className="rs-select" value={pillar} onChange={(e) => setPillar(e.target.value)} aria-label="Filter by pillar">
              {PILLARS.map((p) => <option key={p} value={p}>{p === 'All' ? 'Filter by Pillar: All' : p}</option>)}
            </select>
          </label>
        </div>

        <div className="rs-grid">
          {list.map((p, i) => <PaperCard key={p.slug} p={p} index={i} />)}
          {list.length === 0 && <p className="rs-muted">No papers in this pillar yet.</p>}
        </div>
      </section>

      <section className="rs-in rs-explore" id="quantum-computing">
        <p className="rs-kicker">Research topic</p>
        <h2 className="rs-h2">Quantum Computing</h2>
        <p className="rs-muted">Quantum computing is a research area we are exploring. It is not an operational service, and AKR Genesis does not currently offer quantum computing compute.</p>
        <p className="rs-muted">Published research papers are listed above.</p>
      </section>
    </div>
  );
}

function paragraphText(p: Paper): string {
  const first = p.blocks.find((b) => b[0] === 'p');
  return (p.abstract ?? first?.[1] ?? p.title).slice(0, 158);
}

// Reader: one paper, with its own title, description, structured data, contents, references and related papers.
export function ResearchReader({ slug }: { slug: string }) {
  const paper = getPaper(slug);
  const index = PAPERS.findIndex((p) => p.slug === slug);
  useReveal([slug]);

  useEffect(() => {
    if (!paper) return;
    const url = `${SITE}/research/${paper.slug}`;
    document.title = `${paper.title} | AKR Genesis`;
    setMeta('description', paragraphText(paper));
    upsertCanonical(url);
    document.getElementById('rs-ld')?.remove();
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = 'rs-ld';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': paper.flagship ? 'Article' : 'ScholarlyArticle',
      headline: paper.title,
      description: paragraphText(paper),
      author: { '@type': 'Organization', name: paper.author },
      publisher: { '@type': 'Organization', name: 'AKR GENESIS' },
      datePublished: '2026-12',
      mainEntityOfPage: url,
    });
    document.head.appendChild(ld);
    window.scrollTo({ top: 0 });
    return () => { document.getElementById('rs-ld')?.remove(); };
  }, [paper]);

  if (!paper) {
    return (
      <section className="rs-in rs-missing">
        <h1>Paper not found</h1>
        <p>This paper does not exist. <Link to="/research">Back to research</Link></p>
      </section>
    );
  }

  const heads = paper.blocks.filter((b) => b[0] === 'h2');
  const prev = index > 0 ? PAPERS[index - 1] : undefined;
  const next = index < PAPERS.length - 1 ? PAPERS[index + 1] : undefined;
  const related = PAPERS.filter((p) => p.slug !== paper.slug).slice(0, 3);

  return (
    <article className="rs">
      <div className="rs-ambient" aria-hidden="true"><Wallpaper theme={paper.theme} speed={0.3} /></div>
      <header className="rs-head">
        <div className="rs-head-bg" aria-hidden="true">{ART[paper.slug] ? <img src={ART[paper.slug]} alt="" decoding="async" /> : <Wallpaper theme={paper.theme} speed={0.5} />}</div>
        <div className="rs-head-scrim" aria-hidden="true" />
        <div className="rs-in rs-head-in">
          <Link to="/research" className="rs-back">← Back to research</Link>
          <p className="rs-cat rs-enter">{paper.number} · {paper.category}</p>
          <h1 className="rs-title rs-enter rs-enter-2">{paper.title}</h1>
          {paper.subtitle && <p className="rs-subtitle rs-enter rs-enter-3">{paper.subtitle}</p>}
          <p className="rs-meta rs-enter rs-enter-4">By {paper.author} · {paper.date}</p>
        </div>
      </header>

      <div className="rs-in rs-layout">
        <div className="rs-main">
          {paper.abstract && (
            <section className="rs-abstract rs-reveal" aria-labelledby="rs-abs">
              <h2 id="rs-abs" className="rs-label">Abstract</h2>
              <p>{paper.abstract}</p>
            </section>
          )}

          {ART[paper.slug] && (
            <figure className="rs-art rs-reveal">
              <img src={ART[paper.slug]} alt={`Illustration for ${paper.title}`} loading="lazy" decoding="async" />
            </figure>
          )}

          {(EXTRA[paper.slug] ?? []).map((src) => (
            <figure key={src} className="rs-art rs-reveal">
              <img src={src} alt={`Illustration for ${paper.title}`} loading="lazy" decoding="async" />
            </figure>
          ))}

          <div className="rs-body">
            {paper.blocks.map(([t, s], i) => {
              if (t === 'h2') return <h2 key={i} id={slugId(s)} className="rs-reveal">{s}</h2>;
              if (t === 'h3') return <h3 key={i}>{s}</h3>;
              if (t === 'li') return <p key={i} className="rs-li">{s}</p>;
              if (t === 'quote') return <blockquote key={i}>{s}</blockquote>;
              return <p key={i}>{s}</p>;
            })}
          </div>

          {paper.references && (
            <section className="rs-refs rs-reveal" aria-labelledby="rs-refs-h">
              <h2 id="rs-refs-h" className="rs-refs-title">References</h2>
              <ol>{paper.references.map((r, i) => <li key={i}>{r}</li>)}</ol>
            </section>
          )}

          <nav className="rs-pager" aria-label="Paper navigation">
            {prev ? <Link to={`/research/${prev.slug}`} className="rs-btn rs-btn-ghost">← {prev.number} · {prev.title.split(':')[0]}</Link> : <span />}
            {next ? <Link to={`/research/${next.slug}`} className="rs-btn rs-btn-ghost">{next.number} · {next.title.split(':')[0]} →</Link> : <span />}
          </nav>
          <p className="rs-back-wrap"><Link to="/research" className="rs-btn rs-btn-primary">All research</Link></p>
        </div>

        <aside className="rs-side">
          {heads.length >= 4 && (
            <nav className="rs-toc" aria-label="Contents">
              <p className="rs-label">In this paper</p>
              <ol>{heads.map(([, s]) => <li key={s}><a href={'#' + slugId(s)}>{s}</a></li>)}</ol>
            </nav>
          )}
          <section className="rs-related" aria-label="Related papers">
            <p className="rs-label">Related research</p>
            {related.map((p) => (
              <Link key={p.slug} to={`/research/${p.slug}`} className="rs-rel">
                <span className="rs-cat">{p.category.split(',')[0]}</span>
                <span className="rs-rel-title">{p.title}</span>
              </Link>
            ))}
          </section>
        </aside>
      </div>
    </article>
  );
}

// Route entry used by the site: /research and /research/<slug>.
export default function ResearchRoute({ path }: { path: string }) {
  if (path === '/research') return <ResearchHub />;
  return <ResearchReader slug={path.replace('/research/', '')} />;
}
