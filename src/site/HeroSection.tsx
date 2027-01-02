import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from './router';

// Homepage hero. The handshake is the central artwork, from /images/hero-handshake.webp.
// Copy is the approved text only. No statistics, prices or claims that aren't confirmed.
// Placeholders are marked in comments: the HUMAN X AI metallic badge and the planet horizon
// have not been supplied yet.

const HANDSHAKE = '/images/hero-handshake.webp';
const ORIS_PLATFORM = 'https://human-x-ai.akr-genesis0.workers.dev';

const Arrow = () => (
  <svg className="hxb-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);

const RailIcon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const RAIL: { to: string; label: string; d: string }[] = [
  { to: '/', label: 'Home', d: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { to: '/guides', label: 'Guides', d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
  { to: '/oris', label: 'ORIS AI', d: 'M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3M7 7h10v10H7z' },
  { to: '/vectra', label: 'VECTRA', d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z' },
  { to: '/research', label: 'Research & Labs', d: 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9' },
  { to: '/contact', label: 'Contact', d: 'M4 5h16v11H8l-4 4z' },
];

// The five approved homepage modules, in the approved order.
const MODULES: { to: string; title: string; text: string; art?: string; external?: boolean }[] = [
  { to: '#about', title: 'HUMAN X AI', text: 'Exploring human–AI coexistence.' },
  { to: '/oris', title: 'ORIS AI', text: 'Your intelligent AI platform.' },
  { to: '/vectra', title: 'VECTRA UNIT A1', text: 'Exploring the future of embodied robotics.', art: '/vectra/vectra-unit-a1-official.webp' },
  { to: '/research', title: 'RESEARCH & LABS', text: 'Research, discoveries and emerging technologies.' },
  { to: '#about', title: 'AKR GENESIS', text: 'An independent technology initiative building intelligent digital experiences.' },
];

export default function HeroSection({ onAsk }: { onAsk: () => void }) {
  const ref = useRef<HTMLElement>(null);

  // Mouse-move parallax for the handshake. Sets CSS variables only, so React does not re-render.
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--hxb-px', String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty('--hxb-py', String((e.clientY - r.top) / r.height - 0.5));
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--hxb-px', '0');
    el.style.setProperty('--hxb-py', '0');
  };

  return (
    <section className="hxb" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} aria-label="AKR Genesis">
      <div className="hxb-glow" aria-hidden="true" />
      {/* Planet horizon artwork from the supplied asset sheet. Sits behind everything else. */}
      <img className="hxb-planet" src="/images/planet-horizon.webp" alt="" aria-hidden="true" width="1600" height="900" decoding="async" />

      <nav className="hxb-rail" aria-label="Quick links">
        {RAIL.map((r, i) => (
          <Link key={r.label} to={r.to} className="hxb-rail-item" aria-label={r.label} title={r.label}>
            <RailIcon d={r.d} />
            {i === 0 && <span className="hxb-rail-dot" aria-hidden="true" />}
          </Link>
        ))}
      </nav>

      <div className="hxb-top">
        <p className="hxb-tagline">INNOVATION <b>•</b> INTELLIGENCE <b>•</b> INFINITY</p>
        <p className="hxb-wordmark" aria-hidden="true">AKR GENESIS</p>
        {/* Placeholder until the premium metallic HUMAN X AI badge is supplied. */}
        <div className="hxb-hud" aria-hidden="true">
          <span className="hxb-w">HUMAN</span>
          <span className="hxb-x">X</span>
          <span className="hxb-w">AI</span>
        </div>
        <h1 className="hxb-sr">HUMAN X AI</h1>
        <p className="hxb-lead">Building a future where human creativity and artificial intelligence evolve together.</p>
        <p className="hxb-support">Building Tomorrow, Starting Today.</p>
        <div className="hxb-actions">
          <a className="hxb-pill hxb-pill-accent" href={ORIS_PLATFORM} target="_blank" rel="noopener noreferrer">
            <span>Launch Platform</span><Arrow />
          </a>
          <button type="button" className="hxb-pill" onClick={onAsk} aria-haspopup="dialog">
            <span>Ask ORIS AI</span><Arrow />
          </button>
          <Link className="hxb-pill" to="/demo">
            <span>Request Demo</span><Arrow />
          </Link>
        </div>
      </div>

      <div className="hxb-stage" aria-hidden="true">
        <img
          className="hxb-handshake"
          src={HANDSHAKE}
          alt=""
          width="2600"
          height="867"
          decoding="async"
          fetchPriority="high"
        />
      </div>

      <div className="hxb-modules">
        {MODULES.map((m) => {
          const inner = (
            <>
              <div>
                <h2>{m.title}</h2>
                <p>{m.text}</p>
              </div>
              {m.art && <img className="hxb-art" src={m.art} alt="VECTRA UNIT A1 official reference" width="64" height="64" loading="lazy" decoding="async" />}
              <span className="hxb-go" aria-hidden="true"><Arrow /></span>
            </>
          );
          return m.to.startsWith('#')
            ? <a key={m.title} href={m.to} className="hxb-card">{inner}</a>
            : <Link key={m.title} to={m.to} className="hxb-card">{inner}</Link>;
        })}
      </div>
    </section>
  );
}
