// Glass-shatter page change. Runs only when a visitor clicks a nav Link (never on scroll,
// never on browser back/forward). A frosted, cracked glass layer breaks into shards,
// the new page is committed underneath at the midpoint, then the shards clear.
// Falls back to an instant change when reduced motion is on, the browser lacks clip-path,
// or anything throws. A lock stops repeated clicks from stacking transitions.

const COLS = 6, ROWS = 4;
const SHARD_MS = 620;
const COMMIT_AT = 300;
let busy = false;

function canGlass(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (!window.CSS || !CSS.supports('clip-path', 'polygon(0 0, 1px 0, 0 1px)')) return false;
  if (typeof Element.prototype.animate !== 'function') return false;
  return true;
}

type Tri = { pts: [number, number][]; x: number; y: number; w: number; h: number };

// Jittered grid split into triangles: each triangle becomes one shard.
function triangles(W: number, H: number): Tri[] {
  const cw = W / COLS, ch = H / ROWS;
  const grid: [number, number][][] = [];
  for (let r = 0; r <= ROWS; r++) {
    const row: [number, number][] = [];
    for (let c = 0; c <= COLS; c++) {
      const edgeR = r === 0 || r === ROWS, edgeC = c === 0 || c === COLS;
      const jx = edgeC ? 0 : (Math.random() - 0.5) * cw * 0.6;
      const jy = edgeR ? 0 : (Math.random() - 0.5) * ch * 0.6;
      row.push([c * cw + jx, r * ch + jy]);
    }
    grid.push(row);
  }
  const out: Tri[] = [];
  const push = (a: [number, number], b: [number, number], d: [number, number]) => {
    const xs = [a[0], b[0], d[0]], ys = [a[1], b[1], d[1]];
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x || 1, h = Math.max(...ys) - y || 1;
    out.push({ pts: [a, b, d], x, y, w, h });
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c], e = grid[r + 1][c + 1];
      if (Math.random() < 0.5) { push(a, b, e); push(a, e, d); } else { push(a, b, d); push(b, e, d); }
    }
  }
  return out;
}

function crackPath(cx: number, cy: number, W: number, H: number): string {
  let d = '';
  const rays = 9;
  for (let i = 0; i < rays; i++) {
    const ang = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.3;
    const len = Math.max(W, H) * (0.6 + Math.random() * 0.4);
    let x = cx, y = cy;
    d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let s = 0; s < 5; s++) {
      const a = ang + (Math.random() - 0.5) * 0.5;
      x += Math.cos(a) * (len / 5); y += Math.sin(a) * (len / 5);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
}

export function glassNavigate(commit: () => void, origin?: { x: number; y: number }): void {
  if (busy || !canGlass()) { commit(); return; }
  busy = true;
  let overlay: HTMLDivElement | null = null;
  const finish = () => { overlay?.remove(); busy = false; };
  try {
    const W = window.innerWidth, H = window.innerHeight;
    const cx = origin?.x ?? W / 2, cy = origin?.y ?? H / 2;
    overlay = document.createElement('div');
    overlay.className = 'gl-overlay';
    overlay.setAttribute('aria-hidden', 'true');

    const frost = document.createElement('div');
    frost.className = 'gl-frost';
    overlay.appendChild(frost);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'gl-cracks');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', crackPath(cx, cy, W, H));
    svg.appendChild(path);
    overlay.appendChild(svg);

    const shards: HTMLDivElement[] = [];
    for (const t of triangles(W, H)) {
      const s = document.createElement('div');
      s.className = 'gl-shard';
      const pts = t.pts.map(([px, py]) => `${(((px - t.x) / t.w) * 100).toFixed(2)}% ${(((py - t.y) / t.h) * 100).toFixed(2)}%`);
      s.style.left = `${t.x}px`; s.style.top = `${t.y}px`;
      s.style.width = `${t.w}px`; s.style.height = `${t.h}px`;
      s.style.clipPath = `polygon(${pts.join(',')})`;
      (s.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = `polygon(${pts.join(',')})`;
      overlay.appendChild(s);
      shards.push(s);
    }
    document.body.appendChild(overlay);

    const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
    frost.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'forwards', easing: 'ease-out' });
    const len = path.getTotalLength ? path.getTotalLength() : 1000;
    path.style.strokeDasharray = String(len);
    path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 260, fill: 'forwards', easing: ease });

    let committed = false;
    window.setTimeout(() => { committed = true; commit(); }, COMMIT_AT);

    shards.forEach((s, i) => {
      const dx = (Math.random() - 0.5) * W * 0.5 + (i % 2 ? 40 : -40);
      const dy = H * (0.25 + Math.random() * 0.5);
      const rot = (Math.random() - 0.5) * 80;
      s.animate(
        [
          { transform: 'translate3d(0,0,0) rotate(0deg)', opacity: 1 },
          { transform: `translate3d(${dx.toFixed(0)}px, ${dy.toFixed(0)}px, 0) rotate(${rot.toFixed(0)}deg)`, opacity: 0 },
        ],
        { duration: SHARD_MS, delay: 200 + Math.random() * 120, easing: ease, fill: 'forwards' },
      );
    });

    window.setTimeout(() => { if (committed) finish(); }, SHARD_MS + 360);
  } catch {
    finish();
    commit();
  }
}
