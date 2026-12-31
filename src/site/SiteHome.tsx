import DotField from './fx/DotField';
import LogoScene from './fx/LogoScene';
import { useCallback, useEffect, useRef, useState } from 'react';
import OrisDrawer from './OrisDrawer';
import { Link } from './router';
import { useTilt } from './fx/useTilt';
import { useHeroParallax } from './fx/useHeroParallax';

// Homepage: 1) identity, 2) who we are, 3) closing line (the footer follows).
// Every company statement below is the founder's own About text. Do not add claims here.
const MISSION = [
  'Develop innovative artificial intelligence technologies.',
  'Build intelligent products that solve real-world problems.',
  'Encourage meaningful human–AI collaboration.',
  'Explore emerging technologies and futuristic concepts.',
  'Make advanced technology more accessible.',
  'Continuously learn, experiment, research and innovate.',
];

export default function SiteHome() {
  const about = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [askOpen, setAskOpen] = useState(false);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  useTilt([]);
  useHeroParallax(hero);

  // Quick ask shortcuts: Ctrl/Cmd+K toggles, / opens (not while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t?.closest?.('input, textarea, [contenteditable="true"]');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setAskOpen((v) => !v); }
      else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setAskOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Cards rise gently when they come into view.
  useEffect(() => {
    const items = about.current?.querySelectorAll('.rv') ?? [];
    if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((seen) => seen.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
    <>
      <section className="sh" id="top" ref={hero} aria-label="AKR Genesis" style={{ position: 'relative', overflow: 'hidden' }}>
        <DotField color="255,140,36" density={18000} />
        <div className="sh-copy">
          <h1 className="sh-title" aria-label="AKR.GENESIS">{'AKR.GENESIS'.split('').map((c, i) => <span key={i} className="ch" aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.05}s` }}>{c === '.' ? <span>.</span> : c}</span>)}</h1>
          <p className="sh-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
          <p className="sh-sub">Built by Humans. <span>Accelerated by AI.</span></p>
          <div className="sh-cta">
            <Link to="/oris" className="mo" shatter data-glint>
              <span className="mo-orb" aria-hidden="true"><i /><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>
              <span className="mo-txt"><small>Your AI Companion</small>Meet ORIS</span>
              <svg className="mo-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link to="/research" className="mr" shatter data-glint>
              <span className="mr-ico" aria-hidden="true"><i /><i /><i /><i /></span>
              <span className="mr-txt"><small>Papers &amp; Guides</small>Explore Research</span>
              <svg className="mr-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link to="/guides" className="mr mr-guides" shatter data-glint>
              <span className="mr-txt"><small>Guides</small>Browse Guides</span>
              <svg className="mr-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <button type="button" className="mr mr-ask" data-glint onClick={() => setAskOpen(true)} aria-haspopup="dialog">
              <span className="mr-txt"><small>ORIS</small>Quick ask <kbd className="od-kbd">Ctrl K</kbd></span>
            </button>
          </div>
        </div>
        <div className="sh-vis" aria-hidden="true">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet="/site/hero-tall.webp" />
            <img src="/site/hero-wide.webp" alt="" fetchPriority="high" decoding="async" />
          </picture>
          <i className="sh-sweep" />
        </div>
      </section>

      <div className="kw" aria-hidden="true">
        <div className="kw-track">
          {[0, 1].map((k) => (
            <span key={k}>INNOVATION<span>INTELLIGENCE</span>INFINITY<span>ROBOTICS</span>ARTIFICIAL INTELLIGENCE<span>HUMAN × AI</span></span>
          ))}
        </div>
      </div>

      <LogoScene />

      <section className="ab" id="about" ref={about} aria-labelledby="ab-title">
        <div className="ab-in">
          <header className="ab-head rv">
            <p className="ab-eyebrow">About AKR Genesis</p>
            <h2 id="ab-title">Who we are</h2>
            <p>AKR GENESIS is an independent technology initiative founded with a vision to explore, develop and build the next generation of intelligent technologies.</p>
          </header>

          <div className="ab-focus">
            <Link to="/vectra" data-tilt className="ab-field ab-link rv" aria-label="Open VECTRA UNIT 1A: 3D model and details">
              <img src="/vectra/face.webp" alt="3D design of the VECTRA UNIT 1A robot head" width="900" height="700" loading="lazy" decoding="async" />
              <div>
                <p className="ab-eyebrow">Robotics</p>
                <h3>VECTRA UNIT 1A</h3>
                <p>Our humanoid robot concept. Today it is a 3D design you can explore, not a built machine.</p>
                <span className="ab-open">Open 3D model <span aria-hidden="true">→</span></span>
              </div>
            </Link>
            <Link to="/oris/about" data-tilt className="ab-field ai ab-link rv" aria-label="Open the ORIS page: what it does and how to use it">
              <div className="ab-orb"><img src="/site/oris-mark.webp" alt="ORIS logo" width="640" height="640" loading="lazy" decoding="async" /></div>
              <div>
                <p className="ab-eyebrow">Artificial Intelligence</p>
                <h3>ORIS</h3>
                <p>Our first AI assistant. It is an early version that we keep testing and improving.</p>
                <span className="ab-open">Explore ORIS <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          </div>

          <div className="ab-cols">
            <article className="rv" data-tilt>
              <h3>Our Vision</h3>
              <p>To become a global technology company that contributes to the future of intelligence, innovation and human progress.</p>
              <p>We aim to explore possibilities beyond conventional limits and transform ambitious ideas into meaningful technological developments.</p>
            </article>
            <article className="rv" data-tilt>
              <h3>Our Mission</h3>
              <ul>{MISSION.map((m) => <li key={m}>{m}</li>)}</ul>
            </article>
            <article className="rv" data-tilt>
              <h3>Our Approach</h3>
              <p>We believe meaningful innovation requires more than imagination. It requires research, experimentation, engineering, creativity and continuous improvement.</p>
              <p>We are committed to exploring possibilities while maintaining a focus on usefulness, responsibility and the people who interact with our technologies.</p>
            </article>
          </div>

          <p className="ab-motto rv">Built on curiosity. Driven by innovation. Inspired by the future.</p>
        </div>
      </section>

      <section className="cl" aria-label="Our direction">
        <span aria-hidden="true" />
        <h2>Building the Future with <b>Robotics &amp; AI.</b></h2>
      </section>
    </>
      <OrisDrawer open={askOpen} onClose={closeAsk} />
    </>
  );
}
