// Glass shatter for the main call-to-action buttons (Meet ORIS, Explore Research, Guides).
// 1) White crack lines spread from the click point (~0.3s).
// 2) The visible page breaks into 30-45 irregular shards (random convex polygons).
// 3) The next page is already committed behind; shards fall with gravity, spin in 3D,
//    catch a white edge highlight and fade out over ~1.2s.
// Plain DOM + Web Animations API. No library. Turn off with SHATTER_ON = false.
// Reduced motion: no shards, just a short soft fade of the new page.

export const SHATTER_ON = true;

export const SHARDS_MIN = 30, SHARDS_MAX = 45;
const CRACK_MS = 300, FALL_MS = 1200;
let busy = false;

export type P = [number, number];

function area(poly: P[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

function centroid(poly: P[]): P {
  let x = 0, y = 0;
  for (const [px, py] of poly) { x += px; y += py; }
  return [x / poly.length, y / poly.length];
}

// Keep the part of the polygon where nx*x + ny*y <= c (Sutherland-Hodgman).
function clip(poly: P[], nx: number, ny: number, c: number): P[] {
  const out: P[] = [];
  const f = (p: P) => nx * p[0] + ny * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i], nxt = poly[(i + 1) % poly.length];
    const fc = f(cur), fn = f(nxt);
    if (fc <= 0) out.push(cur);
    if ((fc < 0 && fn > 0) || (fc > 0 && fn < 0)) {
      const t = fc / (fc - fn);
      out.push([cur[0] + (nxt[0] - cur[0]) * t, cur[1] + (nxt[1] - cur[1]) * t]);
    }
  }
  return out;
}

export function makeShards(W: number, H: number, count?: number): P[][] {
  const target = count ?? SHARDS_MIN + Math.floor(Math.random() * (SHARDS_MAX - SHARDS_MIN + 1));
  let polys: P[][] = [[[0, 0], [W, 0], [W, H], [0, H]]];
  let guard = 0;
  while (polys.length < target && guard++ < 400) {
    polys.sort((a, b) => area(b) - area(a));
    const big = polys.shift()!;
    const [cx, cy] = centroid(big);
    const ang = Math.random() * Math.PI;
    const nx = Math.cos(ang), ny = Math.sin(ang);
    const off = (Math.random() - 0.5) * Math.sqrt(area(big)) * 0.5;
    const c = nx * cx + ny * cy + off;
    const a = clip(big, nx, ny, c), b = clip(big, -nx, -ny, -c);
    if (a.length >= 3 && b.length >= 3 && area(a) > 300 && area(b) > 300) {
      polys.push(a, b);
    } else {
      polys.push(big);
    }
  }
  return polys;
}

function crackLines(cx: number, cy: number, W: number, H: number): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'sh-cracks');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const rays = 11;
  for (let i = 0; i < rays; i++) {
    const path = document.createElementNS(NS, 'path');
    let d = `M${cx.toFixed(1)} ${cy.toFixed(1)}`;
    const ang = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.25;
    const len = Math.max(W, H) * (0.45 + Math.random() * 0.35);
    let x = cx, y = cy;
    for (let s = 1; s <= 4; s++) {
      const a = ang + (Math.random() - 0.5) * 0.35;
      x += Math.cos(a) * (len / 4); y += Math.sin(a) * (len / 4);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

// One trimmed copy of the visible viewport, built once. Each shard clones this small snapshot instead of
// the whole page, which is what made the click handler slow on phones.
function buildSnapshot(site: HTMLElement, H: number): HTMLElement {
  // Walk down through single-child wrappers so we trim the real content level.
  let depth = 0, level: HTMLElement = site;
  while (level.children.length === 1 && level.children[0] instanceof HTMLElement) { level = level.children[0] as HTMLElement; depth++; }
  const offscreen = Array.from(level.children).map((k) => {
    const r = (k as HTMLElement).getBoundingClientRect();
    return r.bottom < -40 || r.top > H + 40;
  });
  const snap = site.cloneNode(true) as HTMLElement;
  let cur: HTMLElement = snap;
  for (let i = 0; i < depth; i++) cur = cur.children[0] as HTMLElement;
  Array.from(cur.children).forEach((k, i) => { if (offscreen[i]) k.remove(); });

  snap.classList.add('sh-shot');
  snap.removeAttribute('id');
  snap.querySelectorAll('canvas').forEach((c) => ((c as HTMLElement).style.visibility = 'hidden'));
  snap.querySelectorAll<HTMLElement>('.fx, .rv, .rv-g').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; el.style.filter = 'none'; });
  snap.querySelectorAll<HTMLElement>('.sh-copy > *, .sh-cta a').forEach((el) => { el.style.animation = 'none'; el.style.opacity = '1'; });
  snap.querySelectorAll<HTMLElement>('*').forEach((el) => { el.style.backdropFilter = 'none'; el.style.setProperty('-webkit-backdrop-filter', 'none'); el.style.filter = 'none'; el.style.animation = 'none'; el.style.transition = 'none'; });
  snap.style.height = `${H}px`;
  snap.style.overflow = 'hidden';
  snap.style.animation = 'none';
  snap.style.opacity = '1';
  snap.style.visibility = 'visible';
  snap.style.background = getComputedStyle(site).backgroundColor || '#101012';
  return snap;
}

export function shatterNavigate(commit: () => void, origin?: { x: number; y: number }): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = typeof Element.prototype.animate === 'function';
  if (!SHATTER_ON || busy || !canAnimate) { commit(); return; }

  // Phones and weak devices get a quick fade instead of the shard animation: the page swap while shards are
  // on screen is too heavy for them and makes the screen hang.
  const weak = window.innerWidth < 800 || (navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  if (weak) {
    commit();
    document.querySelector('.site')?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    return;
  }

  if (reduce) {
    commit();
    document.querySelector('.site')?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    return;
  }

  busy = true;
  let overlay: HTMLDivElement | null = null;
  const finish = () => { overlay?.remove(); busy = false; };

  try {
    const W = window.innerWidth, H = window.innerHeight;
    const cx = origin?.x ?? W / 2, cy = origin?.y ?? H / 2;
    const site = document.querySelector('.site') as HTMLElement | null;
    if (!site) { commit(); busy = false; return; }
    const scrollY = window.scrollY;

    overlay = document.createElement('div');
    overlay.className = 'sh-shatter';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);

    const cracks = crackLines(cx, cy, W, H);
    overlay.appendChild(cracks);
    (Array.from(cracks.querySelectorAll('path')) as SVGPathElement[]).forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = String(len);
      p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: CRACK_MS, fill: 'forwards', easing: 'ease-out' });
    });

    const polys = makeShards(W, H);
    const maxDist = Math.hypot(W, H);
    const NS = 'http://www.w3.org/2000/svg';
    const pieces: { el: HTMLDivElement; cx: number; cy: number }[] = [];
    const snap = buildSnapshot(site, H);
    for (const poly of polys) {
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      const bx = Math.min(...xs), by = Math.min(...ys);
      const bw = Math.max(1, Math.max(...xs) - bx), bh = Math.max(1, Math.max(...ys) - by);
      const [pcx, pcy] = centroid(poly);

      const piece = document.createElement('div');
      piece.className = 'sh-piece';
      piece.style.left = `${bx}px`; piece.style.top = `${by}px`;
      piece.style.width = `${bw}px`; piece.style.height = `${bh}px`;
      piece.style.transformOrigin = `${pcx - bx}px ${pcy - by}px`;

      const clipLayer = document.createElement('div');
      clipLayer.className = 'sh-clip';
      const clipPts = poly.map(([px, py]) => `${(px - bx).toFixed(1)}px ${(py - by).toFixed(1)}px`).join(',');
      clipLayer.style.clipPath = `polygon(${clipPts})`;
      (clipLayer.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = `polygon(${clipPts})`;

      const copy = snap.cloneNode(true) as HTMLElement;
      copy.style.top = `${-scrollY - by}px`;
      copy.style.left = `${-bx}px`;
      copy.style.width = `${W}px`;
      clipLayer.appendChild(copy);
      piece.appendChild(clipLayer);

      const edge = document.createElementNS(NS, 'svg');
      edge.setAttribute('class', 'sh-edge');
      edge.setAttribute('viewBox', `0 0 ${bw} ${bh}`);
      const outline = document.createElementNS(NS, 'polygon');
      outline.setAttribute('points', poly.map(([px, py]) => `${(px - bx).toFixed(1)},${(py - by).toFixed(1)}`).join(' '));
      edge.appendChild(outline);
      piece.appendChild(edge);

      overlay.appendChild(piece);
      pieces.push({ el: piece, cx: pcx, cy: pcy });
    }

    // Next page is committed behind the shards; it shows as they fall away.
    window.setTimeout(() => commit(), CRACK_MS - 20);

    const ease = 'cubic-bezier(0.55, 0, 0.9, 0.5)';
    pieces.forEach((pc) => {
      const dist = Math.hypot(pc.cx - cx, pc.cy - cy) / maxDist;
      const delay = CRACK_MS + dist * 120;
      const dx = (pc.cx - W / 2) * 0.12 + (Math.random() - 0.5) * 60;
      const dy = H * (0.6 + Math.random() * 0.35);
      const rx = (Math.random() - 0.5) * 70, ry = (Math.random() - 0.5) * 70, rz = (Math.random() - 0.5) * 36;
      const tz = -(Math.random() * 120);
      pc.el.animate(
        [
          { transform: 'translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg)', opacity: 1 },
          { transform: `translate3d(${dx.toFixed(0)}px, ${dy.toFixed(0)}px, ${tz.toFixed(0)}px) rotateX(${rx.toFixed(0)}deg) rotateY(${ry.toFixed(0)}deg) rotateZ(${rz.toFixed(0)}deg)`, opacity: 1, offset: 0.8 },
          { transform: `translate3d(${dx.toFixed(0)}px, ${(dy * 1.08).toFixed(0)}px, ${tz.toFixed(0)}px) rotateX(${rx.toFixed(0)}deg) rotateY(${ry.toFixed(0)}deg) rotateZ(${rz.toFixed(0)}deg)`, opacity: 0 },
        ],
        { duration: FALL_MS, delay, easing: ease, fill: 'both' },
      );
    });

    window.setTimeout(finish, CRACK_MS + 120 + FALL_MS + 60);
  } catch {
    finish();
    commit();
  }
}
