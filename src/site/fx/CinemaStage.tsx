import { useEffect, useState } from 'react';

// Cinematic hero panel: a framed window that cross-fades between images with a slow zoom,
// over a blurred copy of the same scene. Inspired by the reference video (framed panel, thin
// top bar, progress line, slide counter). Images are ours; nothing new is claimed.
const SLIDES = [
  { src: '/site/hero-wide.webp', alt: 'AKR Genesis humanoid robot' },
  { src: '/vectra/face.webp', alt: 'VECTRA UNIT A1 head design' },
  { src: '/vectra/side.webp', alt: 'VECTRA UNIT A1 side view' },
  { src: '/research/art/embodied-intelligence.jpg', alt: 'Embodied intelligence artwork' },
];
const STEP_MS = 6000;

export default function CinemaStage() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setIdx((i) => (i + 1) % SLIDES.length);
    }, STEP_MS);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="cin" aria-hidden="true">
      <div className="cin-bg">
        {SLIDES.map((s, i) => (
          <img key={s.src} src={s.src} alt="" className={i === idx ? 'on' : ''} decoding="async" loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
      </div>
      <div className="cin-frame">
        {SLIDES.map((s, i) => (
          <img key={s.src} src={s.src} alt={s.alt} className={`cin-img ${i === idx ? 'on' : ''}`} decoding="async" loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
        <div className="cin-top">
          <span>AKR GENESIS</span>
          <span>0{idx + 1} / 0{SLIDES.length}</span>
        </div>
        <div className="cin-bar"><i key={idx} /></div>
      </div>
    </div>
  );
}
