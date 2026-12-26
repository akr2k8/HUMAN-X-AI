import { Link } from '../site/router';

// ORIS summary page. Only what ORIS does today. Planned features are labelled "Coming later".
const FEATURES: [string, string][] = [
  ['Explain anything', 'Science, maths, history and everyday questions, explained step by step when you want to learn.'],
  ['Maths and science', 'Solves equations and explains each step, from algebra and geometry to calculus and statistics.'],
  ['Research help', 'Explains topics, compares theories, summarises and outlines research questions. It does not invent sources.'],
  ['Programming', 'Helps with Python, JavaScript, TypeScript, React, APIs and debugging.'],
  ['Live weather', 'Real weather from MET Norway. Name your city for the best answer.'],
  ['Pictures', 'Create pictures from a description. 20 free image credits per person, 4 credits per picture.'],
  ['Chat history', 'Your conversations are saved. Open one to continue where you stopped.'],
  ['Honest answers', 'ORIS says when it is not sure, and separates established facts from speculation.'],
];

const COMING: string[] = ['Video creation (Premium)', 'Premium plans', 'More tools and integrations'];

export default function OrisAbout() {
  return (
    <main className="oa">
      <section className="oa-hero" aria-label="ORIS">
        <div className="oa-light" aria-hidden="true"><i /><i /><i /></div>
        <div className="oa-mark"><span className="oa-ring" aria-hidden="true" /><img src="/site/oris-mark.webp" alt="ORIS logo" width="640" height="640" decoding="async" /></div>
        <p className="oa-kicker">ARTIFICIAL INTELLIGENCE · AKR GENESIS</p>
        <h1>ORIS</h1>
        <p className="oa-lead">Your AI companion. It explains, helps you learn, and tells you honestly when it is not sure.</p>
        <div className="oa-cta">
          <Link to="/oris" className="oa-btn oa-primary"><span>Start a chat</span><b aria-hidden="true">→</b></Link>
          <Link to="/oris/help" className="oa-btn"><span>Read the user guide</span><b aria-hidden="true">→</b></Link>
        </div>
      </section>

      <section className="oa-sec" aria-label="What ORIS can do">
        <h2>What ORIS can do</h2>
        <div className="oa-grid">
          {FEATURES.map(([t, d]) => (
            <article key={t} className="oa-card">
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="oa-sec oa-soft" aria-label="How ORIS works">
        <h2>How it works</h2>
        <ol className="oa-steps">
          <li><b>Ask in your own words.</b> No special format. ORIS understands ordinary language.</li>
          <li><b>Add context if you can.</b> Your topic, your goal, your level, and how you want the answer.</li>
          <li><b>Follow up.</b> Ask ORIS to explain again, go deeper, or check its own answer.</li>
        </ol>
      </section>

      <section className="oa-sec" aria-label="Limits">
        <h2>Limits you should know</h2>
        <ul className="oa-list">
          <li>Each person can send 40 messages per day. The count resets at midnight, India time.</li>
          <li>ORIS can make mistakes. Check important facts, especially medical, legal and financial ones.</li>
          <li>Live web search is limited per person per day.</li>
        </ul>
      </section>

      <section className="oa-sec oa-soon" aria-label="Coming later">
        <h2>Coming later</h2>
        <p className="oa-note">These are planned. They are not available yet.</p>
        <ul className="oa-chips">{COMING.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>

      <footer className="oa-foot">AKR Genesis © All Rights Reserved · Innovation • Intelligence • Infinity</footer>
    </main>
  );
}
