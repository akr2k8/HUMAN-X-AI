import { useEffect, useRef } from 'react';
import type { Theme } from './types';

// Lightweight procedural wallpapers drawn with <canvas>. No video or image files.
// Each theme is drawn only while its card is on screen, at most ~30 frames per second,
// and a single still frame is drawn when the phone asks for reduced motion.

type Accent = { a: string; b: string; c: string };
const PALETTE: Record<Theme, Accent> = {
  nebula: { a: '#FFE9B0', b: '#FFC861', c: '#FFFFFF' },
  orbit: { a: '#FF4D2D', b: '#FF8A5C', c: '#FFD2C2' },
  ascend: { a: '#00D2FF', b: '#FF4D2D', c: '#9FF3FF' },
  topo: { a: '#FFB347', b: '#FFD36B', c: '#FF7A3D' },
  glassblocks: { a: '#00D2FF', b: '#FF4D2D', c: '#B6F0FF' },
  orbitals: { a: '#00D2FF', b: '#FFB23F', c: '#E6F9FF' },
  manifesto: { a: '#00E5A0', b: '#00D2FF', c: '#E9FFF7' },
};

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function particles(_theme: Theme, w: number, h: number) {
  const n = w < 500 ? 70 : 110;
  return Array.from({ length: n }, (_, i) => ({ x: rnd(i + 1) * w, y: rnd(i + 91) * h, s: rnd(i + 7), p: rnd(i + 3) * Math.PI * 2 }));
}

const DRAW: Record<Theme, (pal: Accent, st: { pts: ReturnType<typeof particles> }) => Draw> = {
  // Swirling golden-white nebula / helix.
  nebula: (pal, st) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.35)'; ctx.fillRect(0, 0, w, h);
    st.pts.forEach((p, i) => {
      const ang = p.p + t * (0.25 + p.s * 0.5);
      const r = (0.15 + 0.35 * p.s) * Math.min(w, h);
      const x = w / 2 + Math.cos(ang) * r * (1 + 0.2 * Math.sin(t + i));
      const y = h / 2 + Math.sin(ang * 1.3) * r * 0.55;
      ctx.fillStyle = i % 3 ? pal.a : pal.c; ctx.globalAlpha = 0.25 + 0.6 * p.s;
      ctx.beginPath(); ctx.arc(x, y, 0.8 + p.s * 1.8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  },
  // Human-robot silhouette wireframe with orbiting sensor rings.
  orbit: (pal) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.3)'; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.52, s = Math.min(w, h) * 0.22;
    ctx.strokeStyle = pal.a; ctx.lineWidth = 1; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(cx, cy - s * 1.05, s * 0.22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.5, cy - s * 0.7); ctx.lineTo(cx + s * 0.5, cy - s * 0.7); ctx.lineTo(cx + s * 0.35, cy + s * 0.6); ctx.lineTo(cx - s * 0.35, cy + s * 0.6); ctx.closePath(); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.4 + k * 0.2) + k);
      ctx.globalAlpha = 0.5; ctx.strokeStyle = k ? pal.b : pal.a;
      ctx.beginPath(); ctx.ellipse(0, 0, s * (1.2 + k * 0.25), s * (0.45 + k * 0.1), 0, 0, Math.PI * 2); ctx.stroke();
      const dx = Math.cos(t * 2 + k) * s * (1.2 + k * 0.25), dy = Math.sin(t * 2 + k) * s * (0.45 + k * 0.1);
      ctx.globalAlpha = 1; ctx.fillStyle = pal.c; ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
  // Vertical ascending cyan and coral light-streaks.
  ascend: (pal, st) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.35)'; ctx.fillRect(0, 0, w, h);
    st.pts.forEach((p, i) => {
      const y = ((p.y - t * (30 + p.s * 60)) % h + h) % h;
      ctx.strokeStyle = i % 4 === 0 ? pal.b : pal.a; ctx.globalAlpha = 0.25 + p.s * 0.5;
      ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x, y + 18 + p.s * 40); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  },
  // Flowing topographic wave mesh of fine orange and gold particles.
  topo: (pal) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.3)'; ctx.fillRect(0, 0, w, h);
    const cols = w < 500 ? 26 : 40, rows = w < 500 ? 14 : 20;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c / (cols - 1)) * w, y = h * 0.2 + (r / (rows - 1)) * h * 0.7;
      const z = Math.sin(c * 0.45 + t * 1.2) * 10 + Math.cos(r * 0.6 - t) * 8;
      ctx.fillStyle = (r + c) % 3 ? pal.a : pal.b; ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(x, y + z, 1.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  // Isometric glass blocks with cyan and coral architectural layers.
  glassblocks: (pal) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.3)'; ctx.fillRect(0, 0, w, h);
    const s = Math.min(w, h) * 0.12;
    for (let i = 0; i < 5; i++) {
      const x = w * (0.2 + i * 0.15), y = h * (0.55 + 0.05 * Math.sin(t + i));
      const up = Math.sin(t * 0.8 + i) * 6;
      ctx.globalAlpha = 0.45; ctx.fillStyle = i % 2 ? pal.a : pal.b;
      ctx.beginPath(); ctx.moveTo(x, y - s + up); ctx.lineTo(x + s, y - s / 2 + up); ctx.lineTo(x + s, y + s / 2 + up); ctx.lineTo(x, y + s + up); ctx.lineTo(x - s, y + s / 2 + up); ctx.lineTo(x - s, y - s / 2 + up); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = pal.c; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  // Intersecting cyan and amber orbital light trails.
  orbitals: (pal) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.28)'; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.38;
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.3 + k * (Math.PI / 4));
      ctx.strokeStyle = k % 2 ? pal.b : pal.a; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, 0, R * (1 - k * 0.12), R * 0.35 * (1 + k * 0.1), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
  // Audio-style waveform for the flagship manifesto card.
  manifesto: (pal) => (ctx, w, h, t) => {
    ctx.fillStyle = 'rgba(13,13,15,0.35)'; ctx.fillRect(0, 0, w, h);
    const mid = h / 2;
    for (let line = 0; line < 14; line++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const k = x / w;
        const env = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 0.7 + k * 3));
        const y = mid + Math.sin(k * 26 + t * 2 + line * 0.3) * env * h * (0.04 + line * 0.012) * (line % 2 ? -1 : 1);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = line % 3 ? pal.a : pal.b; ctx.globalAlpha = 0.25 + line * 0.04; ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};

export default function Wallpaper({ theme, speed = 1 }: { theme: Theme; speed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pal = PALETTE[theme];
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = 1, pts = particles(theme, 300, 300);
    let draw = DRAW[theme](pal, { pts });
    let raf = 0, last = 0, visible = true, t0 = performance.now();

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = particles(theme, w, h);
      draw = DRAW[theme](pal, { pts });
    };
    const frame = (now: number) => {
      if (!visible) { raf = 0; return; }
      if (now - last >= 33) { // about 30 frames per second keeps phones cool
        last = now;
        ctx.clearRect(0, 0, w, h);
        draw(ctx, w, h, ((now - t0) / 1000) * speed);
      }
      raf = requestAnimationFrame(frame);
    };
    size();
    if (reduce) { draw(ctx, w, h, 1.2); return; }

    const ro = new ResizeObserver(() => { size(); if (!raf && visible) raf = requestAnimationFrame(frame); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }, { threshold: 0 });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [theme, speed]);

  return <canvas ref={ref} className="rw-canvas" aria-hidden="true" />;
}
