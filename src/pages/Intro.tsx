import { useEffect, useRef, useState } from 'react';

// Two cuts of the same film: tall (9:16) for upright screens, wide (16:9) for the rest.
const PORTRAIT = '(max-aspect-ratio: 1/1)';
const pickSource = (portrait: boolean) => (portrait ? '/videos/intro-tall.mp4' : '/videos/intro-wide.mp4');

type Status = 'loading' | 'playing' | 'error';

export default function Intro({ onFinish, leaving = false }: { onFinish: () => void; leaving?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [src, setSrc] = useState(() => pickSource(window.matchMedia(PORTRAIT).matches));
  const resumeAt = useRef(0);

  // Turning the phone swaps the cut and carries on from the same moment.
  useEffect(() => {
    if (leaving) return;
    const query = window.matchMedia(PORTRAIT);
    const swap = () => {
      resumeAt.current = video.current?.currentTime ?? 0;
      setSrc(pickSource(query.matches));
    };
    query.addEventListener('change', swap);
    return () => query.removeEventListener('change', swap);
  }, [leaving]);

  const resume = () => {
    const v = video.current;
    if (!v || !resumeAt.current) return;
    v.currentTime = resumeAt.current;
    resumeAt.current = 0;
    start();
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // The film starts by itself, with sound where the browser allows it. If the browser blocks sound,
  // it plays silently and the first tap or key press anywhere turns the sound on (no button, no gate).
  // A failure shows the error screen and never counts as finishing.
  const start = async () => {
    const v = video.current;
    if (!v) return;
    setStatus('loading');
    v.muted = false;
    try {
      await v.play();
    } catch {
      try {
        v.muted = true;
        await v.play();
      } catch {
        setStatus('error');
      }
    }
  };

  useEffect(() => {
    if (leaving) return;
    const v = video.current;
    if (v && v.ended) v.currentTime = 0; // replay from "Watch the journey"
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  useEffect(() => {
    if (leaving) return;
    const events = ['pointerup', 'touchend', 'click', 'keydown'] as const;
    const unmute = (e: Event) => {
      const v = video.current;
      if (!v || !v.muted || (e.target as Element | null)?.closest?.('[data-skip]')) return;
      v.muted = false;
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    };
    events.forEach((n) => window.addEventListener(n, unmute));
    return () => events.forEach((n) => window.removeEventListener(n, unmute));
  }, [leaving]);

  const retry = () => {
    video.current?.load();
    start();
  };

  const button =
    'rounded-full border border-gold px-8 py-4 font-display tracking-widest text-gold transition hover:bg-gold hover:text-void';

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <video
        ref={video}
        src={src}
        // Fills the screen. Almost-square windows show the whole frame so the logo is never cut.
        className="h-full w-full object-cover [@media(min-aspect-ratio:1001/1000)_and_(max-aspect-ratio:13/10)]:object-contain"
        onLoadedMetadata={resume}
        preload="auto"
        autoPlay
        playsInline
        onPlaying={() => setStatus('playing')}
        onWaiting={() => setStatus('loading')}
        onEnded={onFinish}
        onError={() => setStatus('error')}
      />

      {!leaving && status === 'loading' && (
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm text-white/70">
          Loading…
        </p>
      )}

      {!leaving && status === 'error' && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-void px-6 text-center">
          <p>The introduction film couldn’t be played.</p>
          <button onClick={retry} className={button}>
            RETRY
          </button>
        </div>
      )}

      {!leaving && (
        <button
          onClick={onFinish}
          data-skip
          // Position is inline: a global button rule sets position:relative and would otherwise push SKIP off screen.
          style={{ position: 'absolute', top: 16, right: 16 }}
          className="intro-skip rounded-full border border-gold/70 bg-void/70 px-5 py-2 font-display text-xs tracking-[0.3em] text-gold backdrop-blur transition hover:bg-gold hover:text-void"
        >
          <span className="intro-skip-glow" aria-hidden="true" />
          <span className="relative">SKIP ›</span>
        </button>
      )}
    </div>
  );
}
