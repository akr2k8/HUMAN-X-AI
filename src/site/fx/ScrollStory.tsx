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
    // Gold-to-green colour by height, so the object reads as lit from within.
    const colours = new Float32Array(COUNT * 3);
    const gold = new THREE.Color(0xe2b65a), green = new THREE.Color(0x3fbf7a), tmp = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const y = (sets[0][i * 3 + 1] + 2.4) / 4.8;
      tmp.copy(gold).lerp(green, y);
      colours[i * 3] = tmp.r; colours[i * 3 + 1] = tmp.g; colours[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const mat = new THREE.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);

    // Connecting lines between nearby dots (share the same position buffer, so they move with the morph).
    const edges: number[] = [];
    const base = sets[0];
    for (let i = 0; i < COUNT && edges.length < 2400; i += 3) {
      for (let t = 0; t < 2; t++) {
        const j = Math.floor(Math.random() * COUNT);
        const dx = base[i * 3] - base[j * 3], dy = base[i * 3 + 1] - base[j * 3 + 1], dz = base[i * 3 + 2] - base[j * 3 + 2];
        if (i !== j && dx * dx + dy * dy + dz * dz < 0.9) edges.push(i, j);
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', geo.getAttribute('position'));
    lineGeo.setIndex(edges);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x9a6a12, transparent: true, opacity: 0.28, depthWrite: false });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    // Soft glow core at the centre.
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const cx = c.getContext('2d');
    if (cx) {
      const g = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(185,119,15,0.75)'); g.addColorStop(0.35, 'rgba(63,191,122,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.6 }));
    glow.scale.set(3.4, 3.4, 1);
    scene.add(glow);

    // Thin gold orbit ring that turns with the scroll.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.01, 6, 180), new THREE.MeshBasicMaterial({ color: 0xe2b65a, transparent: true, opacity: 0.55 }));
    ring.rotation.x = Math.PI / 2.6;
    scene.add(ring);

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
      lines.rotation.copy(pts.rotation);
      ring.rotation.z = p * Math.PI * 2;
      ring.rotation.y = p * 0.8;
      // stage visibility: stage s is visible while p is in its third
      stageEls.current.forEach((s, n) => {
        const center = (n + 0.5) / STAGES.length;
        const d = Math.abs(p - center) * STAGES.length;
        s.style.opacity = String(Math.max(0, 1 - d * 1.4));
        s.style.transform = `translateY(${((p - center) * -40).toFixed(1)}px)`;
      });
      // progress rail: highlight the active stage
      const active = Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
      el.querySelectorAll<HTMLElement>('.ss-rail i').forEach((dot, n) => {
        dot.style.background = n === active ? '#e2b65a' : 'rgba(13,15,21,.25)';
        dot.style.transform = n === active ? 'scale(1.6)' : 'scale(1)';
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
      geo.dispose(); mat.dispose(); lineGeo.dispose(); lineMat.dispose(); renderer.dispose();
    };
  }, []);

  return (
    <section className="ss" ref={wrap} aria-label="Our story">
      <div className="ss-stick">
        <canvas ref={canvas} className="ss-canvas" aria-hidden="true" />
        <div className="ss-rail" aria-hidden="true">{STAGES.map((_, n) => <i key={n} />)}</div>
        <div className="ss-stages">
          {STAGES.map((s, n) => (
            <div key={n} className="ss-stage" ref={(e) => { if (e) stageEls.current[n] = e; }}>
              <span className="ss-num" aria-hidden="true">0{n + 1}</span>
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
