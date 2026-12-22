import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Viewer } from './Viewer';
import { parse, EXAMPLES } from './commands';

const NO_RIG = 'That move needs the animated version of the robot, which is not ready yet. For now I can show front, side and rear views, zoom, and spin.';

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
    document.title = 'VECTRA UNIT 1A | AKR Genesis';
    const el = host.current; if (!el) return;
    let v: Viewer;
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
      <section className="vp-stage" aria-label="VECTRA UNIT 1A 3D presentation">
        <div ref={host} className="vp-canvas" />
        {!ready && !err && (
          <div className="vp-load" role="status"><div className="vp-bar"><i style={{ width: `${Math.max(6, progress * 100)}%` }} /></div><span>Loading VECTRA UNIT 1A…</span></div>
        )}
        {err && <div className="vp-load" role="alert"><span>{err}</span></div>}
        <div className="vp-title">
          <p>AKR GENESIS · ROBOTICS CONCEPT</p>
          <h1>VECTRA <span>UNIT 1A</span></h1>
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

      <section className="vp-info">
        <div className="vp-wrap">
          <h2>Product information</h2>
          <dl className="vp-grid">
            <div><dt>Product name</dt><dd>VECTRA UNIT 1A</dd></div>
            <div><dt>Manufacturer</dt><dd>AKR Genesis</dd></div>
            <div><dt>Classification</dt><dd>Humanoid robot concept</dd></div>
            <div><dt>Development status</dt><dd>Concept stage. The 3D model exists. A physical robot has not been built.</dd></div>
          </dl>
          <div className="vp-two">
            <article><h3>Exterior design</h3><p>White armour panels over black joints, a glossy black face visor with a single light line, and an upright, human-sized proportion. The 3D model on this page is the design reference.</p></article>
            <article><h3>Mechanical architecture and capabilities</h3><p>Not announced yet. We will publish them only when they are real, so nothing here is guessed.</p></article>
          </div>
          <h3 className="vp-sub">What is real and what is not</h3>
          <ul className="vp-status">
            <li><b className="ok">Working now</b> 3D model you can rotate, zoom and view from the front, side and rear.</li>
            <li><b className="ok">Working now</b> Text commands for camera views. These are a fixed list of demo commands, not an AI.</li>
            <li><b className="plan">Planned</b> Animations: greeting, wave, hand raise, pointing, head movement, working. They need the model to be rigged first.</li>
            <li><b className="idea">Concept</b> Everything about a physical robot: hardware, sensors, abilities, price and dates. None of it has been built or tested.</li>
          </ul>
          <p className="vp-note">VECTRA is a different product from ORIS. ORIS is our AI chatbot. <a href="/oris">Talk with ORIS →</a></p>
        </div>
      </section>
    </div>
  );
}
