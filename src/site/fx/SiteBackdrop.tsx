import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Full-page 3D background: a particle cloud that morphs between shapes as you scroll.
// Sits behind the content, ignores the pointer, pauses when the tab is hidden,
// and is a still frame for reduced-motion users. If WebGL is missing, it renders nothing.
const COUNT = 2600;

// Soft round glow sprite, so each point is a light, not a square.
function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.7)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}

function shapes(): Float32Array[] {
  const sphere = new Float32Array(COUNT * 3);
  const ring = new Float32Array(COUNT * 3);
  const plane = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const R = 2.6;
    sphere[i3] = R * s * Math.cos(t); sphere[i3 + 1] = R * u; sphere[i3 + 2] = R * s * Math.sin(t);
    const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2;
    ring[i3] = (3 + 0.8 * Math.cos(b)) * Math.cos(a); ring[i3 + 1] = 0.8 * Math.sin(b); ring[i3 + 2] = (3 + 0.8 * Math.cos(b)) * Math.sin(a);
    const gx = (Math.random() - 0.5) * 9, gz = (Math.random() - 0.5) * 9;
    plane[i3] = gx; plane[i3 + 1] = Math.sin(gx * 1.2) * Math.cos(gz * 1.2) * 0.6; plane[i3 + 2] = gz;
  }
  return [sphere, ring, plane];
}

export default function SiteBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 9;

    const shapeSets = shapes();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shapeSets[0]), 3));
    const sprite = glowTexture();
    const material = new THREE.PointsMaterial({
      size: 0.16, map: sprite, color: 0x1f9e4a, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const gold = new THREE.Color(0xe2b65a);
    const green = new THREE.Color(0x1f9e4a);
    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => { pointer.x = e.clientX / window.innerWidth - 0.5; pointer.y = e.clientY / window.innerHeight - 0.5; };
    window.addEventListener('pointermove', onMove, { passive: true });

    const size = () => {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = w < 640 ? 12 : 9;
      draw(performance.now());
    };

    const scrollProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };

    const draw = (now: number) => {
      const p = scrollProgress();
      const seg = p * (shapeSets.length - 1);
      const i = Math.min(shapeSets.length - 2, Math.floor(seg));
      const k = seg - i;
      const ease = k * k * (3 - 2 * k);
      const A = shapeSets[i], B = shapeSets[i + 1], P = geometry.attributes.position.array as Float32Array;
      for (let j = 0; j < P.length; j++) P[j] = A[j] + (B[j] - A[j]) * ease;
      geometry.attributes.position.needsUpdate = true;
      points.rotation.y = (reduce ? 0 : now * 0.00006) + p * Math.PI * 1.2 + pointer.x * 0.4;
      points.rotation.x = p * 0.6 + pointer.y * 0.25;
      material.color.copy(green).lerp(gold, Math.sin(p * Math.PI));
      renderer.render(scene, camera);
    };

    let raf = 0;
    const loop = (now: number) => { draw(now); raf = requestAnimationFrame(loop); };
    const start = () => { cancelAnimationFrame(raf); if (!reduce && !document.hidden) raf = requestAnimationFrame(loop); };
    // Fade the backdrop back while the hero is in view, so the hero copy stays clear.
    const fade = () => {
      const f = Math.min(1, window.scrollY / (window.innerHeight * 0.7));
      canvas.style.opacity = String(0.25 + 0.6 * f);
    };
    const onScroll = () => { fade(); if (reduce) draw(performance.now()); };
    fade();

    size();
    window.addEventListener('resize', size);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', start);
    start();

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', size);
      geometry.dispose(); material.dispose(); sprite.dispose(); renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="site-backdrop" aria-hidden="true" />;
}
