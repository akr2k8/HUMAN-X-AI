/**
 * ALLY's night room: a warm, evening bedroom (wood slat wall, soft light strips, rug, curtains) with a real bed and furniture.
 * Built from simple shapes + 3 small furniture files (public/models/room, CC-BY-4.0, see CREDITS below).
 * Loaded only at night, in its own download, so the daytime site is not slower.
 * Units: ALLY is 1.09 tall. ALLY stands at (0,0,0) on the floor; the camera looks from +z. Back wall at z = WALL_Z.
 */
import type * as T from 'three';
import type { GLTFLoader as Loader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const ROOM_CREDITS = [
  { title: 'Bed 06', author: 'Doaa Sheha', url: 'https://sketchfab.com/3d-models/bed-06-30a491ca2dab4b61adc04bd51d3f45c1' },
  { title: 'LivingRoom Furniture set - AI Slop', author: 'SketchFabFan', url: 'https://sketchfab.com/3d-models/livingroom-furniture-set-ai-slop-d22f311e2e904bee874c17a483abcc93' },
  { title: 'some furniture', author: 'AtTheSpeedOf', url: 'https://sketchfab.com/3d-models/some-furniture-403f2737ce9e466092242169a813676d' },
];
export const WALL_Z = -2.25;
export interface RoomBed { cx: number; cz: number; top: number }   // where ALLY's lying body centre goes, and the mattress top height

export interface Room { group: T.Group; bed: RoomBed; hideBoxBed: () => void; dispose: () => void }

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();   // fixed seed: the same room every time

function canvasTex(THREE: typeof T, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const shade = (hex: number[], k: number) => `rgb(${hex.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;

export async function buildRoom(THREE: typeof T, loader: Loader, boxBed: T.Object3D): Promise<Room> {
  const group = new THREE.Group();
  const own: { dispose: () => void }[] = [];
  const mat = <M extends T.Material>(m: M) => { own.push(m); return m; };
  const std = (o: T.MeshStandardMaterialParameters) => mat(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o }));
  const add = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { own.push(geo); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); group.add(o); return o; };
  const glowTex = canvasTex(THREE, 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 30); r.addColorStop(0, 'rgba(255,200,130,.55)'); r.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  own.push(glowTex);
  const glow = (w: number, h: number, x: number, y: number, z: number, rotX = 0) => { const o = add(new THREE.PlaneGeometry(w, h), mat(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z); o.rotation.x = rotX; return o; };
  const ledM = mat(new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));

  // ---- floor: warm oak planks ----
  const wood = canvasTex(THREE, 512, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      const k = 0.86 + rnd() * 0.26; g.fillStyle = shade([150, 112, 76], k); g.fillRect(0, i * 64, 512, 64);
      for (let n = 0; n < 60; n++) { g.strokeStyle = `rgba(60,36,18,${0.04 + rnd() * 0.06})`; g.beginPath(); const y = i * 64 + rnd() * 64, x = rnd() * 512; g.moveTo(x, y); g.lineTo(x + 40 + rnd() * 160, y + (rnd() - 0.5) * 3); g.stroke(); }
      g.fillStyle = 'rgba(30,18,8,.55)'; g.fillRect(0, i * 64, 512, 2); g.fillRect(((i * 173) % 512), i * 64, 2, 64);
    }
  }, [9, 7]);
  const floor = add(new THREE.PlaneGeometry(30, 20), std({ map: wood, roughness: 0.5 }), 0, 0, 4); floor.rotation.x = -Math.PI / 2;

  // ---- back wall: soft plaster, wood slat feature wall behind the bed, skirting ----
  add(new THREE.PlaneGeometry(40, 14), std({ color: 0xcdbca5 }), 0, 7, WALL_Z);
  add(new THREE.BoxGeometry(40, 0.12, 0.04), std({ color: 0x5b4130, roughness: 0.6 }), 0, 0.06, WALL_Z + 0.02);
  const slats = canvasTex(THREE, 512, 256, (g) => {
    g.fillStyle = '#1d130c'; g.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 14) { g.fillStyle = shade([112, 78, 52], 0.85 + rnd() * 0.3); g.fillRect(x, 0, 11, 256); g.fillStyle = 'rgba(255,225,180,.10)'; g.fillRect(x, 0, 2, 256); }
  });
  add(new THREE.PlaneGeometry(3.8, 3.6), std({ map: slats, roughness: 0.6 }), 0, 1.8, WALL_Z + 0.015);
  for (const x of [-1.9, 1.9]) { add(new THREE.BoxGeometry(0.035, 3.6, 0.03), ledM, x, 1.8, WALL_Z + 0.03); glow(0.9, 3.9, x, 1.8, WALL_Z + 0.04); }   // soft light strips down both sides
  add(new THREE.BoxGeometry(3.8, 0.035, 0.03), ledM, 0, 3.6, WALL_Z + 0.03); glow(4.4, 0.9, 0, 3.55, WALL_Z + 0.04);

  // ---- rug ----
  const rugT = canvasTex(THREE, 512, 512, (g) => {
    g.fillStyle = '#d8ccb6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,248,232,.35)' : 'rgba(150,130,100,.28)'; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
    g.strokeStyle = 'rgba(160,138,104,.55)'; g.lineWidth = 6; g.strokeRect(34, 34, 444, 444);
  });
  add(new THREE.PlaneGeometry(4.2, 3.0), std({ map: rugT, roughness: 1 }), 0.1, 0.004, -0.15).rotation.x = -Math.PI / 2;

  // ---- window with sheer + curtains (left and right, so every screen shape sees one) ----
  const sheer = canvasTex(THREE, 8, 128, (g) => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, '#fff2d9'); r.addColorStop(1, '#e8cf9e'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); });
  const curtain = canvasTex(THREE, 256, 256, (g) => { for (let x = 0; x < 256; x++) { const k = 0.8 + 0.2 * Math.sin((x / 256) * Math.PI * 2 * 7); g.fillStyle = shade([176, 154, 126], k); g.fillRect(x, 0, 1, 256); } });
  for (const cx of [-3.6, 3.4]) {
    add(new THREE.PlaneGeometry(1.7, 2.7), mat(new THREE.MeshBasicMaterial({ map: sheer })), cx, 1.75, WALL_Z + 0.02);
    add(new THREE.BoxGeometry(2.1, 0.05, 0.05), std({ color: 0x3b2c20 }), cx, 3.15, WALL_Z + 0.1);
    for (const dx of [-0.95, 0.95]) add(new THREE.PlaneGeometry(0.55, 3.0), std({ map: curtain, roughness: 1 }), cx + dx, 1.62, WALL_Z + 0.08);
    glow(3.2, 3.4, cx, 1.8, WALL_Z + 0.05);
  }

  // ---- warm light (the room is lit like an evening: dim, with soft pools of lamp light) ----
  const lamps: T.PointLight[] = [];
  const mkLamp = (x: number, y: number, z: number, i = 1.5) => { const l = new THREE.PointLight(0xffc98a, i, 4.2, 1.6); l.position.set(x, y, z); group.add(l); lamps.push(l); return l; };
  group.add(new THREE.HemisphereLight(0xffe2bd, 0x3a2a1c, 0.9));

  // ---- furniture (loaded now; the room is useful even if a file fails) ----
  const bed: RoomBed = { cx: 0, cz: -0.7, top: 0.3 };
  let bedLoaded = false;
  const load = async (name: string) => { try { return (await loader.loadAsync(`/models/room/${name}.glb`)).scene; } catch { return null; } };
  const [bedM, sofaM, sideM] = await Promise.all([load('bed'), load('sofa'), load('side')]);

  if (bedM) {
    // Bed 06: head end of the model is at its -z; rotate so the head is on the left. Mattress top is 0.098 above the model's floor plane.
    bedM.traverse((o) => { if ((o as T.Mesh).isMesh && o.name !== 'defaultMaterial') o.visible = false; });   // drop the model's own dark floor patch
    const S = 3.0, pivot = new THREE.Group();
    bedM.position.set(-0.15, 0.047, 0.23);                       // mattress centre to the pivot, model floor to y = 0
    pivot.add(bedM); pivot.scale.setScalar(S); pivot.rotation.y = Math.PI / 2; pivot.position.set(bed.cx, 0, bed.cz);
    group.add(pivot); bed.top = 0.098 * S; bedLoaded = true;
    mkLamp(bed.cx - 0.42, 0.8, bed.cz + 0.84); mkLamp(bed.cx - 0.42, 0.8, bed.cz - 0.84);
    own.push({ dispose: () => bedM.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const mm = m.material as T.MeshStandardMaterial | undefined; mm?.map?.dispose(); mm?.dispose?.(); }) });
  }
  if (sofaM) {   // sofa set: against the wall, left of the bed (the model's own floor tile was cut off)
    const s = 1.15, g = new THREE.Group(); sofaM.position.y = 0.251; g.add(sofaM); g.scale.setScalar(s); g.position.set(-3.0, 0, -1.0); g.rotation.y = 0.35; group.add(g);
    own.push({ dispose: () => sofaM.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const mm = m.material as T.MeshStandardMaterial | undefined; mm?.map?.dispose(); mm?.dispose?.(); }) });
  }
  if (sideM) {   // side tables + lamp + chair, right of the bed
    const s = 0.62, g = new THREE.Group(); sideM.position.set(-1.0, 0.031, -3.99); g.add(sideM); g.scale.setScalar(s); g.position.set(2.5, 0, -1.2); g.rotation.y = -0.4; group.add(g);
    mkLamp(2.35, 0.95, -1.0, 1.1);
    own.push({ dispose: () => sideM.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const mm = m.material as T.MeshStandardMaterial | undefined; mm?.map?.dispose(); mm?.dispose?.(); }) });
  }

  return {
    group, bed,
    hideBoxBed: () => { if (bedLoaded) boxBed.visible = false; },
    dispose: () => { for (const o of own) o.dispose(); },
  };
}
