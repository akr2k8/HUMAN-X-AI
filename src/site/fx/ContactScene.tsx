import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Contact page 3D scene: a sphere of dots that tilts toward the pointer and breathes slowly.
// Pauses off screen, renders once for reduced motion, and shows nothing if WebGL is missing.
export default function ContactScene() {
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

    // Fibonacci sphere: evenly spread dots
    const N = 2600;
    const R = 2.6;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const gold = new THREE.Color(0xe0a21f);
    const green = new THREE.Color(0x1f9e4a);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      pos[i * 3] = Math.cos(th) * r * R;
      pos[i * 3 + 1] = y * R;
      pos[i * 3 + 2] = Math.sin(th) * r * R;
      const c = gold.clone().lerp(green, (y + 1) / 2);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.065, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    const points = new THREE.Points(geo, mat);

    // Thin outer ring around the sphere
    const ringGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 221 }, (_, i) => new THREE.Vector3(Math.cos((i / 220) * Math.PI * 2) * (R + 0.9), 0, Math.sin((i / 220) * Math.PI * 2) * (R + 0.9)))
    );
    const ringMat = new THREE.LineBasicMaterial({ color: gold, transparent: true, opacity: 0.55 });
    const ring = new THREE.Line(ringGeo, ringMat);
    ring.rotation.x = 0.35;

    const group = new THREE.Group();
    group.add(points, ring);
    scene.add(group);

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
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.8;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.5;
    };
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      group.rotation.y = px + (reduce ? 0 : t * 0.1);
      group.rotation.x = py;
      const s = reduce ? 1 : 1 + Math.sin(t * 1.2) * 0.03;
      group.scale.setScalar(s);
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
      geo.dispose(); mat.dispose(); ringGeo.dispose(); ringMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="contact-scene" aria-hidden="true" />;
}
