import { useEffect, useRef, useState } from 'react';

// Two cuts of the same film: tall (9:16) for upright screens, wide (16:9) for the rest.
const PORTRAIT = '(max-aspect-ratio: 1/1)';
const pickSource = (portrait: boolean) => (portrait ? '/videos/intro-tall.mp4' : '/videos/intro-wide.mp4');

type Status = 'loading' | 'playing' | 'error';

export default function Intro({ onFinish, leaving = false }: { onFinish: () => void; leaving?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [muted, setMuted] = useState(false); // true when the browser blocked sound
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

  // The film starts by itself. Browsers may block sound without a tap: then it plays silently
  // and a small sound button appears. A failure shows the error screen and never counts as finishing.
  const start = async () => {
    const v = video.current;
    if (!v) return;
    setStatus('loading');
    v.muted = false;
    try {
      await v.play();
      setMuted(false);
    } catch {
      try {
        v.muted = true;
        await v.play();
        setMuted(true);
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

  const enableSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = false;
    setMuted(false);
    v.play().catch(() => {});
  };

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

      {!leaving && muted && status !== 'error' && (
        <button
          onClick={enableSound}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap [@media(max-height:500px)]:bottom-auto [@media(max-height:500px)]:top-4 [@media(max-height:500px)]:left-4 [@media(max-height:500px)]:translate-x-0 rounded-full border border-cyan/70 bg-black/60 px-6 py-3 text-xs tracking-[0.25em] text-cyan backdrop-blur"
        >
          🔊 TAP FOR SOUND
        </button>
      )}

      {!leaving && (
        <button
          onClick={onFinish}
          className="absolute right-4 top-4 rounded-full border border-white/50 bg-black/60 px-5 py-2 text-xs tracking-[0.3em] text-white backdrop-blur hover:border-gold hover:text-gold"
        >
          SKIP
        </button>
      )}
    </div>
  );
}
