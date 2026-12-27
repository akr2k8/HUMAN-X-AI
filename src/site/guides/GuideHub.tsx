import { useEffect, useState } from 'react';
import { Link } from '../router';
import { ARTS, CATS, pad, setPageMeta, useReveal } from './shared';
import DotField from '../fx/DotField';
import './guides.css';
import GuideBackdrop from '../fx/GuideBackdrop';
import CardArt from './CardArt';

const OLDER = [
  ['What is robotics? A simple introduction.', '/guides/what-is-robotics'],
  ['How AI helps robots see and decide.', '/guides/how-ai-helps-robots'],
  ['How to start learning robotics and AI.', '/guides/how-to-start-learning'],
  ['Safety and responsibility in robotics and AI.', '/guides/safety-and-responsibility'],
] as const;

export default function GuideHub() {
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const shown = ARTS.filter((a) => (cat === 'All' || a.category === cat) && (!q || (a.title + ' ' + (a.intro || '')).toLowerCase().includes(q.toLowerCase())));

  useEffect(() => {
    setPageMeta(
      'Guides on robotics and AI | AKR Genesis',
      `${ARTS.length} plain-English guides on artificial intelligence, machine learning, robotics, sensors, careers and safety, from AKR Genesis.`,
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'AKR Genesis Knowledge Hub', description: 'Plain-English guides on robotics and AI.', publisher: { '@type': 'Organization', name: 'AKR Genesis' } },
    );
  }, []);
  useReveal([cat, q]);

  return (
    <div className="gh">
      <GuideBackdrop />
      <section className="gh-hero">
        <div className="gh-grid" aria-hidden="true" />
        <div className="gh-beam" aria-hidden="true" />
        <DotField />
        <i className="gh-orb a" aria-hidden="true" /><i className="gh-orb b" aria-hidden="true" />
        <img className="gh-hero-art" src="/site/guides/hub-hero.png" alt="" aria-hidden="true" decoding="async" />
        <div className="gh-hero-in">
          <p className="gh-kicker rv-g">AKR GENESIS KNOWLEDGE HUB</p>
          <h1 className="gh-title rv-g">Learn <em>robotics</em> and <em>AI</em>,<br />in plain English</h1>
          <p className="gh-lead rv-g">Short, clear guides that explain the ideas behind the technology. Start with any guide, and go at your own pace.</p>
          <div className="gh-stats rv-g">
            <div><b>{ARTS.length}</b><small>guides</small></div>
            <div><b>{CATS.length}</b><small>topics</small></div>
            <div><b>AKR</b><small>Research Division</small></div>
          </div>
          <div className="gh-tools rv-g">
            <input className="gh-search" type="search" placeholder="Search the guides" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the guides" />
            <div className="gh-chips" role="group" aria-label="Filter by topic">
              {['All', ...CATS].map((c) => (
                <button key={c} className={`gh-chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="gh-wrap">
        <div className="gh-grid-cards">
          {shown.map((a, i) => (
            <Link key={a.slug} to={`/guides/${a.slug}`} className="gh-card lit rv-g has-art" style={{ transitionDelay: `${Math.min(i, 8) * 40}ms` }}>
              {a.num <= 12 && <img className="gh-art" src={`/site/guides/card-${pad(a.num)}.png`} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
              {a.num > 12 && <CardArt num={a.num} />}
              <span className="gh-n" aria-hidden="true">{pad(a.num)}</span>
              <span className="gh-cat">{a.category}</span>
              <h2>{a.title}</h2>
              <p>{a.intro ? (a.intro.length > 150 ? a.intro.slice(0, 147).trimEnd() + '…' : a.intro) : ''}</p>
              <span className="gh-foot"><span>{a.minutes} min read</span><span className="gh-go" aria-hidden="true">Read →</span></span>
            </Link>
          ))}
          {shown.length === 0 && <p className="gh-empty">No guides match. Try another word or topic.</p>}
        </div>

        <div className="gh-older rv-g">
          <h2>Earlier guides</h2>
          <ul>{OLDER.map(([t, to]) => <li key={to}><Link to={to}>{t}</Link></li>)}</ul>
        </div>
        <p className="gh-foot-note rv-g">These guides are for learning. They are not a substitute for professional engineering, safety or legal advice. <Link to="/">← Back to home</Link></p>
      </section>
    </div>
  );
}
