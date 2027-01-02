import { useEffect, useRef, useState } from 'react';
import { go } from '../router';
import { destFor } from './links';
import { ARTBOARD_SCRIPTS } from './artboard';

// Mobile layout (phone widths only). Same text and links as the desktop artboard, stacked for a small screen.
// The desktop artboard is not changed.
const BG = '/home3/assets/718cadf47af6.jpg';
const CARDS = [
  { tag: '[LIVE]', title: 'HUMAN × AI', sub: 'Cognitive Coexistence', text: 'Where humanity meets artificial intelligence.', a: ['Explore Module', '#explore-module'], b: ['Specs ↗', '#specs-↗'] },
  { tag: '[ACTIVE]', title: 'ORIS AI', sub: 'Neural Core', text: 'Smarter. More Human, Deep reasoning.', a: ['Run Benchmarks', '#run-benchmarks'], b: ['Architecture', '#architecture'] },
  { tag: '[v2.4]', title: 'VECTRA', sub: 'Embodied Robotics', text: 'The future of intelligent humanoid robotics.', a: ['View Specs', '#view-specs'], b: ['Deploy Unit', '#deploy-unit'] },
  { tag: '[ENTERPRISE]', title: 'AKR GENESIS', sub: 'Global Infrastructure', text: 'Scalable enterprise foundation.', a: ['Access Cluster', '#access-cluster'], b: ['SLA Docs', '#sla-docs'] },
  { tag: '[LABS]', title: 'QUANTUM', sub: 'Next-Gen Compute', text: 'Sub-millisecond distributed training.', a: ['View Labs', '#view-labs'], b: ['SDK', '#sdk'] },
] as const;
const PILLS = ['Deploy Platform', 'Watch Keynote', 'Developer SDK', 'Compute Architecture', 'Read Whitepaper', 'Schedule Consultation'];
const MENU: [string, string][] = [
  ['Home', '#home'], ['Solutions', '#solutions'], ['HUMAN x AI', '#human-x-ai'], ['ORIS AI', '#oris-ai'], ['VECTRA', '#vectra'],
  ['Research & Labs', '#research-&-labs'], ['Quantum Compute', '#quantum-compute'], ['Pricing', '#pricing'],
  ['Documentation', '#documentation'], ['Sign In', '#sign-in'], ['Contact Sales', '#contact-sales'],
];

function Btn({ label, href, primary }: { label: string; href: string; primary?: boolean }) {
  const dest = destFor(href);
  const cls = 'mh-btn' + (primary ? ' mh-btn--red' : '');
  if (!dest) return <span className={cls} aria-disabled="true" data-todo="1">{label}</span>;
  if (/^https?:/.test(dest)) return <a className={cls} href={dest} target="_blank" rel="noopener noreferrer">{label}</a>;
  return <a className={cls} href={dest} onClick={(e) => { if (!dest.includes('#')) { e.preventDefault(); go(dest); } }}>{label}</a>;
}

export default function HomeMobile() {
  const heroRef = useRef<HTMLElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);

  // Same WebGL wind-sway and sleeve ripple as the desktop artboard (shared script).
  // It stays off when the visitor has reduce-motion on, and the still photo shows instead.
  useEffect(() => {
    try { new Function(ARTBOARD_SCRIPTS[1])(); } catch (err) { console.error('homepage motion', err); }
    const hero = heroRef.current;
    const gl = glRef.current;
    if (!hero || !gl) return;
    // Cover-fit the 2400x1130 artwork to the hero, like background-size: cover.
    const fit = () => {
      const w = hero.clientWidth, h = hero.clientHeight;
      const k = Math.max(w / 2400, h / 1130);
      gl.style.width = 2400 * k + 'px';
      gl.style.height = 1130 * k + 'px';
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(hero);
    return () => ro.disconnect();
  }, []);

  const [open, setOpen] = useState(false);
  return (
    <div className="mh">
      <header className="mh-top">
        <span className="mh-brand">AKR GENESIS</span>
        <button className="mh-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
      </header>
      {open && (
        <nav className="mh-menu" aria-label="Menu">
          {MENU.map(([label, href]) => <Btn key={label} label={label} href={href} />)}
        </nav>
      )}

      <section className="mh-hero" ref={heroRef} style={{ backgroundImage: `url(${BG})` }}>
        <canvas id="gl" ref={glRef} className="mh-gl" width={2400} height={1130} aria-hidden="true" />
        <p className="mh-tag">INNOVATION • INTELLIGENCE • INFINITY</p>
        <h1 className="mh-wordmark">AKR GENESIS</h1>
        <p className="mh-badge">HUMAN <b>x</b> AI</p>
        <p className="mh-lead">The World&apos;s Most Advanced Autonomous Intelligence &amp; Embodied Robotics Ecosystem.</p>
        <div className="mh-row">
          <Btn label="Launch Platform" href="#launch-platform" primary />
          <Btn label="Request Demo" href="#request-demo" />
        </div>
        <div className="mh-pills">
          {PILLS.map((p) => <span key={p} className="mh-pill" aria-disabled="true" data-todo="1">{p}</span>)}
          <span className="mh-pill" aria-disabled="true" data-todo="1">System Status: 99.50%</span>
        </div>
      </section>

      <section className="mh-cards" aria-label="Modules">
        {CARDS.map((c) => (
          <article key={c.title} className="mh-card">
            <div className="mh-card-top"><i /> <b>{c.title}</b> <em>{c.tag}</em></div>
            <h2>{c.sub}</h2>
            <p>{c.text}</p>
            <div className="mh-row">
              <Btn label={c.a[0]} href={c.a[1]} primary />
              <Btn label={c.b[0]} href={c.b[1]} />
            </div>
          </article>
        ))}
      </section>

      <footer className="mh-foot">
        <p>AKR GENESIS ENTERPRISE • A new era of human-AI coexistence.</p>
        <nav>
          <Btn label="Security" href="#security" />
          <Btn label="Privacy Policy" href="#privacy-policy" />
          <Btn label="Terms of Use" href="#terms-of-use" />
          <Btn label="Compliance (SOC2/MPAA)" href="#compliance-(soc2/mpaa)" />
          <Btn label="System Status" href="#system-status" />
        </nav>
        <nav>
          <a href="https://www.instagram.com/akr.genesis/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://www.facebook.com/akr.genesis" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://x.com/AKRGENESIS" target="_blank" rel="noopener noreferrer">X</a>
          <a href="mailto:akr.genesis0@gmail.com">Email</a>
        </nav>
        <p className="mh-ticker">NASDAQ: AKR +2.4% • TOKYO • FRANKFURT • SAN FRANCISCO • BENGALURU</p>
      </footer>
    </div>
  );
}
