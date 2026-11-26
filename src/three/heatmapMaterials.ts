import * as THREE from 'three';

/**
 * Scientific Turbo/Inferno-inspired continuous colormap for engineering heat maps.
 * t in [0, 1] -> [r, g, b] in 0..255
 */
export function sampleScientificColormap(t: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.25) {
    const k = x / 0.25;
    return [
      Math.round(37 + k * (6 - 37)),
      Math.round(99 + k * (182 - 99)),
      Math.round(235 + k * (212 - 235)),
    ]; // Royal Blue -> Cyan
  }
  if (x < 0.5) {
    const k = (x - 0.25) / 0.25;
    return [
      Math.round(6 + k * (234 - 6)),
      Math.round(182 + k * (179 - 182)),
      Math.round(212 + k * (8 - 212)),
    ]; // Cyan -> Amber Yellow
  }
  if (x < 0.75) {
    const k = (x - 0.5) / 0.25;
    return [
      Math.round(234 + k * (249 - 234)),
      Math.round(179 + k * (115 - 179)),
      Math.round(8 + k * (22 - 8)),
    ]; // Yellow -> Orange
  }
  const k = (x - 0.75) / 0.25;
  return [
    Math.round(249 + k * (185 - 249)),
    Math.round(115 + k * (28 - 115)),
    Math.round(22 + k * (28 - 22)),
  ]; // Orange -> Deep Crimson
}

/**
 * Generates a high-resolution radial heat map CanvasTexture for thermal radiation (kW/m^2),
 * heavier-than-air vapor dispersion (% LEL), or spatial blast exposure (100m / 300m contours).
 */
export function createRadialHeatmapTexture(
  mode: 'thermal' | 'vapor' | 'exposure'
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const rNorm = Math.sqrt(dx * dx + dy * dy) / maxR;
      const idx = (y * size + x) * 4;

      if (rNorm >= 1.0) {
        img.data[idx + 3] = 0;
        continue;
      }

      // Intensity profile: Gaussian/inverse-square blend
      const intensity =
        mode === 'thermal'
          ? Math.pow(1 - rNorm, 1.85)
          : mode === 'vapor'
            ? Math.pow(1 - rNorm, 1.35) * 0.78
            : Math.pow(1 - rNorm, 1.55) * 0.85;

      const [r, g, b] = sampleScientificColormap(intensity);
      const alpha = Math.round(Math.max(0, Math.min(1, (1 - rNorm) * 0.92)) * 225);

      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Draw crisp academic iso-contour rings
  const ringRadii = mode === 'exposure' ? [0.333, 0.98] : [0.28, 0.56, 0.88];
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  for (const frac of ringRadii) {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an impact stress / energy heat map texture along a longitudinal structural strip
 * (e.g., side underride guard beam or exposed rear-right flank).
 */
export function createImpactStressTexture(
  impactOccurred: boolean,
  isDeflectedGuard: boolean
): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (!impactOccurred) {
    ctx.fillStyle = isDeflectedGuard ? '#0284c7' : '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
  } else {
    const img = ctx.createImageData(w, h);
    // Impact hotspot centered near rear third (u ~ 0.24)
    const hotX = w * 0.26;
    const hotY = h * 0.5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - hotX) / (w * 0.22);
        const dy = (y - hotY) / (h * 0.85);
        const d2 = dx * dx + dy * dy;
        const t = isDeflectedGuard
          ? Math.exp(-d2 * 1.4) * 0.68 // Guard distributes & absorbs stress cleanly
          : Math.exp(-d2 * 2.2) * 1.0; // Direct tire/axle spike reaches max crimson
        const [r, g, b] = sampleScientificColormap(t);
        const idx = (y * w + x) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
