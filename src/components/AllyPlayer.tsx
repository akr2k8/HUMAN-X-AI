import { useCallback, useEffect, useRef, useState } from 'react';
import { AllyOrb } from '../sections/Art';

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
  const vids = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const front = useRef(0); // which video element is showing
  const missing = useRef(new Set<string>());
  const visible = useRef(false);
  const stage = useRef(0); // 0 = nothing yet, 1 = jumped, 2 = said hi
  const idleCount = useRef(0);
  const modeRef = useRef(mode);
  const [shown, setShown] = useState(0);
  const [failed, setFailed] = useState(false);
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
    if (missing.current.has('idle') && key === 'idle') { setFailed(true); return; }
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

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        const cur = vids[front.current].current;
        if (e.isIntersecting) {
          if (cur && cur.src && cur.paused) cur.play().catch(() => {});
          else if (!cur?.src) play(next());
        } else cur?.pause();
      },
      { threshold: 0.25 },
    );
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, [play, next]);

  // chat mode change: switch at once
  useEffect(() => {
    if (visible.current) play(next());
  }, [mode, play, next]);

  const onEnded = (i: number) => {
    if (i !== front.current || !visible.current) return;
    play(next());
  };
  const onError = (i: number) => {
    const key = vids[i].current?.dataset.key;
    if (!key) return;
    missing.current.add(key);
    if (key === 'idle') { setFailed(true); return; }
    play(next());
  };

  if (failed) return <AllyOrb />;
  return (
    <div
      ref={box}
      className="reveal ally-frame relative mx-auto aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-2xl border border-cyan/30 bg-black sm:max-w-[360px]"
      role="img"
      aria-label="ALLY, the white robot, standing in its home"
    >
      {[0, 1].map((i) => (
        <video
          key={i}
          ref={vids[i]}
          muted
          playsInline
          preload="auto"
          onEnded={() => onEnded(i)}
          onError={() => onError(i)}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          style={{ opacity: shown === i ? 1 : 0 }}
        />
      ))}
      <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_40px_rgba(79,216,232,.18)]" />
    </div>
  );
}
