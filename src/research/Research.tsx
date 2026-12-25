import { useEffect, useMemo, useState } from 'react';
import { Link } from '../site/router';
import Wallpaper from './Wallpaper';
import { PAPERS, PILLARS, getPaper, slugId } from './index';
import type { Paper } from './types';
import './research.css';

const SITE = 'https://human-x-ai.akr-genesis0.workers.dev';

function setMeta(name: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
  el.content = content;
}

// Hub: flagship card, a pillar filter, and a staggered grid of article cards.
export function ResearchHub() {
  const [pillar, setPillar] = useState('All');
  useEffect(() => {
    document.title = 'Research | AKR Genesis';
    setMeta('description', 'AKR Genesis research: papers on symbiotic AI, embodied intelligence and collaborative robotics, AI education, ethics and careers in the AI era.');
    upsertCanonical(`${SITE}/research`);
  }, []);

  const flagship = PAPERS.find((p) => p.flagship)!;
  const rest = PAPERS.filter((p) => !p.flagship);
  const list = useMemo(() => (pillar === 'All' ? rest : rest.filter((p) => p.pillar === pillar)), [pillar]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="rs">
      <section className="rs-hero">
        <div className="rs-hero-bg" aria-hidden="true"><Wallpaper theme="manifesto" /></div>
        <div className="rs-hero-scrim" aria-hidden="true" />
        <div className="rs-in rs-hero-in">
          <p className="rs-kicker">AKR Research Division</p>
          <h1 className="rs-hero-title">Architecting the Future of <span>Human-AI Coexistence</span></h1>
          <p className="rs-lede">{flagship.abstract}</p>
          <div className="rs-actions">
            <Link to={`/research/${flagship.slug}`} className="rs-pill rs-pill-main">Read Manifesto</Link>
            <a href="#explore" className="rs-pill">Explore Research</a>
          </div>
        </div>
      </section>

      <section className="rs-in rs-explore" id="explore">
        <div className="rs-filter-row">
          <div>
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
          {list.map((p, i) => (
            <article key={p.slug} className={'rs-card rs-card-' + (i % 2 ? 'b' : 'a')}>
              <Link to={`/research/${p.slug}`} className="rs-card-link" aria-label={p.title}>
                <div className="rs-card-bg" aria-hidden="true"><Wallpaper theme={p.theme} /></div>
                <div className="rs-card-scrim" aria-hidden="true" />
                <span className="rs-tag">Research Paper</span>
                <div className="rs-card-body">
                  <p className="rs-cat">{p.category.split(',')[0]}</p>
                  <h3 className="rs-card-title">{p.title}</h3>
                  <p className="rs-by">By {p.author}</p>
                  <p className="rs-date">{p.date}</p>
                </div>
              </Link>
            </article>
          ))}
          {list.length === 0 && <p className="rs-muted">No papers in this pillar yet.</p>}
        </div>
      </section>
    </div>
  );
}

function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) { el = document.createElement('link'); el.rel = 'canonical'; document.head.appendChild(el); }
  el.href = href;
}

function paragraphText(p: Paper): string {
  const first = p.blocks.find((b) => b[0] === 'p');
  return (p.abstract ?? first?.[1] ?? p.title).slice(0, 158);
}

// Reader: one paper, with its own title, description, structured data, table of contents and related links.
export function ResearchReader({ slug }: { slug: string }) {
  const paper = getPaper(slug);
  const index = PAPERS.findIndex((p) => p.slug === slug);

  useEffect(() => {
    if (!paper) return;
    const url = `${SITE}/research/${paper.slug}`;
    document.title = `${paper.title} | AKR Genesis`;
    setMeta('description', paragraphText(paper));
    upsertCanonical(url);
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
    document.getElementById('rs-ld')?.remove();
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
      <header className="rs-head">
        <div className="rs-head-bg" aria-hidden="true"><Wallpaper theme={paper.theme} /></div>
        <div className="rs-head-scrim" aria-hidden="true" />
        <div className="rs-in rs-head-in">
          <Link to="/research" className="rs-back">← Back to research</Link>
          <p className="rs-cat">{paper.number} · {paper.category}</p>
          <h1 className="rs-title">{paper.title}</h1>
          {paper.subtitle && <p className="rs-subtitle">{paper.subtitle}</p>}
          <p className="rs-meta">By {paper.author} · {paper.date}</p>
        </div>
      </header>

      <div className="rs-in rs-layout">
        <div className="rs-main">
          {paper.abstract && (
            <section className="rs-abstract" aria-labelledby="rs-abs">
              <h2 id="rs-abs" className="rs-label">Abstract</h2>
              <p>{paper.abstract}</p>
            </section>
          )}

          <div className="rs-body">
            {paper.blocks.map(([t, s], i) => {
              if (t === 'h2') return <h2 key={i} id={slugId(s)}>{s}</h2>;
              if (t === 'h3') return <h3 key={i}>{s}</h3>;
              if (t === 'li') return <p key={i} className="rs-li">{s}</p>;
              if (t === 'quote') return <blockquote key={i}>{s}</blockquote>;
              return <p key={i}>{s}</p>;
            })}
          </div>

          {paper.references && (
            <section className="rs-refs" aria-labelledby="rs-refs-h">
              <h2 id="rs-refs-h" className="rs-refs-title">References</h2>
              <ol>{paper.references.map((r, i) => <li key={i}>{r}</li>)}</ol>
            </section>
          )}

          <nav className="rs-pager" aria-label="Paper navigation">
            {prev ? <Link to={`/research/${prev.slug}`}>← {prev.number} · {prev.title.split(':')[0]}</Link> : <span />}
            {next ? <Link to={`/research/${next.slug}`}>{next.number} · {next.title.split(':')[0]} →</Link> : <span />}
          </nav>
          <p className="rs-back-wrap"><Link to="/research" className="rs-pill">All research</Link></p>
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
