import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// About page 3D scene: three tilted rings of glowing points that turn slowly and follow the pointer.
// Pauses when off screen, renders once for reduced motion, and falls back to nothing if WebGL is missing.
export default function AboutScene() {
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
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 10;

    const group = new THREE.Group();
    scene.add(group);

    const gold = new THREE.Color(0xe0a21f);
    const green = new THREE.Color(0x1f9e4a);
    const RINGS = 3;
    const PER = 700;
    const geoms: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    for (let k = 0; k < RINGS; k++) {
      const radius = 1.9 + k * 0.8;
      const pos = new Float32Array(PER * 3);
      const col = new Float32Array(PER * 3);
      const c = k % 2 ? green : gold;
      for (let i = 0; i < PER; i++) {
        const t = (i / PER) * Math.PI * 2;
        const wob = 1 + Math.sin(t * 5 + k) * 0.03;
        pos[i * 3] = Math.cos(t) * radius * wob;
        pos[i * 3 + 1] = Math.sin(t) * radius * wob;
        pos[i * 3 + 2] = 0;
        const f = 0.6 + 0.4 * Math.sin(t * 3 + k);
        col[i * 3] = c.r * f; col[i * 3 + 1] = c.g * f; col[i * 3 + 2] = c.b * f;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 1, blending: THREE.NormalBlending, depthWrite: false });
      const ring = new THREE.Points(g, m);
      ring.rotation.set(k * 0.9 + 0.3, k * 0.6, k * 0.35);
      group.add(ring);
      geoms.push(g); mats.push(m);

      // A thin line along the same ring so the shape reads clearly
      const lg = new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 181 }, (_, i) => new THREE.Vector3(Math.cos((i / 180) * Math.PI * 2) * radius, Math.sin((i / 180) * Math.PI * 2) * radius, 0))
      );
      const lm = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.6 });
      const line = new THREE.Line(lg, lm);
      line.rotation.copy(ring.rotation);
      group.add(line);
      geoms.push(lg); mats.push(lm);
    }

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

    let pointerX = 0, pointerY = 0, tx = 0, ty = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
    };
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !reduce) loop(); }, { threshold: 0 });
    io.observe(el);

    const start = performance.now();
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      pointerX += (tx - pointerX) * 0.05;
      pointerY += (ty - pointerY) * 0.05;
      group.rotation.y = pointerX + (reduce ? 0 : t * 0.12);
      group.rotation.x = pointerY * 0.6;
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

  return <div ref={host} className="about-scene" aria-hidden="true" />;
}
