import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Scroll story (inspired by reference video 2): a pinned 3D particle object that changes shape
// as you scroll, with three text stages. All text is taken from the site's existing copy.
const COUNT = 2200;
const STAGES = [
  { eyebrow: 'Innovation & Intelligence', title: 'Built by Humans.', body: 'Accelerated by AI.' },
  { eyebrow: 'Artificial Intelligence', title: 'Develop innovative artificial intelligence technologies.', body: 'Built on curiosity. Driven by innovation.' },
  { eyebrow: 'Robotics & AI', title: 'Building the Future with Robotics & AI.', body: 'Inspired by the future.' },
];

function shapes(): Float32Array[] {
  const sphere = new Float32Array(COUNT * 3), ring = new Float32Array(COUNT * 3), wave = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    sphere[i3] = 2.4 * s * Math.cos(t); sphere[i3 + 1] = 2.4 * u; sphere[i3 + 2] = 2.4 * s * Math.sin(t);
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2;
    ring[i3] = (2.8 + 0.7 * Math.cos(b)) * Math.cos(a); ring[i3 + 1] = 0.7 * Math.sin(b); ring[i3 + 2] = (2.8 + 0.7 * Math.cos(b)) * Math.sin(a);
    const gx = (Math.random() - 0.5) * 8, gz = (Math.random() - 0.5) * 8;
    wave[i3] = gx; wave[i3 + 1] = Math.sin(gx * 1.1) * Math.cos(gz * 1.1) * 0.9; wave[i3 + 2] = gz;
  }
  return [sphere, ring, wave];
}

export default function ScrollStory() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stageEls = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = wrap.current, cv = canvas.current;
    if (!el || !cv || reduce) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'low-power' }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = 9;
    const sets = shapes();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sets[0]), 3));
    const mat = new THREE.PointsMaterial({ size: 0.06, color: 0xb9770f, transparent: true, opacity: 0.9, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);

    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    size();
    window.addEventListener('resize', size);

    let raf = 0;
    const draw = () => {
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      // morph between shapes
      const seg = p * (sets.length - 1);
      const i = Math.min(sets.length - 2, Math.floor(seg));
      const k = seg - i, ease = k * k * (3 - 2 * k);
      const A = sets[i], B = sets[i + 1], P = geo.attributes.position.array as Float32Array;
      for (let j = 0; j < P.length; j++) P[j] = A[j] + (B[j] - A[j]) * ease;
      geo.attributes.position.needsUpdate = true;
      pts.rotation.y = p * Math.PI * 1.4;
      pts.rotation.x = 0.3 + p * 0.4;
      // stage visibility: stage s is visible while p is in its third
      stageEls.current.forEach((s, n) => {
        const center = (n + 0.5) / STAGES.length;
        const d = Math.abs(p - center) * STAGES.length;
        s.style.opacity = String(Math.max(0, 1 - d * 1.4));
        s.style.transform = `translateY(${((p - center) * -40).toFixed(1)}px)`;
      });
      renderer.render(scene, camera);
      raf = requestAnimationFrame(draw);
    };
    const start = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('resize', size);
      geo.dispose(); mat.dispose(); renderer.dispose();
    };
  }, []);

  return (
    <section className="ss" ref={wrap} aria-label="Our story">
      <div className="ss-stick">
        <canvas ref={canvas} className="ss-canvas" aria-hidden="true" />
        <div className="ss-stages">
          {STAGES.map((s, n) => (
            <div key={n} className="ss-stage" ref={(e) => { if (e) stageEls.current[n] = e; }}>
              <p className="ss-eyebrow">{s.eyebrow}</p>
              <h2>{s.title}</h2>
              <p className="ss-body">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
