import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Scroll story: a pinned 3D object that morphs through four shapes as you scroll.
// Scroll position is eased (damped), so motion glides instead of jumping.
// All text comes from the site's existing copy.
const COUNT = 2600;
const STAGES = [
  { eyebrow: 'Innovation & Intelligence', title: 'Built by Humans.', body: 'Accelerated by AI.' },
  { eyebrow: 'Artificial Intelligence', title: 'Develop innovative artificial intelligence technologies.', body: 'Built on curiosity. Driven by innovation.' },
  { eyebrow: 'Robotics & AI', title: 'Building the Future with Robotics & AI.', body: 'Inspired by the future.' },
];

function shapes(): Float32Array[] {
  const sphere = new Float32Array(COUNT * 3), ring = new Float32Array(COUNT * 3);
  const wave = new Float32Array(COUNT * 3), helix = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    sphere[i3] = 2.4 * s * Math.cos(t); sphere[i3 + 1] = 2.4 * u; sphere[i3 + 2] = 2.4 * s * Math.sin(t);
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2;
    ring[i3] = (2.8 + 0.7 * Math.cos(b)) * Math.cos(a); ring[i3 + 1] = 0.7 * Math.sin(b); ring[i3 + 2] = (2.8 + 0.7 * Math.cos(b)) * Math.sin(a);
    const gx = (Math.random() - 0.5) * 8, gz = (Math.random() - 0.5) * 8;
    wave[i3] = gx; wave[i3 + 1] = Math.sin(gx * 1.1) * Math.cos(gz * 1.1) * 0.9; wave[i3 + 2] = gz;
    // double helix
    const h = (i / COUNT) * 4 * Math.PI * 2 - Math.PI * 4, strand = i % 2 === 0 ? 0 : Math.PI;
    helix[i3] = 1.6 * Math.cos(h + strand) + (Math.random() - 0.5) * 0.12;
    helix[i3 + 1] = (i / COUNT) * 5.6 - 2.8;
    helix[i3 + 2] = 1.6 * Math.sin(h + strand) + (Math.random() - 0.5) * 0.12;
  }
  return [sphere, ring, wave, helix];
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
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = 11;

    const sets = shapes();
    const geo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(sets[0]), 3);
    geo.setAttribute('position', pos);

    // Colour: gold at the bottom, green at the top.
    const colours = new Float32Array(COUNT * 3);
    const gold = new THREE.Color(0xe2b65a), green = new THREE.Color(0x3fbf7a), tmp = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const y = (sets[0][i * 3 + 1] + 2.4) / 4.8;
      tmp.copy(gold).lerp(green, Math.min(1, Math.max(0, y)));
      colours[i * 3] = tmp.r; colours[i * 3 + 1] = tmp.g; colours[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const mat = new THREE.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    const group = new THREE.Group();
    group.add(pts);
    scene.add(group);

    // Lines between nearby dots (share the morphing position buffer).
    const edges: number[] = [];
    const base = sets[0];
    for (let i = 0; i < COUNT && edges.length < 2800; i += 3) {
      for (let t = 0; t < 2; t++) {
        const j = Math.floor(Math.random() * COUNT);
        const dx = base[i * 3] - base[j * 3], dy = base[i * 3 + 1] - base[j * 3 + 1], dz = base[i * 3 + 2] - base[j * 3 + 2];
        if (i !== j && dx * dx + dy * dy + dz * dz < 0.9) edges.push(i, j);
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', pos);
    lineGeo.setIndex(edges);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x9a6a12, transparent: true, opacity: 0.26, depthWrite: false });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    group.add(lines);

    // Glow core
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const cx = c.getContext('2d');
    if (cx) {
      const g = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(185,119,15,0.75)'); g.addColorStop(0.35, 'rgba(63,191,122,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    }
    const glowTex = new THREE.CanvasTexture(c);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    glow.scale.set(3.6, 3.6, 1);
    scene.add(glow);

    // Two orbit rings
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.012, 6, 200), new THREE.MeshBasicMaterial({ color: 0xe2b65a, transparent: true, opacity: 0.6 }));
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.006, 6, 200), new THREE.MeshBasicMaterial({ color: 0x3fbf7a, transparent: true, opacity: 0.35 }));
    ring1.rotation.x = Math.PI / 2.6; ring2.rotation.x = Math.PI / 2.2;
    scene.add(ring1, ring2);

    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    size();
    window.addEventListener('resize', size);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width - 0.5;
      pointer.ty = (e.clientY - r.top) / r.height - 0.5;
    };
    el.addEventListener('pointermove', onMove);

    const targetP = { v: 0 }; // raw scroll progress
    const smooth = { v: 0, scale: 0.6, rot: 0 }; // eased values
    const scrollProgress = () => {
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      return Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
    };
    const onScroll = () => { targetP.v = scrollProgress(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    smooth.v = targetP.v;

    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // damped follow: the object glides toward the scroll position
      const k = 1 - Math.exp(-dt * 6);
      smooth.v += (targetP.v - smooth.v) * k;
      smooth.scale += ((1) - smooth.scale) * (1 - Math.exp(-dt * 3));
      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
      const p = smooth.v;

      // morph through four shapes with smooth easing
      const seg = p * (sets.length - 1);
      const i = Math.min(sets.length - 2, Math.floor(seg));
      const f = seg - i, ease = f * f * f * (f * (f * 6 - 15) + 10);
      const A = sets[i], B = sets[i + 1], P = pos.array as Float32Array;
      for (let j = 0; j < P.length; j++) P[j] = A[j] + (B[j] - A[j]) * ease;
      pos.needsUpdate = true;

      group.rotation.y = p * Math.PI * 1.6 + pointer.x * 0.5 + now * 0.00004;
      group.rotation.x = 0.3 + p * 0.5 + pointer.y * 0.3;
      group.scale.setScalar(0.6 + 0.4 * smooth.scale + 0.05 * Math.sin(now * 0.0015));
      ring1.rotation.z = p * Math.PI * 2 + now * 0.0002;
      ring2.rotation.z = -p * Math.PI * 1.4;
      mat.opacity = 0.75 + 0.2 * Math.sin(now * 0.002);
      glow.material.opacity = 0.5 + 0.2 * Math.sin(now * 0.0025);

      // stage text eases in and out with its distance from the scroll position
      stageEls.current.forEach((s, n) => {
        const center = (n + 0.5) / STAGES.length;
        const d = (p - center) * STAGES.length;
        const a = Math.max(0, 1 - Math.abs(d) * 1.3);
        s.style.opacity = a.toFixed(3);
        s.style.transform = `translate3d(${(Math.abs(d) * 26).toFixed(1)}px, ${(-d * 36).toFixed(1)}px, 0) scale(${(0.96 + 0.04 * a).toFixed(3)})`;
        s.style.filter = `blur(${(Math.abs(d) * 3).toFixed(2)}px)`;
      });
      const active = Math.min(STAGES.length - 1, Math.floor(p * STAGES.length));
      el.querySelectorAll<HTMLElement>('.ss-rail i').forEach((dot, n) => {
        dot.style.background = n === active ? '#e2b65a' : 'rgba(13,15,21,.25)';
        dot.style.transform = n === active ? 'scale(1.6)' : 'scale(1)';
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(draw);
    };
    const start = (ev?: Event) => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(draw); }
      void ev;
    };
    document.addEventListener('visibilitychange', start);
    start();

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', size);
      el.removeEventListener('pointermove', onMove);
      geo.dispose(); mat.dispose(); lineGeo.dispose(); lineMat.dispose(); glowTex.dispose();
      ring1.geometry.dispose(); ring2.geometry.dispose();
      renderer.dispose();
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
