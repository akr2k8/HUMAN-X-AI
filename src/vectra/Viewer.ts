import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Action } from './commands';

const ROBOT_H = 1.9;           // the robot is scaled to this height (scene units)
export const BG = 0xe9ebef;     // light studio colour (same as the page behind it)
const FRONT_ROT = 0;           // turn the model so its face looks toward +Z (tuned after viewing)

type Hooks = { onProgress?: (p: number) => void; onReady?: () => void; onError?: (m: string) => void; onClips?: (names: string[]) => void };

export class Viewer {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private ctl: OrbitControls;
  private root = new THREE.Group();
  private model: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private clips = new Map<string, THREE.AnimationClip>();
  private raf = 0;
  private clock = new THREE.Clock();
  private tween: { t: number; from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3 } | null = null;
  private idleSince = 0;
  private visible = true;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private dead = false;
  private ring!: THREE.Mesh;
  private stage: THREE.Object3D[] = [];
  center = new THREE.Vector3(0, ROBOT_H * 0.5, 0);
  clipNames: string[] = [];

  constructor(private el: HTMLElement, private hooks: Hooks, private offset = true) {
    const mobile = matchMedia('(max-width: 760px)').matches;
    this.r = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 1.05;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.r.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;outline:none';
    this.r.domElement.setAttribute('aria-label', '3D view of VECTRA UNIT 1A. Drag to rotate, scroll or pinch to zoom.');
    el.appendChild(this.r.domElement);

    this.scene.background = new THREE.Color(BG);
    this.scene.fog = new THREE.Fog(BG, 12, 28);
    const pm = new THREE.PMREMGenerator(this.r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as unknown as { environmentIntensity: number }).environmentIntensity = 1;
    pm.dispose();

    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    this.cam.position.set(0, ROBOT_H * 0.6, 5.7);
    this.ctl = new OrbitControls(this.cam, this.r.domElement);
    this.ctl.target.copy(this.center);
    this.ctl.enableDamping = true; this.ctl.dampingFactor = 0.07;
    this.ctl.minDistance = 1.6; this.ctl.maxDistance = 7.5;
    this.ctl.minPolarAngle = 0.35; this.ctl.maxPolarAngle = Math.PI * 0.53;
    this.ctl.enablePan = false;
    this.ctl.autoRotate = true; this.ctl.autoRotateSpeed = 0.7;
    this.ctl.addEventListener('start', () => { this.ctl.autoRotate = false; this.tween = null; });
    this.ctl.addEventListener('end', () => { this.idleSince = performance.now(); });

    this.scene.add(this.root);
    this.buildStage();

    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { threshold: 0.01 }); this.io.observe(el);
    document.addEventListener('visibilitychange', this.onVis);
    this.loop();
    void this.load();
  }

  private onVis = () => { this.clock.getDelta(); };

  private buildStage() {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.12, 96), new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 0.1, roughness: 0.55, envMapIntensity: 0.3 }));
    disc.position.y = -0.06; disc.receiveShadow = true; this.scene.add(disc);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.012, 12, 160), new THREE.MeshBasicMaterial({ color: 0x3cc4d6 }));
    this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.002; this.scene.add(this.ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.006, 8, 140), new THREE.MeshBasicMaterial({ color: 0xd9a233, transparent: true, opacity: 0.7 }));
    ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.003; this.scene.add(ring2);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.125; floor.receiveShadow = true; this.scene.add(floor);

    const key = new THREE.SpotLight(0xffffff, 120, 20, 0.55, 0.7, 1.5);
    key.position.set(3.4, 6.6, 4.6); key.target.position.set(0, 1, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.radius = 6;
    this.scene.add(key, key.target);
    const fill = new THREE.SpotLight(0xdfe8ff, 55, 18, 0.7, 0.9, 1.5); fill.position.set(-4.5, 3.2, 3.2); fill.target.position.set(0, 1.1, 0); this.scene.add(fill, fill.target);
    const rim = new THREE.SpotLight(0xffffff, 60, 16, 0.6, 0.8, 1.5); rim.position.set(-2.5, 3.6, -4.8); rim.target.position.set(0, 1.1, 0); this.scene.add(rim, rim.target);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xaab3c2, 0.9));
    this.stage.push(disc, this.ring, ring2);
  }

  private loader() { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); return l; }

  private async load() {
    try {
      const small = await this.fetchModel('/models/vectra/vectra-1k.glb', (p) => this.hooks.onProgress?.(p * 0.85));
      if (this.dead) return;
      this.setModel(small); this.hooks.onProgress?.(0.9); this.hooks.onReady?.();
      const lowMem = ((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
      const phone = matchMedia('(max-width: 760px)').matches;
      if (!(phone && lowMem)) {
        const big = await this.fetchModel('/models/vectra/vectra-2k.glb');
        if (this.dead) return;
        this.setModel(big);
      }
    } catch (e) { if (!this.dead) this.hooks.onError?.((e as Error).message || 'Could not load the 3D model.'); }
  }

  private fetchModel(url: string, onP?: (p: number) => void) {
    return new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) => this.loader().load(url, res, (e) => { if (e.total) onP?.(e.loaded / e.total); }, (e) => rej(new Error('The 3D model did not load. ' + String((e as Error)?.message ?? '')))));
  }

  private setModel(g: { scene: THREE.Group; animations: THREE.AnimationClip[] }) {
    if (this.model) { this.root.remove(this.model); this.model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshStandardMaterial; ['map', 'normalMap', 'metalnessMap', 'roughnessMap'].forEach((k) => (mat as unknown as Record<string, THREE.Texture | null>)[k]?.dispose()); mat.dispose(); } }); }
    const obj = g.scene;
    const box = new THREE.Box3().setFromObject(obj); const size = box.getSize(new THREE.Vector3());
    const s = ROBOT_H / size.y; obj.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(obj); const c = b2.getCenter(new THREE.Vector3());
    obj.position.set(-c.x, -b2.min.y, -c.z); obj.rotation.y = FRONT_ROT;
    obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; const mat = m.material as THREE.MeshStandardMaterial; mat.envMapIntensity = 1.0; } });
    this.model = obj; this.root.add(obj);
    this.mixer = null; this.clips.clear();
    if (g.animations.length) { this.mixer = new THREE.AnimationMixer(obj); g.animations.forEach((a) => this.clips.set(a.name.toLowerCase(), a)); }
    this.clipNames = [...this.clips.keys()]; this.hooks.onClips?.(this.clipNames);
  }

  hasClip(n: string) { return this.clips.has(n.toLowerCase()); }

  run(a: Action): 'ok' | 'norig' {
    if (a.type === 'clip') {
      const c = this.clips.get(a.clip); if (!c || !this.mixer) return 'norig';
      this.mixer.stopAllAction(); const act = this.mixer.clipAction(c); act.reset().setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.play(); return 'ok';
    }
    const d = this.cam.position.distanceTo(this.center);
    switch (a.view) {
      case 'front': this.goTo(0, d); break;
      case 'side': this.goTo(Math.PI / 2, d); break;
      case 'rear': this.goTo(Math.PI, d); break;
      case 'zoomIn': this.goTo(Math.atan2(this.cam.position.x, this.cam.position.z), Math.max(this.ctl.minDistance, d * 0.65)); break;
      case 'zoomOut': this.goTo(Math.atan2(this.cam.position.x, this.cam.position.z), Math.min(this.ctl.maxDistance, d * 1.4)); break;
      case 'spin': this.ctl.autoRotate = true; break;
      case 'stop': this.ctl.autoRotate = false; this.tween = null; this.mixer?.stopAllAction(); break;
      case 'reset': this.mixer?.stopAllAction(); this.goTo(0, 5.7); this.ctl.autoRotate = false; break;
    }
    return 'ok';
  }

  private goTo(angle: number, dist: number) {
    this.ctl.autoRotate = false;
    const h = ROBOT_H * 0.6;
    const to = new THREE.Vector3(Math.sin(angle) * dist, h, Math.cos(angle) * dist);
    this.tween = { t: 0, from: this.cam.position.clone(), to, tf: this.ctl.target.clone(), tt: this.center.clone() };
  }

  private resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.r.setSize(w, h, false); this.cam.aspect = w / h;
    // keep the whole robot in view on tall (phone) screens
    this.cam.fov = w / h < 0.8 ? 44 : 30;
    // shift the robot right only when the view fills the whole screen (words sit on its left half)
    if (this.offset && w / h >= 1.2 && w > innerWidth * 0.9) this.cam.setViewOffset(w, h, -w * 0.17, 0, w, h); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible || document.hidden) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.tween) {
      this.tween.t = Math.min(1, this.tween.t + dt / 0.9);
      const e = 1 - Math.pow(1 - this.tween.t, 3);
      // move around the robot along an arc (angle + distance), not in a straight line through it
      const f = this.tween.from.clone().sub(this.center), t = this.tween.to.clone().sub(this.center);
      const a0 = Math.atan2(f.x, f.z); let a1 = Math.atan2(t.x, t.z); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const d0 = Math.hypot(f.x, f.z), d1 = Math.hypot(t.x, t.z), a = a0 + da * e, d = d0 + (d1 - d0) * e;
      this.cam.position.set(Math.sin(a) * d, f.y + (t.y - f.y) * e + this.center.y, Math.cos(a) * d);
      if (this.tween.t >= 1) this.tween = null;
    } else if (!this.ctl.autoRotate && this.idleSince && performance.now() - this.idleSince > 12000) { this.ctl.autoRotate = true; this.idleSince = 0; }
    this.mixer?.update(dt);
    this.ctl.update();
    this.r.render(this.scene, this.cam);
  };

  /** For making still pictures: put the camera exactly where we want it, hide the stage if asked. */
  still(angleDeg: number, dist: number, camY: number, targetY: number, fov = 30, stage = false, tx = 0) {
    this.ctl.minDistance = 0.3; this.ctl.autoRotate = false; this.tween = null; this.stage.forEach((o) => (o.visible = stage));
    const a = (angleDeg * Math.PI) / 180; this.cam.fov = fov; this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
    this.cam.position.set(tx + Math.sin(a) * dist, camY, Math.cos(a) * dist); this.ctl.target.set(tx, targetY, 0); this.ctl.update();
  }

  /** For tests: where the camera is, in degrees around the robot. */
  debug() { const p = this.cam.position; return { angle: Math.round((Math.atan2(p.x, p.z) * 180) / Math.PI), dist: +p.distanceTo(this.center).toFixed(2), spin: this.ctl.autoRotate }; }

  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.onVis);
    this.ctl.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.Material; mat.dispose(); } });
    this.r.dispose(); this.r.domElement.remove();
  }
}
