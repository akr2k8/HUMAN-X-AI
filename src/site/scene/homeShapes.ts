// Point layouts for the homepage particle morph. Four shapes, one per scroll section.
// Each shape is a Float32Array of xyz triples, length = count * 3.

export const SHAPE_COUNT = 4;

export function buildShapes(count: number): Float32Array[] {
  const sphere = new Float32Array(count * 3);
  const torus = new Float32Array(count * 3);
  const wave = new Float32Array(count * 3);
  const helix = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;

    // Sphere
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const R = 2.6;
    sphere[i3] = R * s * Math.cos(t);
    sphere[i3 + 1] = R * u;
    sphere[i3 + 2] = R * s * Math.sin(t);

    // Torus
    const a = Math.random() * Math.PI * 2;
    const b = Math.random() * Math.PI * 2;
    const ring = 3 + 0.8 * Math.cos(b);
    torus[i3] = ring * Math.cos(a);
    torus[i3 + 1] = 0.8 * Math.sin(b);
    torus[i3 + 2] = ring * Math.sin(a);

    // Wave plane
    const gx = (Math.random() - 0.5) * 9;
    const gz = (Math.random() - 0.5) * 9;
    wave[i3] = gx;
    wave[i3 + 1] = Math.sin(gx * 1.2) * Math.cos(gz * 1.2) * 0.6;
    wave[i3 + 2] = gz;

    // Double helix
    const k = Math.random();
    const along = (k - 0.5) * 8;
    const strand = i % 2 === 0 ? 0 : Math.PI;
    const phase = along * 1.4 + strand;
    helix[i3] = 1.6 * Math.cos(phase) + (Math.random() - 0.5) * 0.15;
    helix[i3 + 1] = along;
    helix[i3 + 2] = 1.6 * Math.sin(phase) + (Math.random() - 0.5) * 0.15;
  }
  return [sphere, torus, wave, helix];
}
