import { useEffect, useRef } from 'react';
import type { Theme } from './types';

// Procedural, glowing wallpapers drawn with <canvas>. No video or image files.
// Each card's animation runs only while it is on screen, at about 30 fps.
// The phone's reduced-motion setting draws one still frame instead.

type Pal = { a: string; b: string; c: string; glow: string };
const PALETTE: Record<Theme, Pal> = {
  nebula: { a: '#FFD98A', b: '#FFB347', c: '#FFFFFF', glow: '255,217,138' },
  orbit: { a: '#FF4D2D', b: '#FF8A5C', c: '#FFD2C2', glow: '255,77,45' },
  ascend: { a: '#00D2FF', b: '#FF4D2D', c: '#9FF3FF', glow: '0,210,255' },
  topo: { a: '#FFB347', b: '#FFD36B', c: '#FF7A3D', glow: '255,179,71' },
  glassblocks: { a: '#00D2FF', b: '#FF4D2D', c: '#B6F0FF', glow: '0,210,255' },
  orbitals: { a: '#00D2FF', b: '#FFB23F', c: '#E6F9FF', glow: '0,210,255' },
  manifesto: { a: '#00E5A0', b: '#00D2FF', c: '#E9FFF7', glow: '0,229,160' },
};

// A soft glow dot, drawn once and reused for every particle (cheap on low-end phones).
function glowSprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  grd.addColorStop(0, `rgba(${rgb},1)`);
  grd.addColorStop(0.25, `rgba(${rgb},0.55)`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, 48, 48);
  return c;
}

type Ctx = CanvasRenderingContext2D;
type Frame = (ctx: Ctx, w: number, h: number, t: number, sprite: HTMLCanvasElement) => void;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 17.3) * 43758.5453; return x - Math.floor(x); };

function fade(ctx: Ctx, w: number, h: number, a = 0.22) {
  ctx.globalCompositeOperation = 'source-over';
  // lower fade = longer glowing trails (more visible motion)
  ctx.fillStyle = `rgba(10,10,13,${a * 0.6})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
}

function dot(ctx: Ctx, s: HTMLCanvasElement, x: number, y: number, r: number, alpha: number) {
  ctx.globalAlpha = Math.min(1, alpha * 1.35);
  const rr = r * 1.25;
  ctx.drawImage(s, x - rr, y - rr, rr * 2, rr * 2);
}

const FRAMES: Record<Theme, (pal: Pal, w: number, h: number) => Frame> = {
  // Golden nebula: particles on two swirling arms with a pulsing core.
  nebula: (_pal: Pal, w: number, _h: number) => {
    const N = w < 500 ? 220 : 340;
    const P = Array.from({ length: N }, (_, i) => ({ r: 0.1 + rnd(i) * 0.9, arm: i % 2, p: rnd(i + 9) * 6.28, s: 0.4 + rnd(i + 3) * 0.6 }));
    return (ctx, W, H, t, sp) => {
      fade(ctx, W, H, 0.18);
      const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.42;
      const core = 0.6 + 0.4 * Math.sin(t * 1.6);
      dot(ctx, sp, cx, cy, R * 0.35 * core, 0.55);
      for (const p of P) {
        const a = p.p + t * 0.35 * p.s + p.arm * Math.PI + p.r * 3;
        const rr = p.r * R;
        dot(ctx, sp, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.6, 2 + p.s * 3, 0.5 + 0.5 * p.s);
      }
      ctx.globalAlpha = 1;
    };
  },
  // Human-robot wireframe with orbiting sensor rings and travelling pulses.
  orbit: (pal: Pal, _w: number, _h: number) => (ctx, W, H, t, sp) => {
    fade(ctx, W, H, 0.2);
    const cx = W / 2, cy = H * 0.52, s = Math.min(W, H) * 0.2;
    ctx.strokeStyle = pal.a; ctx.lineWidth = 1.3; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(cx, cy - s * 1.05, s * 0.22, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.5, cy - s * 0.7); ctx.lineTo(cx + s * 0.5, cy - s * 0.7); ctx.lineTo(cx + s * 0.35, cy + s * 0.6); ctx.lineTo(cx - s * 0.35, cy + s * 0.6); ctx.closePath(); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (0.35 + k * 0.18) + k);
      ctx.strokeStyle = k ? pal.b : pal.a; ctx.globalAlpha = 0.55;
      const rx = s * (1.2 + k * 0.25), ry = s * (0.45 + k * 0.1);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.283); ctx.stroke();
      const a = t * 2 + k * 2;
      dot(ctx, sp, Math.cos(a) * rx, Math.sin(a) * ry, 6, 1);
      ctx.restore();
    }
    dot(ctx, sp, cx, cy - s * 0.1, s * 0.9, 0.22 + 0.08 * Math.sin(t * 2));
    ctx.globalAlpha = 1;
  },
  // Cyan and coral light-streaks rising like data.
  ascend: (pal: Pal, w: number, _h: number) => {
    const N = w < 500 ? 60 : 96;
    const S = Array.from({ length: N }, (_, i) => ({ x: rnd(i + 2), y: rnd(i + 40), v: 0.4 + rnd(i + 5) * 0.9, c: i % 4 === 0 }));
    return (ctx, W, H, t, sp) => {
      fade(ctx, W, H, 0.2);
      for (const s of S) {
        const y = ((s.y - t * 0.12 * s.v) % 1 + 1) % 1 * H;
        const x = s.x * W;
        const g = ctx.createLinearGradient(x, y, x, y + 70);
        const col = s.c ? '255,77,45' : pal.glow;
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},0.75)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70); ctx.stroke();
        dot(ctx, sp, x, y + 70, 5, 0.9);
      }
      ctx.globalAlpha = 1;
    };
  },
  // Topographic wave mesh of fine orange and gold particles.
  topo: (_pal: Pal, _w: number, _h: number) => (ctx, W, H, t, sp) => {
    fade(ctx, W, H, 0.25);
    const cols = W < 500 ? 36 : 56, rows = W < 500 ? 18 : 28;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c / (cols - 1)) * W;
      const y = H * 0.18 + (r / (rows - 1)) * H * 0.7;
      const z = Math.sin(c * 0.42 + t * 1.3) * 12 + Math.cos(r * 0.55 - t * 0.9) * 9;
      dot(ctx, sp, x, y + z, 2.2, 0.35 + 0.35 * Math.abs(Math.sin(c * 0.3 + t)));
    }
    ctx.globalAlpha = 1;
  },
  // Isometric glass blocks rising and falling in layers.
  glassblocks: (pal: Pal, _w: number, _h: number) => (ctx, W, H, t) => {
    fade(ctx, W, H, 0.25);
    const s = Math.min(W, H) * 0.11;
    for (let i = 0; i < 6; i++) {
      const x = W * (0.16 + i * 0.13), y = H * (0.55 + 0.04 * Math.sin(t * 0.9 + i)) + (i % 2 ? 18 : -10);
      const up = Math.sin(t * 0.8 + i) * 6;
      const top = i % 2 ? pal.a : pal.b;
      ctx.globalAlpha = 0.5; ctx.fillStyle = top;
      ctx.beginPath(); ctx.moveTo(x, y - s + up); ctx.lineTo(x + s, y - s / 2 + up); ctx.lineTo(x + s, y + s / 2 + up); ctx.lineTo(x, y + s + up); ctx.lineTo(x - s, y + s / 2 + up); ctx.lineTo(x - s, y - s / 2 + up); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = pal.c; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  // Intersecting cyan and amber orbital light trails.
  orbitals: (pal: Pal, _w: number, _h: number) => (ctx, W, H, t, sp) => {
    fade(ctx, W, H, 0.22);
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.4;
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.25 + k * 0.6);
      const rx = R * (1 - k * 0.12), ry = R * 0.36 * (1 + k * 0.1);
      ctx.strokeStyle = k % 2 ? pal.b : pal.a; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.283); ctx.stroke();
      const a = t * (1.2 + k * 0.2);
      dot(ctx, sp, Math.cos(a) * rx, Math.sin(a) * ry, 7, 1);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
  // Flagship audio-style waveform, bright and layered.
  manifesto: (pal: Pal, _w: number, _h: number) => (ctx, W, H, t) => {
    fade(ctx, W, H, 0.2);
    const mid = H / 2;
    for (let line = 0; line < 26; line++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const k = x / W;
        const env = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 0.8 + k * 3));
        const y = mid + Math.sin(k * 28 + t * 2.2 + line * 0.3) * env * H * (0.035 + line * 0.011) * (line % 2 ? -1 : 1);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = line % 3 ? pal.a : pal.b; ctx.globalAlpha = 0.28 + line * 0.035; ctx.lineWidth = 1.4;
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
    const sprite = glowSprite(pal.glow);
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 1, h = 1, dpr = 1, draw = FRAMES[theme](pal, w, h);
    let raf = 0, last = 0, visible = true;
    const t0 = performance.now();

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0a0a0d'; ctx.fillRect(0, 0, w, h);
      draw = FRAMES[theme](pal, w, h);
    };
    const frame = (now: number) => {
      if (!visible) { raf = 0; return; }
      if (now - last >= 33) {
        last = now;
        draw(ctx, w, h, ((now - t0) / 1000) * speed, sprite);
      }
      raf = requestAnimationFrame(frame);
    };
    size();
    if (reduce) { draw(ctx, w, h, 1.4, sprite); return; }
    const ro = new ResizeObserver(() => size());
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [theme, speed]);

  return <canvas ref={ref} className="rw-canvas" aria-hidden="true" />;
}
