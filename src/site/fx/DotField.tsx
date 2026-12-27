import { useEffect, useRef } from 'react';

// Canvas dot field: a cloud of glowing dots that drift, gather toward the cursor, and breathe.
// Runs as a background layer. Pauses when off-screen, and is a still frame for reduced motion.
export default function DotField({ color = '130,255,120', density = 14000, className = '' }: { color?: string; density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, visible = true;
    let pts: { x: number; y: number; ox: number; oy: number; vx: number; vy: number; r: number; p: number }[] = [];
    const mouse = { x: -9999, y: -9999, on: false };

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(900, Math.max(120, Math.round((w * h) / density)));
      pts = Array.from({ length: n }, () => {
        const x = Math.random() * w, y = Math.random() * h;
        return { x, y, ox: x, oy: y, vx: 0, vy: 0, r: Math.random() * 1.4 + 0.4, p: Math.random() * Math.PI * 2 };
      });
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        // slow drift around an anchor point
        const dx = Math.cos(t * 0.0004 + p.p) * 10, dy = Math.sin(t * 0.0005 + p.p) * 10;
        let tx = p.ox + dx, ty = p.oy + dy;
        // gather toward the cursor
        if (mouse.on) {
          const mx = mouse.x - p.x, my = mouse.y - p.y, d = Math.hypot(mx, my);
          if (d < 160) { tx += mx * 0.25 * (1 - d / 160); ty += my * 0.25 * (1 - d / 160); }
        }
        p.vx += (tx - p.x) * 0.02; p.vy += (ty - p.y) * 0.02;
        p.vx *= 0.82; p.vy *= 0.82;
        p.x += p.vx; p.y += p.vy;
        const a = 0.35 + 0.35 * Math.sin(t * 0.002 + p.p);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      raf = requestAnimationFrame(loop);
    };

    size();
    if (reduce) { draw(0); }
    else raf = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(canvas);
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    };
    const onLeave = () => { mouse.on = false; };
    const onResize = () => size();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [color, density]);

  return <canvas ref={ref} className={`dotfield ${className}`} aria-hidden="true" />;
}
