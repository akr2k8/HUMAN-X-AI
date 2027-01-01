import { Link } from './router';

// Solutions and Pricing. Approved copy only. No prices or plans are published yet.
const AREAS = [
  { id: 'human-x-ai', title: 'HUMAN X AI', text: 'Exploring human–AI coexistence.', to: '/about' },
  { id: 'oris-ai', title: 'ORIS AI', text: 'Your intelligent AI platform.', to: '/oris' },
  { id: 'vectra-unit-a1', title: 'VECTRA UNIT A1', text: 'Exploring the future of embodied robotics.', to: '/vectra' },
  { id: 'research-labs', title: 'RESEARCH & LABS', text: 'Research, discoveries and emerging technologies.', to: '/research' },
  { id: 'akr-genesis', title: 'AKR GENESIS', text: 'An independent technology initiative building intelligent digital experiences.', to: '/about' },
];

export function SolutionsPage() {
  return (
    <section className="sp">
      <div className="sp-in">
        <h1>Solutions</h1>
        <p>The areas AKR Genesis is working on.</p>
        {AREAS.map((a) => (
          <section key={a.id} id={a.id} className="sol-area">
            <h2>{a.title}</h2>
            <p>{a.text}</p>
            <Link to={a.to}>Open {a.title}</Link>
          </section>
        ))}
      </div>
    </section>
  );
}

export function PricingPage() {
  return (
    <section className="sp">
      <div className="sp-in">
        <h1>Pricing</h1>
        <p>Pricing details have not been published yet.</p>
        <p>To ask about access or a business arrangement, contact us or request a demo.</p>
        <p>
          <Link to="/contact">Contact us</Link> · <Link to="/demo">Request a demo</Link>
        </p>
      </div>
    </section>
  );
}
