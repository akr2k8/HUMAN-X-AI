import { useEffect, useState } from 'react';
import { Link } from '../router';
import { ARTS, findArticle, pad, setPageMeta, useReveal, type Block } from './shared';
import './guides.css';
import GuideBackdrop from '../fx/GuideBackdrop';

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map(([type, val], i) => {
        if (type === 'h2') return <h2 key={i} className="ga-h2 rv-g">{val}</h2>;
        if (type === 'h3') return <h3 key={i} className="ga-h3 rv-g">{val}</h3>;
        if (type === 'lead') return <p key={i} className="ga-lead rv-g">{val}</p>;
        if (type === 'summary') return <div key={i} className="ga-summary rv-g"><b>Summary</b><p>{val}</p></div>;
        if (type === 'li') return <ul key={i} className="ga-list rv-g"><li>{Array.isArray(val) ? val.join(' ') : val}</li></ul>;
        if (type === 'table') {
          const rows: string[][] = val;
          return (
            <div key={i} className="ga-tablewrap rv-g">
              <table className="ga-table">
                <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, k) => (j === 0 ? <th key={k}>{c}</th> : <td key={k}>{c}</td>))}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        return <p key={i} className="ga-p rv-g">{val}</p>;
      })}
    </>
  );
}

export default function GuideArticle({ path }: { path: string }) {
  const a = findArticle(path);
  const idx = a ? ARTS.indexOf(a) : -1;
  const prev = idx > 0 ? ARTS[idx - 1] : null;
  const next = idx >= 0 && idx < ARTS.length - 1 ? ARTS[idx + 1] : null;
  const related = a ? ARTS.filter((x) => x.category === a.category && x !== a).slice(0, 3) : [];
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!a) return;
    const desc = a.intro ? (a.intro.length > 155 ? a.intro.slice(0, 152).trimEnd() + '…' : a.intro) : a.title;
    const url = `https://akrgenesis.co.in/guides/${a.slug}`;
    setPageMeta(`${a.title} | AKR Genesis Guides`, desc, {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: a.title,
      description: desc,
      author: { '@type': 'Organization', name: 'AKR Research Division' },
      publisher: { '@type': 'Organization', name: 'AKR Genesis' },
      mainEntityOfPage: url,
      articleSection: a.category,
      timeRequired: `PT${a.minutes}M`,
      inLanguage: 'en',
    });
    let c = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.appendChild(c); }
    c.href = url;
    window.scrollTo(0, 0);
  }, [path, a]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [path]);

  useReveal([path]);

  if (!a) {
    return <div className="ga-wrap"><h1>Guide not found</h1><Link to="/guides">← Back to all guides</Link></div>;
  }

  return (
    <article className="ga">
      <GuideBackdrop />
      <div className="ga-progress" style={{ transform: `scaleX(${progress / 100})` }} aria-hidden="true" />
      <nav className="ga-crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span><Link to="/guides">Guides</Link><span>/</span><span aria-current="page">{a.title}</span>
      </nav>

      <header className="ga-hero">
        <div className="gh-grid" aria-hidden="true" />
        {a.num === 1 && <img className="ga-hero-art" src="/site/guides/article-01-hero.png" alt="" aria-hidden="true" decoding="async" />}
        <div className="ga-hero-in">
          <span className="ga-num">Guide {pad(a.num)}</span>
          <span className="ga-cat">{a.category}</span>
          <h1>{a.title}</h1>
          <p className="ga-meta">By AKR Research Division · {a.minutes} min read</p>
        </div>
      </header>

      <div className="ga-wrap">
        <div className="ga-backs">
          <Link to="/guides" className="ga-btn ga-btn-main">← All guides</Link>
          <Link to="/" className="ga-btn">← Back to home</Link>
        </div>

        <div className="ga-body">
          {a.intro && <p className="ga-lead rv-g">{a.intro}</p>}
          {a.num === 1 && <figure className="ga-fig rv-g"><img src="/site/guides/article-01-brain.png" alt="" aria-hidden="true" loading="lazy" decoding="async" /></figure>}
          <Blocks blocks={a.blocks.filter((b) => b[1] !== a.intro)} />
        </div>

        <nav className="ga-pn" aria-label="Previous and next guide">
          {prev ? <Link to={`/guides/${prev.slug}`} className="ga-pn-card rv-g"><small>← Previous</small><b>{prev.title}</b></Link> : <span />}
          {next ? <Link to={`/guides/${next.slug}`} className="ga-pn-card next rv-g"><small>Next →</small><b>{next.title}</b></Link> : <span />}
        </nav>

        {related.length > 0 && (
          <section className="ga-related">
            <h2 className="rv-g">More on {a.category}</h2>
            <div className="ga-rel-grid">
              {related.map((r) => (
                <Link key={r.slug} to={`/guides/${r.slug}`} className="gh-card lit rv-g">
                  <span className="gh-n" aria-hidden="true">{pad(r.num)}</span>
                  <span className="gh-cat">{r.category}</span>
                  <h3>{r.title}</h3>
                  <span className="gh-foot"><span>{r.minutes} min read</span></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <p className="ga-note">These guides are for learning. They are not a substitute for professional engineering, safety or legal advice.</p>
        <div className="ga-backs bottom">
          <Link to="/guides" className="ga-btn ga-btn-main">← All guides</Link>
          <Link to="/" className="ga-btn">← Back to home</Link>
        </div>
      </div>
    </article>
  );
}
