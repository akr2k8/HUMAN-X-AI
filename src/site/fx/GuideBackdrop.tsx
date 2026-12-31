import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Full-page backdrop for the guide pages: soft glowing dots, two slowly turning DNA-style helices
// (after the reference art), and a drifting particle field. Dots are round and glowing, not squares.
// The helices sink slightly as you scroll. Pauses in hidden tabs, still for reduced motion,
// hidden if WebGL is missing.
const GOLD = new THREE.Color(0xff6b00);
const CYAN = new THREE.Color(0xffb36b);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.8)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.15)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function GuideBackdrop() {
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.z = 18;
    const tex = glowTexture();
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    // One double helix: two strands of glowing dots plus rungs. Two copies are placed left and right.
    const helix = new THREE.Group();
    const L = 46, R = 1.6, TURNS = 4.2, N = 520;
    [0, Math.PI].forEach((phase) => {
      const arr = new Float32Array(N * 3), col = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2 * TURNS + phase;
        arr[i * 3] = Math.cos(t) * R;
        arr[i * 3 + 1] = (i / N) * L - L / 2;
        arr[i * 3 + 2] = Math.sin(t) * R;
        const c = i % 2 ? GOLD : CYAN;
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({ size: 0.34, map: tex, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
      helix.add(new THREE.Points(g, m));
      geos.push(g); mats.push(m);
    });
    const rung: number[] = [];
    for (let i = 0; i < 70; i++) {
      const t = (i / 70) * Math.PI * 2 * TURNS;
      const y = (i / 70) * L - L / 2;
      rung.push(Math.cos(t) * R, y, Math.sin(t) * R, Math.cos(t + Math.PI) * R, y, Math.sin(t + Math.PI) * R);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rung, 3));
    const rm = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    helix.add(new THREE.LineSegments(rg, rm));
    geos.push(rg); mats.push(rm);

    const helixA = helix.clone(true);
    const helixB = helix.clone(true);
    helixB.rotation.z = -0.1;
    helixA.rotation.z = 0.12;
    scene.add(helixA, helixB);

    // Drifting particle field
    const P = 1400;
    const pp = new Float32Array(P * 3), pc = new Float32Array(P * 3);
    for (let i = 0; i < P; i++) {
      pp[i * 3] = (Math.random() - 0.5) * 60;
      pp[i * 3 + 1] = (Math.random() - 0.5) * 60;
      pp[i * 3 + 2] = (Math.random() - 0.5) * 30 - 6;
      const c = Math.random() < 0.7 ? CYAN : GOLD;
      pc[i * 3] = c.r; pc[i * 3 + 1] = c.g; pc[i * 3 + 2] = c.b;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    const pm = new THREE.PointsMaterial({ size: 0.12, map: tex, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const field = new THREE.Points(pg, pm);
    scene.add(field);
    geos.push(pg); mats.push(pm);

    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Helices sit near the left and right screen edges
      const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
      helixA.position.x = -halfW * 0.78;
      helixB.position.x = halfW * 0.78;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let px = 0, py = 0, tx = 0, ty = 0;
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.8;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.5;
    };
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });

    const draw = (t: number) => {
      px += (tx - px) * 0.04;
      py += (ty - py) * 0.04;
      const scroll = window.scrollY || 0;
      const sink = (scroll * 0.012) % L;
      helixA.rotation.y = t * 0.22;
      helixB.rotation.y = t * 0.22 + Math.PI;
      helixA.position.y = -sink + (reduce ? 0 : Math.sin(t * 0.3) * 0.4);
      helixB.position.y = -sink * 0.6 - 2;
      field.rotation.y = t * 0.02;
      field.position.y = -scroll * 0.004;
      camera.position.x = px * 1.2;
      camera.position.y = -py * 1.2 - scroll * 0.002;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      raf = 0;
      if (document.hidden) return;
      draw((now - start) / 1000);
      raf = requestAnimationFrame(frame);
    };
    const onScroll = () => { if (reduce) draw(0); };
    window.addEventListener('scroll', onScroll, { passive: true });
    if (reduce) draw(0);
    else raf = requestAnimationFrame(frame);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      ro.disconnect();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      tex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="guide-backdrop" aria-hidden="true" />;
}
