import { useEffect, useRef } from 'react';
import type { AllyMode } from './AllyPlayer';
import { ALLY_HEIGHT_UNITS, chatModeFor, habitatLayout } from './habitat';

/**
 * The real 3D ALLY. One model (/models/ally/ally.glb) + small animation-only files (/models/ally/anim/*.glb).
 * three.js is loaded only when this component mounts (it is a separate download).
 * Draws only while layer 3 is on screen. Calls onFail() if the phone cannot do WebGL, so the video clips take over.
 */
const BASE = '/models/ally/';
const SCALE = 100; // the exported files are in different units; this makes ALLY ~1.09 tall
const LOOPING = new Set(['idle', 'listening', 'thinking', 'talking', 'sleep', 'sad', 'sad2', 'happy']);
// small, friendly things ALLY does while nobody is talking to her
const IDLE_EXTRAS = ['happy', 'wave2', 'thumbsup'];
const MODE_CLIP: Record<AllyMode, string> = { life: 'idle', listen: 'listening', think: 'thinking', talk: 'talking' };

export default function Ally3D({ mode, arrive, onReady, onFail }: { mode: AllyMode; arrive: boolean; onReady: () => void; onFail: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const api = useRef<{ setMode: (m: AllyMode) => void } | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    let gestureCleanup = () => {};
    (async () => {
      try {
        const el = holder.current!;
        const probe = document.createElement('canvas');
        if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
        const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
        if (mem && mem < 2) throw new Error('low memory');

        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        if (dead) return;

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mem && mem <= 4 ? 1.25 : 1.75));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xdfeaff, 0x203050, 2.1));
        const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 4, 3); scene.add(key);
        const rim = new THREE.DirectionalLight(0x4fd8e8, 2.0); rim.position.set(-3, 2, -2); scene.add(rim);
        const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync(BASE + 'ally.glb');
        if (dead) return;
        const ally = gltf.scene;
        ally.scale.setScalar(SCALE);
        ally.traverse((o) => { o.frustumCulled = false; });
        scene.add(ally);
        const mixer = new THREE.AnimationMixer(ally);

        // soft contact shadow so ALLY stands on the floor
        const sc = document.createElement('canvas'); sc.width = sc.height = 64;
        const g = sc.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
        gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);

        // ----- animation controller -----
        const clips = new Map<string, import('three').AnimationClip>();
        const loading = new Map<string, Promise<import('three').AnimationClip | null>>();
        const getClip = (name: string) => {
          if (clips.has(name)) return Promise.resolve(clips.get(name)!);
          if (!loading.has(name)) {
            loading.set(name, loader.loadAsync(`${BASE}anim/${name}.glb`).then((a) => {
              const c = a.animations[0];
              // keep ALLY in place: remove sideways drift of the hips
              for (const t of c.tracks) {
                if (/Hips\.position$/.test(t.name)) {
                  const v = t.values;
                  for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
                }
              }
              clips.set(name, c);
              return c;
            }).catch(() => null));
          }
          return loading.get(name)!;
        };
        let current: import('three').AnimationAction | null = null;
        let currentName = '';
        let token = 0;
        const play = async (name: string, after?: string) => {
          const my = ++token;
          const clip = (await getClip(name)) || (await getClip('idle'));
          if (!clip || dead || my !== token) return;
          const a = mixer.clipAction(clip);
          const loop = LOOPING.has(name);
          a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); a.clampWhenFinished = true;
          if (current && current !== a) current.fadeOut(0.35);
          a.fadeIn(0.35).play();
          current = a; currentName = name;
          if (location.search.includes('gazedebug') && holder.current) holder.current.dataset.clip = name;
          if (!loop) {
            const onDone = (e: { action: import('three').AnimationAction }) => {
              if (e.action !== a) return;
              mixer.removeEventListener('finished', onDone as never);
              if (my === token) play(after || MODE_CLIP[modeRef.current]);
            };
            mixer.addEventListener('finished', onDone as never);
          }
        };
        // gestures from the chat ("ALLY jump"): play it, ignore mode changes until it is over
        let holdUntil = 0, holdTimer = 0, sleeping = false;
        gestureCleanup = () => { window.removeEventListener('ally-gesture', onGesture); clearTimeout(holdTimer); };
        const release = () => { sleeping = false; holdUntil = 0; clearTimeout(holdTimer); play(MODE_CLIP[modeRef.current]); };
        const setMode = (m: AllyMode) => { if (sleeping || performance.now() < holdUntil) return; play(MODE_CLIP[m]); };
        const onGesture = async (e: Event) => {
          const g = (e as CustomEvent).detail as 'release' | { clip: string; hold?: number; sleep?: boolean; soft?: boolean };
          if (!layerOn()) return;
          if (g === 'release') { if (sleeping) release(); return; }
          if (sleeping && g.soft) return;   // ALLY's own reply tag never gets her up; only the user can (wake up, or another move they ask for)
          clearTimeout(holdTimer);
          if (g.clip === 'wake') { if (sleeping) { sleeping = false; play(currentName === 'lieDown' ? 'standup' : 'idle', MODE_CLIP[modeRef.current]); holdUntil = performance.now() + 2500; } else release(); return; }
          sleeping = !!g.sleep;
          const clip = await getClip(g.clip);
          if (!clip || dead) return;
          const ms = g.hold ?? (LOOPING.has(g.clip) ? 5000 : clip.duration * 1000 + 400);
          holdUntil = performance.now() + (g.sleep ? 1e9 : ms);
          play(g.clip, MODE_CLIP[modeRef.current]);
          if (!g.sleep && LOOPING.has(g.clip)) holdTimer = window.setTimeout(release, ms);
        };
        window.addEventListener('ally-gesture', onGesture);
        api.current = { setMode };

        await getClip('idle');
        if (dead) return;
        // arriving through the gateway: jump, wave, then settle
        if (arrive) { getClip('wave'); play('jump', 'wave'); } else play(MODE_CLIP[modeRef.current]);
        // preload the few clips used soon, quietly
        ['talking', 'listening', 'thinking'].forEach((n) => setTimeout(() => getClip(n), 2500));

        // random small idle moments, only in life mode and only while idling
        let extraTimer = 0;
        const scheduleExtra = () => {
          extraTimer = window.setTimeout(() => {
            if (modeRef.current === 'life' && currentName === 'idle' && layerOn()) {
              const pick = IDLE_EXTRAS[Math.floor(Math.random() * IDLE_EXTRAS.length)];
              play(pick, 'idle');
              if (LOOPING.has(pick)) window.setTimeout(() => modeRef.current === 'life' && currentName === pick && play('idle'), 4000);
            }
            scheduleExtra();
          }, 9000 + Math.random() * 8000);
        };
        scheduleExtra();

        // ----- layout: ALLY's feet go exactly on the platform's surface (same maths as the habitat picture, see habitat.ts) -----
        const footGlow = (() => {
          const c = document.createElement('canvas'); c.width = c.height = 64;
          const x = c.getContext('2d')!; const g2 = x.createRadialGradient(32, 32, 1, 32, 32, 30);
          g2.addColorStop(0, 'rgba(120,230,255,.55)'); g2.addColorStop(.5, 'rgba(79,216,232,.16)'); g2.addColorStop(1, 'rgba(79,216,232,0)');
          x.fillStyle = g2; x.fillRect(0, 0, 64, 64);
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
          m.rotation.x = -Math.PI / 2; m.position.y = 0.003; scene.add(m); return m;
        })();
        void footGlow; // soft light from the platform on the floor around her feet (a cheap stand-in for a mirror reflection)
        const pitch = 10 * Math.PI / 180;               // the picture is seen from slightly above
        const fv = new THREE.Vector3();
        const toPx = (y: number, w: number, h: number) => { fv.set(0, y, 0).project(cam); return { x: (fv.x * 0.5 + 0.5) * w, y: (-fv.y * 0.5 + 0.5) * h }; };
        const layout = () => {
          const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
          renderer.setSize(w, h, false);
          renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
          const ds = document.documentElement.dataset;
          const L = habitatLayout(w, h, ds.chat === '1' ? chatModeFor(w, h) : null, ds.chatstate === 'active');
          cam.aspect = w / h; cam.clearViewOffset();
          // 1) distance so that ALLY's height on screen equals L.allyPx (two passes; perspective makes it not exactly linear)
          let d = (ALLY_HEIGHT_UNITS * h) / (2 * L.allyPx * Math.tan((cam.fov * Math.PI) / 360));
          for (let i = 0; i < 3; i++) {
            cam.position.set(0, 0.55 + d * Math.sin(pitch), d * Math.cos(pitch)); cam.lookAt(0, 0.55, 0);
            cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
            const px = toPx(0, w, h).y - toPx(ALLY_HEIGHT_UNITS, w, h).y;
            d *= px / L.allyPx;
          }
          // 2) slide the whole view so the point between her feet lands exactly on the platform centre
          const f = toPx(0, w, h);
          cam.setViewOffset(w, h, -(L.feet.x - f.x), -(L.feet.y - f.y), w, h);
          cam.updateProjectionMatrix();
          if (location.search.includes('gazedebug')) { const f2 = toPx(0, w, h), t2 = toPx(ALLY_HEIGHT_UNITS, w, h); el.dataset.feet = [f2.x, f2.y, t2.y, L.feet.x, L.feet.y, L.allyPx].map((n) => n.toFixed(1)).join(','); }
        };
        layout();
        window.addEventListener('resize', layout);
        const mo = new MutationObserver(layout);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-chat', 'data-chatstate'] });

        // ----- draw only while layer 3 is visible -----
        // on small screens the chat covers ALLY completely, so do not waste battery drawing her
        const layerOn = () => document.documentElement.dataset.layer === '3' && !document.hidden &&
          !(document.documentElement.dataset.chat === '1' && document.documentElement.dataset.chatAlly === '0');
        // ----- looking at the visitor: neck + head follow the pointer (the eyes are painted on the face screen, so they move with the head) -----
        const neck = ally.getObjectByName('mixamorigNeck');
        const head = ally.getObjectByName('mixamorigHead');
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const ptr = { x: 0, y: 0, active: false, at: 0 };   // pointer position in screen coordinates (-1..1)
        const gaze = { yaw: 0, pitch: 0, w: 1 };            // what is applied now (smoothed)
        const onMove = (e: PointerEvent) => { ptr.x = (e.clientX / window.innerWidth) * 2 - 1; ptr.y = -((e.clientY / window.innerHeight) * 2 - 1); ptr.active = true; ptr.at = performance.now(); };
        const onLeave = () => { ptr.active = false; };
        const onOut = (e: MouseEvent) => { if (!e.relatedTarget) ptr.active = false; };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onMove, { passive: true });
        document.addEventListener('mouseleave', onLeave);
        window.addEventListener('mouseout', onOut);
        window.addEventListener('blur', onLeave);
        // clips where the head must obey the animation (lying, sleeping, getting up, kicking)
        const NO_LOOK = new Set(['sleep', 'lieDown', 'layingpose', 'standup', 'kick']);
        const D = Math.PI / 180;
        const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion(), qd = new THREE.Quaternion();
        const ax = new THREE.Vector3(0, 1, 0), ay = new THREE.Vector3(1, 0, 0), hp = new THREE.Vector3();
        const turn = (bone: import('three').Object3D, yaw: number, pitch: number) => {
          // rotate the bone by a world-space yaw/pitch on top of whatever the animation set
          bone.parent!.getWorldQuaternion(qp);
          qd.setFromAxisAngle(ax, yaw); qb.setFromAxisAngle(ay, pitch); qd.multiply(qb);
          qa.copy(qp).invert().multiply(qd).multiply(qp);
          bone.quaternion.premultiply(qa);
        };
        const debug = location.search.includes('gazedebug');
        const applyGaze = (dt: number) => {
          if (!neck || !head || reduce) return;
          // a pointer that has not moved for 6 s counts as gone: gaze returns gently to the front
          const live = ptr.active && performance.now() - ptr.at < 6000;
          let ty = 0, tp = 0;
          if (live) {
            head.getWorldPosition(hp); hp.project(cam);
            const dx = ptr.x - hp.x, dy = ptr.y - hp.y;
            ty = Math.max(-42, Math.min(42, dx * 48)) * D;          // left/right, limited to a natural turn
            tp = -Math.max(-14, Math.min(22, dy * 32)) * D;          // up is negative here; looking down is limited most
          }
          const k = 1 - Math.exp(-dt * (live ? 5 : 2.2));             // smooth, slower when going back to the front
          gaze.yaw += (ty - gaze.yaw) * k; gaze.pitch += (tp - gaze.pitch) * k;
          const want = NO_LOOK.has(currentName) ? 0 : currentName === 'dance' ? 0.4 : currentName === 'thinking' ? 0.6 : 1;
          gaze.w += (want - gaze.w) * (1 - Math.exp(-dt * 6));
          if (gaze.w < 0.01) return;
          ally.updateMatrixWorld(true);
          turn(neck, gaze.yaw * 0.4 * gaze.w, gaze.pitch * 0.35 * gaze.w);
          neck.updateMatrixWorld(true);
          turn(head, gaze.yaw * 0.6 * gaze.w, gaze.pitch * 0.65 * gaze.w);
          if (debug) el.dataset.gaze = `${(gaze.yaw / D).toFixed(1)},${(gaze.pitch / D).toFixed(1)},${gaze.w.toFixed(2)}`;
        };

        const clock = new THREE.Clock();
        let raf = 0;
        const frame = () => {
          raf = requestAnimationFrame(frame);
          if (!layerOn()) { clock.getDelta(); return; }
          const dt = Math.min(clock.getDelta(), 0.05);
          mixer.update(dt);
          applyGaze(dt);
          renderer.render(scene, cam);
        };
        frame();
        onReady();

        cleanup = () => {
          cancelAnimationFrame(raf); clearTimeout(extraTimer); gestureCleanup();
          window.removeEventListener('resize', layout); mo.disconnect();
          window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onMove);
          document.removeEventListener('mouseleave', onLeave); window.removeEventListener('mouseout', onOut); window.removeEventListener('blur', onLeave);
          mixer.stopAllAction();
          scene.traverse((o) => {
            const m = o as import('three').Mesh;
            m.geometry?.dispose();
            const mat = m.material as import('three').MeshStandardMaterial | undefined;
            if (mat) { mat.map?.dispose(); mat.dispose?.(); }
          });
          renderer.dispose(); renderer.forceContextLoss();
          renderer.domElement.remove();
        };
        if (dead) cleanup();
      } catch (e) {
        if (!dead) onFail();
      }
    })();
    return () => { dead = true; cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { api.current?.setMode(mode); }, [mode]);

  return <div ref={holder} className="ally-3d" aria-hidden="true" />;
}
