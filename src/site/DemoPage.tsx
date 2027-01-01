import { useEffect, useState, type FormEvent } from 'react';

// Request Demo. There is no demo backend yet, so the form opens the visitor's own email app
// with the request filled in, addressed to the official contact email. Nothing is stored or sent by the site.
const TO = 'akr.genesis0@gmail.com';
const INTERESTS = ['HUMAN X AI', 'ORIS AI', 'VECTRA UNIT A1', 'Research & Labs', 'Other'];

export default function DemoPage() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    document.title = 'Request Demo | AKR Genesis';
  }, []);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '').trim();
    const name = get('name');
    const email = get('email');
    if (!name || !email) {
      setErr('Please add your name and email so we can reply.');
      return;
    }
    if (!(e.currentTarget.elements.namedItem('email') as HTMLInputElement).validity.valid) {
      setErr('Please enter a valid email address.');
      return;
    }
    setErr('');
    const interest = get('interest') || 'Other';
    const subject = `Demo request: ${interest} - ${name}`;
    const body = [
      'Hello AKR Genesis team,',
      '',
      'I would like to request a demo.',
      '',
      `Name: ${name}`,
      `Email: ${email}`,
      `Organisation: ${get('org') || '-'}`,
      `Interested in: ${interest}`,
      '',
      'What I would like to see:',
      get('message') || '-',
    ].join('\n');
    window.location.href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section className="dm">
      <div className="dm-in">
        <p className="dm-meta">Request Demo</p>
        <h1>See AKR Genesis in action</h1>
        <p className="dm-lead">Tell us what you would like to see. Your email app opens with the request ready to send to our team.</p>

        <form className="dm-form" onSubmit={onSubmit} noValidate>
          <label>
            <span>Full name *</span>
            <input name="name" autoComplete="name" required />
          </label>
          <label>
            <span>Work email *</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            <span>Organisation</span>
            <input name="org" autoComplete="organization" />
          </label>
          <label>
            <span>Interested in</span>
            <select name="interest" defaultValue="HUMAN X AI">
              {INTERESTS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
          <label className="dm-wide">
            <span>What would you like to see?</span>
            <textarea name="message" rows={5} />
          </label>
          {err && <p className="dm-err" role="alert">{err}</p>}
          <div className="dm-actions">
            <button type="submit" className="dm-btn">Open email request</button>
            {sent && <p className="dm-note" role="status">Your email app should open now. If it does not, write to <a href={`mailto:${TO}`}>{TO}</a>.</p>}
          </div>
        </form>
        <p className="dm-alt">Prefer email? Write to <a href={`mailto:${TO}`}>{TO}</a>.</p>
      </div>
    </section>
  );
}
