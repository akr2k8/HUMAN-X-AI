import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { chatModeFor, habitatLayout } from './habitat';

const Ally3D = lazy(() => import('./Ally3D'));

/**
 * ALLY lives in her habitat. Short clips (all start and end in the same pose)
 * are played one after another:
 *   life mode : welcome once, then idle with random "life" clips in between
 *   chat modes: listen / think / talk loop until the mode changes (used by the chat later)
 * Missing clip files are skipped. If there is no idle clip at all, the simple orb shows instead.
 */
export type AllyMode = 'life' | 'listen' | 'think' | 'talk';

const BASE = '/videos/ally/';
const FILE: Record<string, string> = {
  idle: 'idle', welcome: 'welcome', listen: 'listening', think: 'thinking', talk: 'talking',
  explore: 'explore', curious: 'curious', happy: 'happy', read: 'read',
};
const LIFE = ['explore', 'curious', 'happy', 'read'];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export default function AllyPlayer({ mode = 'life', arrive = false }: { mode?: AllyMode; arrive?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const vids = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const front = useRef(0); // which video element is showing
  const missing = useRef(new Set<string>());
  const visible = useRef(false);
  const stage = useRef(0); // 0 = nothing yet, 1 = jumped, 2 = said hi
  const idleCount = useRef(0);
  const modeRef = useRef(mode);
  const [shown, setShown] = useState(0);
  // '3d' = real 3D ALLY; 'video' = fallback clips when the phone can't do 3D
  const [engine, setEngine] = useState<'3d' | 'video'>('3d');
  const [woke, setWoke] = useState(false); // 3D downloads only after the visitor first reaches layer 3
  const engineRef = useRef<'3d' | 'video'>('3d');
  engineRef.current = engine;
    modeRef.current = mode;

  const next = useCallback((): string => {
    const m = modeRef.current;
    if (m !== 'life') return m;
    if (stage.current === 0) {
      // arriving through the gateway: ALLY jumps in, then says hi
      if (arrive) { stage.current = 1; return 'happy'; }
      stage.current = 2;
      return 'welcome';
    }
    if (stage.current === 1) { stage.current = 2; return 'welcome'; }
    idleCount.current += 1;
    const lives = LIFE.filter((k) => !missing.current.has(k));
    // idle a couple of times, then a random life clip
    if (lives.length && idleCount.current >= 2) { idleCount.current = 0; return pick(lives); }
    return 'idle';
  }, [arrive]);

  const play = useCallback((key: string) => {
    if (missing.current.has(key)) key = 'idle';
    if (missing.current.has('idle') && key === 'idle') return;
    const back = 1 - front.current;
    const v = vids[back].current;
    if (!v) return;
    v.dataset.key = key;
    v.src = `${BASE}${FILE[key]}.mp4`;
    v.load();
    const ready = () => {
      v.removeEventListener('canplay', ready);
      v.currentTime = 0;
      v.play().catch(() => {});
      front.current = back;
      setShown(back);
    };
    v.addEventListener('canplay', ready);
  }, []);

  // ALLY's home is only "awake" while layer 3 is on screen
  useEffect(() => {
    const html = document.documentElement;
    const check = () => {
      const v = html.dataset.layer === '3';
      if (v === visible.current) return;
      if (engineRef.current !== 'video') { visible.current = v; return; }
      visible.current = v;
      const cur = vids[front.current].current;
      if (v) {
        if (cur && cur.src && cur.paused) cur.play().catch(() => {});
        else if (!cur?.src) play(next());
      } else cur?.pause();
    };
    if (engine === 'video') visible.current = false; // 3D failed: start the clips if the layer is showing
    const mo = new MutationObserver(check);
    mo.observe(html, { attributes: true, attributeFilter: ['data-layer'] });
    check();
    return () => mo.disconnect();
  }, [play, next, engine]);

  // place the habitat picture so its platform is exactly where ALLY's feet will be (same maths as the 3D ALLY uses)
  useEffect(() => {
    const place = () => {
      const st = box.current, im = still.current;
      if (!st || !im) return;
      const w = st.clientWidth || window.innerWidth, h = st.clientHeight || window.innerHeight;
      const L = habitatLayout(w, h, document.documentElement.dataset.chat === '1' ? chatModeFor(w, h) : null, document.documentElement.dataset.chatstate === 'active', document.documentElement.dataset.night === '1');
      im.style.left = L.rect.x + 'px'; im.style.top = L.rect.y + 'px'; im.style.width = L.rect.w + 'px'; im.style.height = L.rect.h + 'px';
    };
    place();
    window.addEventListener('resize', place);
    const mo = new MutationObserver(place);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-chat', 'data-chatstate', 'data-night'] });
    return () => { window.removeEventListener('resize', place); mo.disconnect(); };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const look = () => { if (html.dataset.layer === '3') setWoke(true); };
    const mo = new MutationObserver(look);
    mo.observe(html, { attributes: true, attributeFilter: ['data-layer'] });
    look();
    return () => mo.disconnect();
  }, []);

  // chat mode change: switch at once
  useEffect(() => {
    if (engine === 'video' && visible.current) play(next());
  }, [mode, play, next, engine]);


  const onEnded = (i: number) => {
    if (i !== front.current || !visible.current) return;
    play(next());
  };
  const onError = (i: number) => {
    const key = vids[i].current?.dataset.key;
    if (!key) return;
    missing.current.add(key);
    if (key === 'idle') return;
    play(next());
  };

  return (
    <div ref={box} className="ally-stage" role="img" aria-label="ALLY, the white robot, in its home">
      <picture>
        <img ref={still} src="/images/ally-home-wide.webp" alt="" className="ally-still" decoding="async" />
      </picture>
      {engine === '3d' && woke && (
        <Suspense fallback={null}>
          <Ally3D mode={mode} arrive={arrive} onReady={() => {}} onFail={() => { setEngine('video') }} />
        </Suspense>
      )}
      <div className="ally-vids" style={{ display: engine === 'video' ? undefined : 'none' }}>
        {[0, 1].map((i) => (
          <video
            key={i}
            ref={vids[i]}
            muted
            playsInline
            preload="auto"
            onEnded={() => onEnded(i)}
            onError={() => onError(i)}
            className="ally-vid"
            style={{ opacity: shown === i ? 1 : 0 }}
          />
        ))}
      </div>
      <div className="ally-shade" />
    </div>
  );
}
