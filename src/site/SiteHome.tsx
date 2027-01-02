import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import OrisDrawer from './OrisDrawer';
import { Link } from './router';
import { useTilt } from './fx/useTilt';
import HeroSection from './HeroSection';
import './heroBg.css';
import './home.css';

gsap.registerPlugin(ScrollTrigger);

// Homepage. Every company statement is the founder's own text, copied unchanged.
// Routes used: /, /oris, /oris/about, /vectra, /research, /guides, /contact, and #about.
// The ORIS button opens the existing ORIS drawer. No statistics are shown: none are verified yet.

const MISSION = [
  'Develop innovative artificial intelligence technologies.',
  'Build intelligent products that solve real-world problems.',
  'Encourage meaningful human–AI collaboration.',
  'Explore emerging technologies and futuristic concepts.',
  'Make advanced technology more accessible.',
  'Continuously learn, experiment, research and innovate.',
];

const PROCESS = ['Explore', 'Build', 'Validate', 'Scale'];

const Arrow = () => (
  <svg className="hx-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function SiteHome() {
  const root = useRef<HTMLDivElement>(null);
  const [askOpen, setAskOpen] = useState(false);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  useTilt([]);

  // Entrance and scroll motion. GSAP animates only transform and opacity.
  // Reduced motion: everything is shown at once with no animation.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      if (reduce) return;
      gsap.utils.toArray<HTMLElement>('.hx-card').forEach((card, i) => {
        gsap.from(card, {
          y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', delay: (i % 3) * 0.08,
          scrollTrigger: { trigger: card, start: 'top 88%', once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>('.hx-step').forEach((step, i) => {
        gsap.from(step, {
          x: -18, opacity: 0, duration: 0.7, ease: 'power2.out', delay: i * 0.08,
          scrollTrigger: { trigger: step, start: 'top 90%', once: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div className="hx" ref={root}>
      <HeroSection onAsk={() => setAskOpen(true)} />

      <section className="hx-band" aria-label="Topics">
        <div className="hx-band-track">
          {[0, 1].map((k) => (
            <span key={k}>INNOVATION<i>INTELLIGENCE</i>INFINITY<i>ROBOTICS</i>ARTIFICIAL INTELLIGENCE<i>HUMAN × AI</i></span>
          ))}
        </div>
      </section>

      <section className="hx-about" id="about" aria-labelledby="hx-about-title">
        <div className="hx-wrap">
          <header className="hx-section-head">
            <p className="hx-mono hx-kicker">About AKR Genesis</p>
            <h2 id="hx-about-title">Who we are</h2>
            <p>AKR GENESIS is an independent technology initiative founded with a vision to explore, develop and build the next generation of intelligent technologies.</p>
          </header>

          <div className="hx-bento">
            <Link to="/oris" className="hx-card hx-tile hx-tile-oris" data-tilt data-glint>
              <span className="hx-mono hx-tag-num">01</span>
              <div>
                <h3>ORIS AI</h3>
                <p>Your Intelligent Companion. Our first AI assistant. It is an early version that we keep testing and improving.</p>
              </div>
              <span className="hx-badge">Early version</span>
              <Arrow />
            </Link>
            <Link to="/vectra" className="hx-card hx-tile hx-tile-vectra" data-tilt data-glint>
              <span className="hx-mono hx-tag-num">02</span>
              <div>
                <h3>VECTRA UNIT A1</h3>
                <p>Our humanoid robot concept. Today it is a 3D design you can explore, not a built machine.</p>
              </div>
              <span className="hx-badge">Concept stage</span>
              <Arrow />
            </Link>
            <Link to="/research" className="hx-card hx-tile hx-tile-research" data-tilt data-glint>
              <span className="hx-mono hx-tag-num">03</span>
              <div>
                <h3>Research &amp; Innovation</h3>
                <p>Exploring the Unknown.</p>
              </div>
              <Arrow />
            </Link>
            <Link to="/guides" className="hx-card hx-tile hx-tile-guides" data-tilt data-glint>
              <span className="hx-mono hx-tag-num">04</span>
              <div>
                <h3>Guides</h3>
                <p>Open the guides hub.</p>
              </div>
              <Arrow />
            </Link>
          </div>

          <div className="hx-pillars">
            <article className="hx-card" data-tilt>
              <p className="hx-mono hx-kicker">Our Vision</p>
              <p>To become a global technology company that contributes to the future of intelligence, innovation and human progress.</p>
              <p>We aim to explore possibilities beyond conventional limits and transform ambitious ideas into meaningful technological developments.</p>
            </article>
            <article className="hx-card" data-tilt>
              <p className="hx-mono hx-kicker">Our Mission</p>
              <ul>{MISSION.map((m) => <li key={m}>{m}</li>)}</ul>
            </article>
            <article className="hx-card" data-tilt>
              <p className="hx-mono hx-kicker">Our Approach</p>
              <p>We believe meaningful innovation requires more than imagination. It requires research, experimentation, engineering, creativity and continuous improvement.</p>
              <p>We are committed to exploring possibilities while maintaining a focus on usefulness, responsibility and the people who interact with our technologies.</p>
            </article>
          </div>

          <p className="hx-motto">Built on curiosity. Driven by innovation. Inspired by the future.</p>
        </div>
      </section>

      <section className="hx-process" aria-labelledby="hx-process-title">
        <div className="hx-wrap">
          <h2 id="hx-process-title" className="hx-process-title">Building the Future with <b>Robotics &amp; AI.</b></h2>
          <ol className="hx-steps">
            {PROCESS.map((p, i) => (
              <li key={p} className="hx-step">
                <span className="hx-mono">0{i + 1}</span>
                <strong>{p}</strong>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="hx-cta" aria-label="Contact">
        <div className="hx-wrap hx-cta-inner">
          <p className="hx-mono hx-kicker">Get in touch</p>
          <h2>Let’s build what comes next.</h2>
          <Link to="/contact" className="hx-pill hx-pill-accent" data-glint>
            <span>Let’s Talk</span><Arrow />
          </Link>
        </div>
      </section>

      <OrisDrawer open={askOpen} onClose={closeAsk} />
    </div>
  );
}
