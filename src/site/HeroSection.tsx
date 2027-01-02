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
type CardAction = { label: string; to?: string; href?: string };
type Card = { tag: string; title: string; subtitle: string; text: string; art: string; artAlt: string; actions: CardAction[] };

// Five cards in the mockup's order. Labels and destinations are from the approved lists only.
const CARDS: Card[] = [
  {
    tag: 'LIVE', title: 'HUMAN X AI', subtitle: 'Cognitive Coexistence',
    text: 'Exploring human–AI coexistence.', art: '/cards/network.svg', artAlt: '',
    actions: [{ label: 'Learn More', to: '/solutions#human-x-ai' }, { label: 'Read Guides', to: '/guides' }],
  },
  {
    tag: 'ACTIVE', title: 'ORIS AI', subtitle: 'Neural Core',
    text: 'Your intelligent AI platform.', art: '/cards/planet.svg', artAlt: '',
    actions: [{ label: 'Explore ORIS AI', to: '/oris' }, { label: 'Launch ORIS', href: ORIS_PLATFORM }],
  },
  {
    tag: 'CONCEPT', title: 'VECTRA UNIT A1', subtitle: 'Robotics Concept',
    text: 'VECTRA UNIT A1 is a concept design, not a manufactured robot.', art: '/cards/vectra-unit-a1.webp', artAlt: 'VECTRA UNIT A1 concept robot',
    actions: [{ label: 'Discover VECTRA', to: '/vectra' }, { label: 'Learn More', to: '/vectra' }],
  },
  {
    tag: 'INITIATIVE', title: 'AKR GENESIS', subtitle: 'Independent Technology Initiative',
    text: 'Building intelligent digital experiences.', art: '/cards/network.svg', artAlt: '',
    actions: [{ label: 'Contact Us', to: '/contact' }, { label: 'Learn More', to: '/about' }],
  },
  {
    tag: 'LABS', title: 'RESEARCH & LABS', subtitle: 'Next-Gen Research',
    text: 'Research, discoveries and emerging technologies.', art: '/cards/atom.svg', artAlt: '',
    actions: [{ label: 'Explore Research', to: '/research' }, { label: 'Learn More', to: '/research' }],
  },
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
        {CARDS.map((c) => (
          <article key={c.title} className="hxb-card" data-tilt>
            <div className="hxb-card-top">
              <span className="hxb-dot" aria-hidden="true" />
              <b>{c.title}</b>
              <em>[{c.tag}]</em>
            </div>
            <div className="hxb-card-body">
              <div>
                <h2>{c.subtitle}</h2>
                <p>{c.text}</p>
                <div className="hxb-card-actions">
                  {c.actions.map((a) =>
                    a.href
                      ? <a key={a.label} className="hxb-btn" href={a.href} target="_blank" rel="noopener noreferrer">{a.label}</a>
                      : a.to!.includes('#')
                        ? <a key={a.label} className="hxb-btn" href={a.to}>{a.label}</a>
                        : <Link key={a.label} className="hxb-btn" to={a.to!}>{a.label}</Link>,
                  )}
                </div>
              </div>
              <img className="hxb-card-art" src={c.art} alt={c.artAlt} width="160" height="120" loading="lazy" decoding="async" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
