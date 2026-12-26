import { useEffect, useRef } from 'react';
import { Link } from './router';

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

  // Cards rise gently when they come into view.
  useEffect(() => {
    const items = about.current?.querySelectorAll('.rv') ?? [];
    // Stagger the cards slightly so they arrive one after another, not all at once.
    items.forEach((el, i) => ((el as HTMLElement).style.transitionDelay = `${Math.min(i, 4) * 90}ms`));
    if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((seen) => seen.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Hero picture drifts a little as you scroll. Skipped for reduced motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const img = document.querySelector<HTMLElement>('.sh-vis img');
    if (!img) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 600);
        img.style.transform = `translate3d(0, ${y * 0.12}px, 0) scale(1.04)`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); img.style.transform = ''; };
  }, []);

  return (
    <>
      <section className="sh" id="top" aria-label="AKR Genesis">
        <div className="sh-copy">
          <h1 className="sh-title">AKR<span>.</span>GENESIS</h1>
          <p className="sh-tag">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
          <p className="sh-sub">Built by Humans. <span>Accelerated by AI.</span></p>
          <div className="sh-cta">
            <Link to="/oris" className="mo">
              <span className="mo-orb" aria-hidden="true"><i /><img src="/site/oris-mark.webp" alt="" width="640" height="640" /></span>
              <span className="mo-txt"><small>Your AI Companion</small>Meet ORIS</span>
              <svg className="mo-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
            <Link to="/research" className="mr">
              <span className="mr-ico" aria-hidden="true"><i /><i /><i /><i /></span>
              <span className="mr-txt"><small>Papers &amp; Guides</small>Explore Research</span>
              <svg className="mr-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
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

      <section className="ab" id="about" ref={about} aria-labelledby="ab-title">
        <div className="ab-in">
          <header className="ab-head rv">
            <p className="ab-eyebrow">About AKR Genesis</p>
            <h2 id="ab-title">Who we are</h2>
            <p>AKR GENESIS is an independent technology initiative founded with a vision to explore, develop and build the next generation of intelligent technologies.</p>
          </header>

          <div className="ab-focus">
            <Link to="/vectra" className="ab-field ab-link rv" aria-label="Open VECTRA UNIT 1A: 3D model and details">
              <img src="/vectra/face.webp" alt="3D design of the VECTRA UNIT 1A robot head" width="900" height="700" loading="lazy" decoding="async" />
              <div>
                <p className="ab-eyebrow">Robotics</p>
                <h3>VECTRA UNIT 1A</h3>
                <p>Our humanoid robot concept. Today it is a 3D design you can explore, not a built machine.</p>
                <span className="ab-open">Open 3D model <span aria-hidden="true">→</span></span>
              </div>
            </Link>
            <Link to="/oris/about" className="ab-field ai ab-link rv" aria-label="Open the ORIS page: what it does and how to use it">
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
            <article className="rv">
              <h3>Our Vision</h3>
              <p>To become a global technology company that contributes to the future of intelligence, innovation and human progress.</p>
              <p>We aim to explore possibilities beyond conventional limits and transform ambitious ideas into meaningful technological developments.</p>
            </article>
            <article className="rv">
              <h3>Our Mission</h3>
              <ul>{MISSION.map((m) => <li key={m}>{m}</li>)}</ul>
            </article>
            <article className="rv">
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
  );
}
