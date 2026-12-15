import { useEffect, useRef, useState } from 'react';

const VIDEO_SRC = '/videos/intro.mp4';

type Status = 'ready' | 'loading' | 'playing' | 'error';

export default function Intro({ onFinish }: { onFinish: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>('ready');

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  // Sound is only allowed after a tap, so playback starts from a button.
  // A failure shows the error screen. It never counts as finishing the film.
  const play = () => {
    setStatus('loading');
    video.current?.play().catch(() => setStatus('error'));
  };

  const retry = () => {
    video.current?.load();
    play();
  };

  const button =
    'rounded-full border border-gold px-8 py-4 font-display tracking-widest text-gold transition hover:bg-gold hover:text-void';

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <video
        ref={video}
        src={VIDEO_SRC}
        className="h-full w-full object-contain"
        preload="metadata"
        playsInline
        onPlaying={() => setStatus('playing')}
        onWaiting={() => setStatus('loading')}
        onEnded={onFinish}
        onError={() => setStatus('error')}
      />

      {status === 'ready' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 bg-void">
          <p className="text-xs tracking-[0.4em] text-cyan">AKR GENESIS</p>
          <button onClick={play} className={button}>
            BEGIN EXPERIENCE
          </button>
          <p className="text-xs text-white/50">Best with sound on</p>
        </div>
      )}

      {status === 'loading' && (
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm text-white/70">
          Loading…
        </p>
      )}

      {status === 'error' && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-void px-6 text-center">
          <p>The introduction film couldn’t be played.</p>
          <button onClick={retry} className={button}>
            RETRY
          </button>
        </div>
      )}

      <button
        onClick={onFinish}
        className="absolute right-4 top-4 rounded-full bg-black/50 px-4 py-2 text-sm text-white/80"
      >
        {status === 'error' ? 'Skip Introduction' : 'Skip'}
      </button>
    </div>
  );
}
