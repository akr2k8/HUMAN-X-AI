import { useEffect, useRef } from 'react';

/**
 * Animated HUMAN X AI world. One painted image plus light, cloud, water,
 * waterfall and star effects placed by percentage of the image, so they
 * stay lined up on any screen. No characters.
 */
export default function Scene({ entering }: { entering: boolean }) {
  const stars = useRef<HTMLCanvasElement>(null);

  // Scroll depth: sets --p (0 to 1) on the page. Cheap, one write per frame.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, window.scrollY / max);
      document.documentElement.style.setProperty('--p', p.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Twinkling stars on a small canvas over the sky.
  useEffect(() => {
    const canvas = stars.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = 960;
    const H = 340;
    canvas.width = W;
    canvas.height = H;
    const list = Array.from({ length: 140 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H * Math.random(),
      r: Math.random() * 1.1 + 0.3,
      s: Math.random() * 2 + 0.6,
      o: Math.random() * 6.28,
    }));
    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (const s of list) {
        const a = still ? 0.6 : 0.35 + 0.5 * Math.abs(Math.sin(t / 1000 / s.s + s.o));
        ctx.fillStyle = `rgba(255,248,230,${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.28);
        ctx.fill();
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden="true" className="scene-fixed">
      <div className={entering ? 'scene-camera scene-entering' : 'scene-camera'}>
        <div className="scene-stage">
          <img src="/images/home-scene.webp" alt="" className="scene-img" decoding="async" />
          <canvas ref={stars} className="scene-stars" />
          <div className="fx fx-cloud fx-cloud-a" />
          <div className="fx fx-cloud fx-cloud-b" />
          <div className="fx fx-sun" />
          <div className="fx fx-mist" />
          <div className="fx fx-water" />
          <div className="fx fx-fall fx-fall-a" />
          <div className="fx fx-fall fx-fall-b" />
          <div className="fx fx-fall fx-fall-c" />
          <div className="fx fx-drone fx-drone-a" />
          <div className="fx fx-drone fx-drone-b" />
        </div>
        <div className="scene-shade" />
        <div className="scene-tint" />
        <div className="scene-dim" />
      </div>
      {[2, 4, 5].map((n) => (
        <div key={n} className={`bd bd-${n}`}>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/layer${n}-tall.webp`} />
            <img src={`/images/layer${n}-wide.webp`} alt="" className="bd-img" decoding="async" />
          </picture>
          <div className="bd-fx bd-fx-a" />
          <div className="bd-fx bd-fx-b" />
          <div className="bd-dust" />
          <div className="bd-shade" />
        </div>
      ))}
      {entering && <div className="scene-flash" />}
    </div>
  );
}
