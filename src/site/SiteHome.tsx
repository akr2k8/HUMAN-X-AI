import LogoScene from './fx/LogoScene';
import { useCallback, useEffect, useRef, useState } from 'react';
import OrisDrawer from './OrisDrawer';
import { Link } from './router';
import { useTilt } from './fx/useTilt';
import { useHeroParallax } from './fx/useHeroParallax';
import { useHomeMicro } from './fx/useHomeMicro';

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

const Arr = () => (
  <svg className="hm-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Ic = ({ d }: { d: string }) => (
  <svg className="hm-ic" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function SiteHome() {
  const about = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [askOpen, setAskOpen] = useState(false);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  useTilt([]);
  useHeroParallax(hero);
  useHomeMicro();
  useEffect(() => {
    const el = hero.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, el.offsetHeight * 0.8)));
      el.style.setProperty('--hm-p', p.toFixed(3));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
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
    <div className="home-glows" aria-hidden="true"><i className="hg hg-gold" /><i className="hg hg-cyan" /></div>
    <>
      <section className="hm hm-bg" id="top" ref={hero} aria-label="AKR Genesis">
        <svg className="hm-ribbons" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="hm-rib" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#FF6B00" stopOpacity="0" />
              <stop offset=".5" stopColor="#FF8C24" stopOpacity=".95" />
              <stop offset="1" stopColor="#FFB36B" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-100 700 C 300 380, 700 820, 1000 420 S 1500 120, 1700 260" fill="none" stroke="url(#hm-rib)" strokeWidth="58" opacity=".5" />
          <path d="M-100 830 C 400 520, 800 900, 1100 540 S 1550 260, 1750 420" fill="none" stroke="url(#hm-rib)" strokeWidth="16" opacity=".75" />
          <path d="M980 -40 C 1150 180, 1400 90, 1720 -20" fill="none" stroke="url(#hm-rib)" strokeWidth="9" opacity=".45" />
        </svg>

        <div className="hm-copy">
          <p className="hm-kicker">Built by Humans. Accelerated by AI.</p>
          <h1 className="hm-title"><span>AKR </span><span className="hm-o">GENESIS</span></h1>
          <p className="hm-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
          <p className="hm-lead"><strong>Building Tomorrow, Starting Today.</strong> An independent technology initiative exploring artificial intelligence, robotics, research and intelligent digital experiences.</p>
          <div className="hm-btns">
            <button type="button" className="hm-pill" onClick={() => setAskOpen(true)} aria-haspopup="dialog" data-glint data-magnetic>
              <span className="hm-pill-ico" aria-hidden="true"><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>
              <span className="hm-pill-txt">ORIS AI</span>
              <Arr />
            </button>
            <Link to="/guides" className="hm-pill hm-guides" data-glint data-magnetic>
              <span className="hm-pill-txt">Guides</span>
              <Arr />
            </Link>
          </div>
        </div>

        <div className="hm-visual">
          <Link to="/vectra" className="hm-vectra">VECTRA<small>UNIT A1</small></Link>
        </div>

        <div className="hm-strip">
          <Link to="/oris" className="hm-card" data-glint data-spot>
            <Ic d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3M7 7h10v10H7z" />
            <span><h3>ORIS AI</h3><p>Your Intelligent Companion</p></span>
            <Arr />
          </Link>
          <div className="hm-card" data-spot>
            <Ic d="M4 20h4l2-8 4-3 3 2M14 6l3-3 3 3-3 3M9 12l-3-4" />
            <span><h3>Robotics Development</h3><p>Building the Next Era</p></span>
          </div>
          <Link to="/research" className="hm-card" data-glint data-spot>
            <Ic d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9" />
            <span><h3>Research &amp; Innovation</h3><p>Exploring the Unknown</p></span>
            <Arr />
          </Link>
        </div>

        <a className="hm-scroll" href="#about">Scroll to Explore</a>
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
