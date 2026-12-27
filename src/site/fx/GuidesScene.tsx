import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Guides hub hero: a slow-turning gold and green orbit of rings and glowing points.
// Pauses off screen, static for reduced motion, hidden if WebGL is missing.
export default function GuidesScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 11;
    const group = new THREE.Group();
    scene.add(group);

    const gold = new THREE.Color(0xe0a21f);
    const green = new THREE.Color(0x1f9e4a);
    const geoms: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    // Three rings of glowing points
    for (let k = 0; k < 3; k++) {
      const radius = 2.4 + k * 0.7;
      const N = 900;
      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      const c = k === 1 ? green : gold;
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        pos[i * 3] = Math.cos(t) * radius;
        pos[i * 3 + 1] = Math.sin(t) * radius;
        const f = 0.6 + 0.4 * Math.sin(t * 4 + k);
        col[i * 3] = c.r * f; col[i * 3 + 1] = c.g * f; col[i * 3 + 2] = c.b * f;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 1, depthWrite: false });
      const ring = new THREE.Points(g, m);
      ring.rotation.set(k * 0.8 + 0.25, k * 0.55, k * 0.3);
      group.add(ring);
      geoms.push(g); mats.push(m);
    }

    // Soft outer halo of scattered dots
    const H = 1400;
    const hp = new Float32Array(H * 3);
    for (let i = 0; i < H; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = 4.4 + Math.random() * 1.2;
      const s = Math.sqrt(1 - u * u);
      hp[i * 3] = Math.cos(a) * s * r; hp[i * 3 + 1] = u * r; hp[i * 3 + 2] = Math.sin(a) * s * r;
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    const hm = new THREE.PointsMaterial({ size: 0.03, color: gold, transparent: true, opacity: 0.5, depthWrite: false });
    group.add(new THREE.Points(hg, hm));
    geoms.push(hg); mats.push(hm);

    const size = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 1 ? 15 : 11;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let px = 0, py = 0, tx = 0, ty = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
    };
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      group.rotation.y = px + (reduce ? 0 : t * 0.14);
      group.rotation.x = py * 0.6;
      renderer.render(scene, camera);
    };
    const loop = () => {
      if (raf) return;
      const step = (now: number) => {
        raf = 0;
        if (!visible) return;
        draw(now);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !reduce) loop(); }, { threshold: 0 });
    io.observe(el);

    if (reduce) draw(performance.now());
    else loop();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      ro.disconnect();
      io.disconnect();
      geoms.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="gh-scene" aria-hidden="true" />;
}
