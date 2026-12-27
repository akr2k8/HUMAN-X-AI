import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Premium 3D art for guide cards 13-20. Each card is a small live scene with studio lighting.
// Draws only while on screen, static for reduced motion, and shows nothing if WebGL is missing.
type Anim = (t: number) => void;
type Build = (scene: THREE.Scene) => Anim;

const GOLD = 0xe0a21f, GREEN = 0x1f9e4a, STEEL = 0xc4cad4, DARK = 0x12161d;
const metal = (color: number, rough = 0.25) => new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: rough });
const glass = (color: number) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.55 });
const glowMat = (color: number) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 });

// 13 Careers in Robotics: a precision robot arm
const arm: Build = (s) => {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 64), metal(DARK, 0.35)); base.position.y = -1.9; s.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 16, 96), glowMat(GOLD)); ring.rotation.x = Math.PI / 2; ring.position.y = -1.72; s.add(ring);
  const j1 = new THREE.Group(); j1.position.y = -1.7; s.add(j1);
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.3, 48), metal(STEEL)); seg1.position.y = 1.15; j1.add(seg1);
  const j2 = new THREE.Group(); j2.position.y = 2.3; j1.add(j2);
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.9, 48), metal(STEEL)); seg2.position.y = 0.95; j2.add(seg2);
  const j3 = new THREE.Group(); j3.position.y = 1.9; j2.add(j3);
  const claw = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.22), metal(GOLD, 0.3)); claw.position.set(0.28, 0.1, 0); j3.add(claw);
  [j1, j2, j3].forEach((j) => j.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 40, 40), metal(DARK, 0.3))));
  return (t) => { j1.rotation.y = Math.sin(t * 0.6) * 0.9; j2.rotation.z = -0.3 + Math.sin(t * 0.8) * 0.5; j3.rotation.z = Math.sin(t * 0.9 + 1) * 0.6; };
};

// 14 Careers in AI: a glowing network of nodes
const network: Build = (s) => {
  const g = new THREE.Group(); s.add(g);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 28; i++) { const u = Math.random() * 2 - 1, a = i * 2.4; const r = Math.sqrt(1 - u * u); pts.push(new THREE.Vector3(Math.cos(a) * r * 2.2, u * 2.2, Math.sin(a) * r * 2.2)); }
  const nodeM = glowMat(GOLD);
  pts.forEach((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 24), nodeM); m.position.copy(p); g.add(m); });
  const seg: number[] = [];
  pts.forEach((a, i) => pts.forEach((b, j) => { if (j > i && a.distanceTo(b) < 1.7) seg.push(a.x, a.y, a.z, b.x, b.y, b.z); }));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7 })));
  return (t) => { g.rotation.y = t * 0.25; g.rotation.x = 0.3; };
};

function bubbleShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 });
}

// 15 AI Assistant: two chat bubbles, one glass, one gold, with typing dots
const assistant: Build = (s) => {
  const a = new THREE.Group(); a.position.set(-0.45, 0.75, 0); s.add(a);
  a.add(new THREE.Mesh(bubbleShape(2.7, 1.15, 0.35), glass(0xdfe7f2)));
  const dots: THREE.Mesh[] = [];
  [-0.7, 0, 0.7].forEach((x) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 24), glowMat(GOLD)); d.position.set(x, 0, 0.2); a.add(d); dots.push(d); });
  const b = new THREE.Group(); b.position.set(0.7, -0.85, 0); s.add(b);
  b.add(new THREE.Mesh(bubbleShape(2.2, 0.95, 0.3), metal(GOLD, 0.2)));
  return (t) => { dots.forEach((d, i) => { d.position.y = Math.sin(t * 5 - i * 0.8) * 0.12; }); a.rotation.y = Math.sin(t * 0.5) * 0.12; b.rotation.y = Math.sin(t * 0.5 + 2) * 0.12; };
};

// 16 AI in Schools: a stack of premium books with a holographic frame
const books: Build = (s) => {
  const g = new THREE.Group(); s.add(g);
  const cols = [GREEN, GOLD, 0x2b3445, STEEL];
  [[2.4, 0.42, 1.6], [2.2, 0.36, 1.5], [2.0, 0.34, 1.4], [2.3, 0.3, 1.55]].forEach(([w, h, d], i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i === 1 ? metal(GOLD, 0.25) : glass(cols[i] as number));
    m.position.set(i % 2 ? 0.25 : -0.2, -1.2 + i * 0.5, 0); m.rotation.y = (i - 1.5) * 0.08; g.add(m);
  });
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 3.4, 0.2)), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5 }));
  frame.position.z = -1.2; s.add(frame);
  return (t) => { g.rotation.y = Math.sin(t * 0.4) * 0.35; frame.rotation.y = t * 0.15; };
};

// 17 AI in Healthcare: a glass capsule with a green orbit ring
const healthcare: Build = (s) => {
  const cap = new THREE.Group(); s.add(cap);
  const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.4, 24, 48), metal(GOLD, 0.2)); top.position.y = 0.4; cap.add(top);
  const bottom = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.4, 24, 48), glass(0xf1f5fa)); bottom.position.y = -1.0; cap.add(bottom);
  cap.rotation.z = 0.7;
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.03, 16, 128), glowMat(GREEN)); orbit.rotation.x = 1.2; s.add(orbit);
  return (t) => { cap.rotation.y = t * 0.4; orbit.rotation.z = t * 0.3; };
};

// 18 Common Myths: a gold wireframe with a solid core
const myths: Build = (s) => {
  const g = new THREE.Group(); s.add(g);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), metal(DARK, 0.35)); g.add(core);
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.7, 0)), new THREE.LineBasicMaterial({ color: GOLD }));
  g.add(wire);
  return (t) => { g.rotation.y = t * 0.3; g.rotation.x = t * 0.15; };
};

// 19 AI Ethics: a balance scale
const ethics: Build = (s) => {
  const g = new THREE.Group(); s.add(g);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.2, 64), metal(DARK, 0.35)); base.position.y = -2.0; g.add(base);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 24), metal(GOLD, 0.25)); pillar.position.y = -0.1; g.add(pillar);
  const beamG = new THREE.Group(); beamG.position.y = 1.7; g.add(beamG);
  beamG.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 0.07), metal(GOLD, 0.25)));
  const pans: THREE.Group[] = [];
  [-1.5, 1.5].forEach((x) => {
    const pg = new THREE.Group(); pg.position.x = x; beamG.add(pg);
    pg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 12), metal(STEEL)));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 48), metal(x > 0 ? GREEN : STEEL, 0.3)); plate.position.y = -1.0; pg.add(plate);
    pans.push(pg);
  });
  return (t) => { beamG.rotation.z = Math.sin(t * 0.8) * 0.12; pans.forEach((p, i) => { p.rotation.z = -beamG.rotation.z; p.position.y = i ? 0 : 0; }); };
};

// 20 Safety Rules: layered gold rings around a green core
const safety: Build = (s) => {
  const g = new THREE.Group(); s.add(g);
  const rings: THREE.Mesh[] = [];
  [[0, 0], [1.1, 0.8], [0.6, -0.9]].forEach(([rx, rz], i) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.7 - i * 0.2, 0.06, 20, 128), metal(GOLD, 0.2));
    r.rotation.set(rx as number, 0, rz as number); g.add(r); rings.push(r);
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), glass(GREEN)); g.add(core);
  return (t) => { rings.forEach((r, i) => { r.rotation.y = t * (0.3 + i * 0.15); }); core.rotation.y = t * 0.5; };
};

const BUILDERS: Record<number, Build> = { 13: arm, 14: network, 15: assistant, 16: books, 17: healthcare, 18: myths, 19: ethics, 20: safety };

export default function CardArt({ num }: { num: number }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    const build = BUILDERS[num];
    if (!el || !build) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 4, 5); scene.add(key);
    const rim = new THREE.PointLight(GOLD, 8, 20); rim.position.set(-3, 2, 3); scene.add(rim);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.z = 8.2;

    const animate = build(scene);
    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let raf = 0;
    let visible = false;
    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      animate((now - start) / 1000);
      renderer.render(scene, camera);
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }, { threshold: 0 });
    io.observe(el);
    if (reduce) { animate(0); renderer.render(scene, camera); }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [num]);

  return <div ref={host} className="gh-art3d" aria-hidden="true" />;
}
