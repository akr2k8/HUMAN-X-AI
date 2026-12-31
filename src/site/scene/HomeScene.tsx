import { useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildShapes, SHAPE_COUNT } from './homeShapes';

gsap.registerPlugin(ScrollTrigger);

// Fixed 3D layer behind the homepage. It never takes pointer events, so the
// page content above it works as before. Scroll drives a camera path and a
// particle morph (one shape per section). Reduced motion gets a still frame
// that redraws on scroll.

const COUNT = 1400;
const HOTSPOTS = [
  new THREE.Vector3(2.6, 1.2, 0.4),
  new THREE.Vector3(-2.4, -0.8, 1.2),
  new THREE.Vector3(0.4, -2.2, -1.6),
];

// Camera path: four stops, one per section.
const PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.6, 9),
  new THREE.Vector3(5.5, 1.4, 5.5),
  new THREE.Vector3(-4.5, -1.2, 4.5),
  new THREE.Vector3(0.5, 0.2, 9.5),
], false, 'catmullrom', 0.5);

// Shared state, written by scroll and read every frame. Refs, not React state,
// so scrolling never re-renders React.
type Shared = { progress: MutableRefObject<number>; section: MutableRefObject<number>; reduce: boolean; count: number };

const backdropVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const backdropFrag = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  void main() {
    vec2 p = vUv * 3.0 + vec2(uTime * 0.03, -uTime * 0.02) + uPointer * 0.3;
    float n = noise(p) * 0.6 + noise(p * 2.3 - uTime * 0.05) * 0.4;
    float glow = smoothstep(0.55, 0.9, n) * 0.22 * (1.0 - vUv.y * 0.6);
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.0) * glow, glow);
  }
`;

function Backdrop({ reduce }: { reduce: boolean }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPointer: { value: new THREE.Vector2() } }), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [pointer, reduce]);

  useFrame((_, delta) => {
    if (!reduce) uniforms.uTime.value += delta;
    uniforms.uPointer.value.lerp(pointer, 0.05);
  });

  return (
    <mesh position={[0, 0, -7]} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[60, 40]} />
      <shaderMaterial
        vertexShader={backdropVert}
        fragmentShader={backdropFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function Particles({ shared }: { shared: Shared }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const COUNT = shared.count;
  const shapes = useMemo(() => buildShapes(COUNT), [COUNT]);
  const morph = useRef({ value: 0 });
  const lastSection = useRef(-1);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;

    // When the scroll section changes, ease the morph to the new shape.
    if (shared.section.current !== lastSection.current) {
      lastSection.current = shared.section.current;
      gsap.to(morph.current, {
        value: shared.section.current,
        duration: shared.reduce ? 0 : 1.4,
        ease: 'power2.inOut',
        overwrite: true,
      });
    }

    const v = morph.current.value;
    const a = Math.min(SHAPE_COUNT - 1, Math.floor(v));
    const b = Math.min(SHAPE_COUNT - 1, a + 1);
    const t = v - a;
    const sa = shapes[a];
    const sb = shapes[b];
    const time = shared.reduce ? 0 : state.clock.elapsedTime;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      dummy.position.set(
        sa[i3] + (sb[i3] - sa[i3]) * t,
        sa[i3 + 1] + (sb[i3 + 1] - sa[i3 + 1]) * t,
        sa[i3 + 2] + (sb[i3 + 2] - sa[i3 + 2]) * t,
      );
      dummy.rotation.set(0, time * 0.05 + i * 0.0007, 0);
      dummy.scale.setScalar(0.035 + (i % 5) * 0.004);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.rotation.y = (shared.reduce ? 0 : time * 0.04) + shared.progress.current * Math.PI * 1.2;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#FF8C24" transparent opacity={0.4} toneMapped={false} />
    </instancedMesh>
  );
}

function Hotspots({ reduce }: { reduce: boolean }) {
  const { camera, gl } = useThree();
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const ndc = useMemo(() => new THREE.Vector2(9, 9), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const scale = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl, ndc, reduce]);

  // Hover is found by raycasting from the pointer, since the canvas ignores
  // pointer events and the page content sits above it.
  useFrame(() => {
    const meshes = refs.current.filter(Boolean) as THREE.Mesh[];
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(meshes, false);
    const hot = hits.length ? meshes.indexOf(hits[0].object as THREE.Mesh) : -1;
    meshes.forEach((m, i) => {
      const k = i === hot ? 1.8 : 1;
      scale.set(k, k, k);
      m.scale.lerp(scale, reduce ? 1 : 0.15);
    });
  });

  return (
    <>
      {HOTSPOTS.map((p, i) => (
        <mesh key={i} position={p} ref={(el) => { refs.current[i] = el; }}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color="#FF8C24" toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Rig({ shared }: { shared: Shared }) {
  const { camera } = useThree();
  const pointer = useMemo(() => new THREE.Vector2(), []);
  const pointerEased = useMemo(() => new THREE.Vector2(), []);
  const eased = useRef(0);
  const target = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (shared.reduce) return;
    const onMove = (e: PointerEvent) => {
      pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [pointer, shared.reduce]);

  useFrame(() => {
    // Damped lerps for both the scroll path and the pointer offset.
    eased.current = shared.reduce ? shared.progress.current : eased.current + (shared.progress.current - eased.current) * 0.08;
    pointerEased.lerp(pointer, 0.06);
    PATH.getPointAt(Math.min(0.999, Math.max(0, eased.current)), target);
    camera.position.set(target.x + pointerEased.x * 0.8, target.y - pointerEased.y * 0.5, target.z);
    camera.lookAt(0, 0, 0);
  });

  return null;
}

// Redraws on scroll when animation is off (reduced motion uses frameloop "demand").
function ScrollRedraw() {
  const { invalidate } = useThree();
  useEffect(() => {
    const onScroll = () => invalidate();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [invalidate]);
  return null;
}

function webglSupported(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function HomeScene() {
  const [reduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ok] = useState(webglSupported);
  const [dpr, setDpr] = useState<[number, number]>([1, 2]);
  const [count] = useState(() => (window.innerWidth < 768 ? 600 : COUNT));
  const [paused, setPaused] = useState(false);
  const shared = useMemo<Shared>(() => ({ progress: { current: 0 }, section: { current: 0 }, reduce, count }), [reduce, count]);

  // Stop rendering while the tab is hidden.
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Scroll progress across the whole page drives the camera and the morph.
  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: reduce ? false : 1,
      onUpdate: (self) => {
        shared.progress.current = self.progress;
        shared.section.current = Math.min(SHAPE_COUNT - 1, Math.floor(self.progress * SHAPE_COUNT));
      },
    });
    return () => trigger.kill();
  }, [reduce, shared]);

  if (!ok) return null;

  return (
    <div className="home-scene" aria-hidden="true">
      <Canvas
        dpr={dpr}
        frameloop={reduce || paused ? 'demand' : 'always'}
        camera={{ position: [0, 0.6, 9], fov: 55, near: 0.1, far: 100 }}
        gl={{ alpha: false, antialias: false, powerPreference: 'low-power' }}
        style={{ pointerEvents: 'none' }}
      >
        <color attach="background" args={['#050507']} />
        <PerformanceMonitor onDecline={() => setDpr([1, 1])} onIncline={() => setDpr([1, 2])}>
          <AdaptiveDpr pixelated={false} />
          <Backdrop reduce={reduce} />
          <Particles shared={shared} />
          <Hotspots reduce={reduce} />
          <Rig shared={shared} />
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.45} luminanceThreshold={0.3} luminanceSmoothing={0.3} mipmapBlur />
            <Vignette offset={0.25} darkness={0.7} />
          </EffectComposer>
        </PerformanceMonitor>
        {reduce && <ScrollRedraw />}
      </Canvas>
    </div>
  );
}
