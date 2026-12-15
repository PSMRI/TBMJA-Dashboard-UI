/**
 * Draws a synthetic chest radiograph into a canvas so the viewer has something
 * real to operate on before the API exists. It is NOT a patient image and is
 * watermarked as such on the canvas itself — a plausible-looking chest X-ray in
 * a TB product is exactly the kind of thing that ends up screenshotted into a
 * deck and mistaken for a real study.
 *
 * It writes 16-bit-style intensities into an ImageData buffer, so the window
 * width / centre controls act on pixel values the same way they will on real
 * DICOM pixel data.
 */

function hash(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 0..1 ramp, so structures fade rather than cut off at hard edges. */
function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/** Raw intensities, in roughly Hounsfield-like range (-1000 air .. 1000 bone). */
export function synthesisePixels(size: number, seed: string, suggestive: boolean): Float32Array {
  const r = hash(seed);
  const px = new Float32Array(size * size);

  // Fixed anatomy jitter per study, so the same beneficiary always renders the same.
  const lungTop = 0.26 + r() * 0.02;
  const lungBottom = 0.70 + r() * 0.03;
  const lungSpread = 0.175 + r() * 0.015;
  const opacityX = 0.34 + r() * 0.03;
  const opacityY = 0.32 + r() * 0.03;
  const noise = () => (r() - 0.5) * 42;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size, ny = y / size;
      let v = -980; // air outside the patient

      // Thorax: taller than wide, narrowing at the shoulders.
      const shoulder = smooth(0.1, 0.26, ny);
      const halfWidth = (0.3 + 0.12 * shoulder) * (1 - 0.18 * smooth(0.78, 1.0, ny));
      const dx = Math.abs(nx - 0.5);
      const inBody = dx < halfWidth && ny > 0.1 && ny < 0.97;
      if (!inBody) { px[y * size + x] = v + noise(); continue; }

      // Soft tissue, denser towards the edges where the beam passes through more.
      v = -150 + 240 * smooth(halfWidth * 0.55, halfWidth, dx);

      // Lung fields — two air-filled ellipses either side of the mediastinum.
      for (const side of [-1, 1]) {
        const cxLung = 0.5 + side * lungSpread;
        const lx = (nx - cxLung) / 0.135;
        const ly = (ny - (lungTop + lungBottom) / 2) / ((lungBottom - lungTop) / 2);
        const d = lx * lx + ly * ly;
        if (d < 1.25) v -= 680 * (1 - smooth(0.55, 1.25, d));
      }

      // Heart, sitting left of midline (patient left = image right).
      const hx = (nx - 0.565) / 0.125, hy = (ny - 0.60) / 0.155;
      const hd = hx * hx + hy * hy;
      if (hd < 1.3) v += 300 * (1 - smooth(0.6, 1.3, hd));

      // Mediastinum and trachea.
      const med = 1 - smooth(0.02, 0.07, dx);
      v += 260 * med * smooth(0.18, 0.3, ny);
      if (dx < 0.012 && ny > 0.16 && ny < 0.33) v -= 420; // trachea is air

      // Ribs: arcs that sweep down and out from the spine.
      for (let i = 0; i < 9; i++) {
        const originY = lungTop - 0.02 + i * 0.052;
        for (const side of [-1, 1]) {
          const t = (nx - 0.5) * side;
          if (t < 0) continue;
          const arc = originY + t * 0.42 + t * t * 1.5;
          const dist = Math.abs(ny - arc);
          if (dist < 0.009) v += 330 * (1 - dist / 0.009);
        }
      }

      // Spine: vertebral bodies with darker disc spaces between them.
      if (dx < 0.032) {
        const vert = Math.abs(Math.sin((ny - 0.18) * Math.PI / 0.045));
        v += 300 * (1 - smooth(0.0, 0.032, dx)) * (0.45 + 0.55 * vert);
      }

      // Clavicles.
      for (const side of [-1, 1]) {
        const t = (nx - 0.5) * side;
        if (t < 0.02 || t > 0.3) continue;
        const arc = 0.255 - Math.sin(t * 9) * 0.03;
        const dist = Math.abs(ny - arc);
        if (dist < 0.009) v += 420 * (1 - dist / 0.009);
      }

      // Diaphragm domes, higher on the right (image left).
      for (const side of [-1, 1]) {
        const cxD = 0.5 + side * 0.17;
        const top = lungBottom + (side < 0 ? -0.015 : 0.01);
        const dome = top + Math.pow(Math.abs(nx - cxD) / 0.19, 2) * 0.09;
        if (ny > dome) v += 420 * smooth(dome, dome + 0.035, ny);
      }

      // The abnormality the AI box points at.
      if (suggestive) {
        const ox = (nx - opacityX) / 0.075, oy = (ny - opacityY) / 0.07;
        const d = ox * ox + oy * oy;
        if (d < 1.4) v += 430 * (1 - smooth(0.2, 1.4, d));
        const cvx = (nx - (opacityX + 0.018)) / 0.02, cvy = (ny - (opacityY + 0.008)) / 0.02;
        const cd = cvx * cvx + cvy * cvy;
        if (cd < 1) v -= 380 * (1 - smooth(0.3, 1, cd)); // cavitation reads dark
      }

      px[y * size + x] = v + noise();
    }
  }
  return px;
}

/** DICOM window transform: map raw intensity to 0-255 through centre/width. */
export function applyWindow(
  px: Float32Array,
  /** Pixels per row; the height follows from the pixel count. */
  size: number,
  centre: number,
  width: number,
  invert: boolean
): ImageData {
  const out = new Uint8ClampedArray(px.length * 4);
  const lo = centre - width / 2;
  const hi = centre + width / 2;
  for (let i = 0; i < px.length; i++) {
    let g = ((px[i] - lo) / (hi - lo)) * 255;
    g = g < 0 ? 0 : g > 255 ? 255 : g;
    if (invert) g = 255 - g;
    const o = i * 4;
    out[o] = out[o + 1] = out[o + 2] = g;
    out[o + 3] = 255;
  }
  return new ImageData(out, size, px.length / size);
}
