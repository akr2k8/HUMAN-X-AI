import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Viewer } from './Viewer';
import { parse, EXAMPLES } from './commands';
import { Link } from '../site/router';

const NO_RIG = 'That move needs the animated version of the robot, which is not ready yet. For now I can show front, side and rear views, zoom, and spin.';

const CARDS = [
  { img: '/vectra/face.webp', pos: '40% 30%', title: 'Face and visor', text: 'A glossy black visor with one cyan light line, set inside a white shell.' },
  { img: '/vectra/chest.webp', pos: '50% 40%', title: 'Armour and chest', text: 'White armour panels over black joint sections, with the A mark on the chest.' },
  { img: '/vectra/spine.webp', pos: '50% 40%', title: 'Back and spine', text: 'Layered back plates around a black, ribbed spine section.' },
];

const SPECS: [string, string][] = [
  ['Product', 'VECTRA UNIT A1'],
  ['Manufacturer', 'AKR Genesis'],
  ['Classification', 'Humanoid robot concept'],
  ['Status', 'Concept stage'],
  ['3D model', 'Available on this page'],
  ['Physical robot', 'Not built yet'],
  ['Height, weight, battery, sensors, connectivity', 'Not announced'],
  ['Animations', 'Planned'],
];

export default function VectraPage() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [cmd, setCmd] = useState('');
  const [reply, setReply] = useState('');
  const [hint, setHint] = useState(true);

  useEffect(() => {
    document.title = 'VECTRA UNIT A1 | AKR Genesis';
    const el = host.current; if (!el) return;
    let v: Viewer | undefined;
    try {
      v = new Viewer(el, { onProgress: setProgress, onReady: () => setReady(true), onError: setErr });
      viewer.current = v;
      (window as unknown as { __vectra?: Viewer }).__vectra = v;
    } catch { setErr('Your device could not start the 3D view.'); }
    return () => { v?.dispose(); viewer.current = null; document.title = 'AKR Genesis'; };
  }, []);

  const run = (text: string) => {
    const a = parse(text); setHint(false);
    if (!a) { setReply('I only know a few demo commands, like: ' + EXAMPLES.join(', ') + '.'); return; }
    const r = viewer.current?.run(a);
    setReply(r === 'norig' ? NO_RIG : a.type === 'clip' ? `Playing ${a.label}.` : 'Done.');
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (cmd.trim()) { run(cmd); setCmd(''); } };
  const chip = (label: string, text: string) => <button key={label} type="button" onClick={() => run(text)} className="vc-chip">{label}</button>;

  return (
    <div className="vp">
      <section className="vp-stage" aria-label="VECTRA UNIT A1 3D presentation">
        <div ref={host} className="vp-canvas" />
        {!ready && !err && <div className="vp-load" role="status"><div className="vp-bar"><i style={{ width: `${Math.max(6, progress * 100)}%` }} /></div><span>Loading VECTRA UNIT A1…</span></div>}
        {err && <div className="vp-load" role="alert"><span>{err}</span></div>}

        <div className="vp-copy">
          <p className="vp-eyebrow">AKR Genesis · Robotics concept</p>
          <h1>VECTRA<span>UNIT A1</span></h1>
          <p className="vp-lead">Our first humanoid robot concept. Turn it, zoom in and look at it from every side. This is a 3D model of a design, not a finished machine.</p>
          <div className="vp-nums">
            <div><b>01</b><span>Interactive<br />3D model</span></div>
            <div><b>02</b><span>Front, side<br />and rear views</span></div>
            <div><b>03</b><span>Animation<br />in development</span></div>
          </div>
        </div>

        <div className="vp-dock">
          {hint && ready && <p className="vp-hint">Drag to rotate · Scroll or pinch to zoom</p>}
          <div className="vp-chips">{chip('Front', 'front')}{chip('Side', 'side')}{chip('Rear', 'rear')}{chip('Zoom in', 'zoom in')}{chip('Zoom out', 'zoom out')}{chip('Spin', 'spin')}{chip('Reset', 'reset')}</div>
          <form onSubmit={submit} className="vp-cmd">
            <input value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder='Try: "VECTRA, side view"' aria-label="Type a command for VECTRA" maxLength={80} />
            <button type="submit" aria-label="Send command">➤</button>
          </form>
          {reply && <p className="vp-reply" role="status">{reply}</p>}
        </div>
      </section>

      <section className="vp-cards" aria-label="Design details">
        {CARDS.map((c) => (
          <article key={c.title} className="vp-card">
            <img src={c.img} alt={`Render of VECTRA UNIT A1: ${c.title.toLowerCase()}`} loading="lazy" decoding="async" style={{ objectPosition: c.pos }} />
            <div><h3>{c.title}</h3><p>{c.text}</p></div>
          </article>
        ))}
      </section>

      <section className="vp-sides">
        <div className="vp-sides-text">
          <h2>Seen from every side</h2>
          <p>VECTRA UNIT A1 is shown here as a 3D model. We separate what works today from what is still an idea, so nothing on this page is guessed.</p>
          <ul className="vp-status">
            <li><b className="ok">Working now</b>Rotate, zoom and view the model from any side.</li>
            <li><b className="ok">Working now</b>Text commands for camera views. A fixed list of demo commands, not an AI.</li>
            <li><b className="plan">Planned</b>Greeting, wave, hand raise, pointing and head movement. They need a rigged model first.</li>
            <li><b className="idea">Concept</b>The physical robot. It has not been built or tested.</li>
          </ul>
        </div>
        <div className="vp-views">
          {(['front', 'side', 'rear'] as const).map((n) => (
            <figure key={n}><img src={`/vectra/${n}.webp`} alt={`Render of VECTRA UNIT A1, ${n} view`} loading="lazy" decoding="async" /><figcaption>{n.toUpperCase()}</figcaption></figure>
          ))}
        </div>
        <aside className="vp-specs" id="specifications" aria-label="Product information">
          <h3>Product information</h3>
          <dl>{SPECS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p>We will add real specifications only when they are real.</p>
        </aside>
      </section>

      <section id="benchmarks" className="vp-note">
        <h2>Benchmarks</h2>
        <p>Benchmark tests for VECTRA UNIT A1 are planned. The physical robot has not been built, so no benchmarks have been run on it.</p>
        <p>Completed, verified test results: none are published yet. We will publish results only when they are measured.</p>
      </section>

      <section id="architecture" className="vp-note">
        <h2>Architecture</h2>
        <p>VECTRA UNIT A1 is a concept. Its design is shown in the 3D model above. No architecture has been verified in hardware.</p>
        <p>What exists today: the 3D model, the rotating views and the demo controls on this page.</p>
      </section>

      <section className="vp-end">
        <h2>Built with purpose.<br />Shown honestly.</h2>
        <div className="vp-end-btns"><Link to="/oris" className="vp-btn">Meet ORIS</Link><a className="vp-btn ghost" href="mailto:akr.genesis0@gmail.com?subject=Join%20Our%20Team%20-%20AKR%20Genesis">Join Our Team</a></div>
      </section>
    </div>
  );
}
