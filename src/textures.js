import * as THREE from 'three';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function toTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hand-painted Ghibli meadow grass texture: layered soft strokes in sunlit olive,
 * warm sage, and cool moss tones without harsh pixel noise.
 */
export function createGrassTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = seededRand(101);

  // Uniform base so tiling never shows linear gradient seams
  ctx.fillStyle = '#74a855';
  ctx.fillRect(0, 0, size, size);

  // Seamless wrap-around watercolor meadow blotches
  const tones = ['rgba(155,196,98,0.18)', 'rgba(80,130,72,0.16)', 'rgba(182,211,115,0.14)', 'rgba(68,116,78,0.12)'];
  for (let i = 0; i < 85; i++) {
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    const x = rand() * size;
    const y = rand() * size;
    const rx = 14 + rand() * 26;
    const ry = 8 + rand() * 18;
    const rot = rand() * Math.PI;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Subtle seamless hand-painted grass tufts
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 7;
    const dx1 = (rand() - 0.5) * 4;
    const dx2 = (rand() - 0.5) * 6;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(182,214,116,0.3)' : 'rgba(63,104,63,0.26)';
    ctx.lineWidth = 1.2 + rand() * 1.0;
    ctx.lineCap = 'round';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(x + ox + dx1, y + oy - len * 0.6, x + ox + dx2, y + oy - len);
        ctx.stroke();
      }
    }
  }

  return toTexture(c, 4, 3);
}

/**
 * Hand-painted warm cedar/oak wood plank texture with gentle grain & plank seams.
 */
export function createWoodTexture(base = '#a5764c', dark = '#7a5132', light = '#be8f60', planks = 6) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = seededRand(202 + planks * 17);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    // Slight warm/cool tonal shift per plank
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(55,34,18,0.07)';
    ctx.fillRect(0, y0, size, plankH);

    // Subtle horizontal wood fibers
    for (let s = 0; s < 14; s++) {
      const sy = y0 + 2 + rand() * (plankH - 4);
      ctx.strokeStyle = rand() > 0.5 ? light : dark;
      ctx.globalAlpha = 0.16 + rand() * 0.14;
      ctx.lineWidth = 1 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        size * 0.33, sy + (rand() - 0.5) * 3,
        size * 0.66, sy + (rand() - 0.5) * 3,
        size, sy
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Plank seam
    ctx.fillStyle = 'rgba(46,28,16,0.28)';
    ctx.fillRect(0, y0, size, 1.5);
    ctx.fillStyle = 'rgba(255,238,214,0.12)';
    ctx.fillRect(0, y0 + 1.5, size, 1);
  }

  return toTexture(c, 1, 1);
}

/**
 * Hand-painted rock & moss texture for cliffs and cavern floor strata.
 */
export function createRockTexture(base = '#5c665f', warm = '#6e6556', moss = '#3d6b55', mossAmount = 0.45) {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = seededRand(309);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Soft strata bands
  for (let i = 0; i < 48; i++) {
    const y = rand() * size;
    const h = 6 + rand() * 18;
    ctx.fillStyle = rand() > 0.5 ? warm : base;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, y, size, h);
  }

  // Faceted brushstroke mineral patches
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 20;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.08)' : 'rgba(15,28,26,0.16)';
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x, y - r * 0.65);
    ctx.lineTo(x + r * 0.9, y + r * 0.2);
    ctx.lineTo(x - r * 0.2, y + r * 0.75);
    ctx.closePath();
    ctx.fill();
  }

  // Moss patches
  const mossCount = Math.floor(85 * mossAmount);
  for (let i = 0; i < mossCount; i++) {
    ctx.fillStyle = moss;
    ctx.globalAlpha = 0.18 + rand() * 0.22;
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + rand() * 18, 6 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return toTexture(c, 3, 2);
}

/**
 * Warm-white & sage-green striped awning canvas for the Curio Shop.
 */
export function createAwningTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const stripes = 8;
  const w = size / stripes;

  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f6efe0' : '#658f71';
    ctx.fillRect(i * w, 0, w + 1, size);
  }

  // Gentle woven canvas shading gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(255,250,235,0.16)');
  grad.addColorStop(0.75, 'rgba(30,45,35,0.03)');
  grad.addColorStop(1, 'rgba(30,45,35,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle fabric stitch lines
  ctx.strokeStyle = 'rgba(40,56,42,0.08)';
  ctx.lineWidth = 1;
  for (let y = 8; y < size; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return toTexture(c, 1, 1);
}

/**
 * Organic ridged bark texture for tree trunks & giant cavern roots.
 */
export function createBarkTexture(base = '#6f5038', dark = '#4c3424', highlight = '#8d6a4c') {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = seededRand(512);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 70; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() > 0.45 ? dark : highlight;
    ctx.globalAlpha = 0.25 + rand() * 0.2;
    ctx.lineWidth = 1.5 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, size * 0.35, x + (rand() - 0.5) * 14, size * 0.7, x, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  return toTexture(c, 1, 2);
}

/**
 * Soft radial glow sprite for floating golden dust motes and cave spores.
 */
export function createSoftGlowTexture() {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.28, 'rgba(255,252,240,0.85)');
  grad.addColorStop(0.62, 'rgba(255,248,225,0.22)');
  grad.addColorStop(1, 'rgba(255,248,225,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized painted leaf texture for gentle drifting leaves on 0F.
 */
export function createLeafTexture() {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#d4d97c';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(18, -6, 0, 22);
  ctx.quadraticCurveTo(-18, -6, 0, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(95,122,62,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 19);
  ctx.stroke();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gentle organic warm-dust ground aura for buildable plots (zero sci-fi lines or crosshairs).
 */
export function createPlotRingTexture(colorStr = '255, 244, 214') {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft sunlit / glowing mist halo around the stone ring
  const grad = ctx.createRadialGradient(cx, cy, 34, cx, cy, 122);
  grad.addColorStop(0, `rgba(${colorStr}, 0.0)`);
  grad.addColorStop(0.45, `rgba(${colorStr}, 0.14)`);
  grad.addColorStop(0.74, `rgba(${colorStr}, 0.42)`);
  grad.addColorStop(0.88, `rgba(${colorStr}, 0.16)`);
  grad.addColorStop(1, `rgba(${colorStr}, 0.0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // Scattered tiny soft Firefly/dust speckles around perimeter
  const rand = seededRand(771);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rand() * 0.25;
    const rad = 82 + (rand() - 0.5) * 18;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    const dotG = ctx.createRadialGradient(px, py, 0, px, py, 6);
    dotG.addColorStop(0, `rgba(${colorStr}, 0.72)`);
    dotG.addColorStop(1, `rgba(${colorStr}, 0.0)`);
    ctx.fillStyle = dotG;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Delicate concentric water ripple ring texture for the -1F cavern pond.
 */
export function createWaterRippleTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 36, cx, cy, 58);
  grad.addColorStop(0, 'rgba(196, 240, 226, 0.0)');
  grad.addColorStop(0.55, 'rgba(196, 240, 226, 0.42)');
  grad.addColorStop(0.75, 'rgba(218, 248, 236, 0.14)');
  grad.addColorStop(1, 'rgba(196, 240, 226, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hand-painted Studio Ghibli watercolor earth & stone strata texture (neutral warm-grey base
 * designed to multiply seamlessly with vertexColors across -1F loam, -2F moss, and -3F river slate!).
 */
export function createPainterlyStrataTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = seededRand(8421);

  ctx.fillStyle = '#e8e5df';
  ctx.fillRect(0, 0, size, size);

  // Soft wavy geological sedimentation brushstrokes (wrap horizontally & vertically)
  for (let i = 0; i < 36; i++) {
    const y0 = rand() * size;
    const amp = 4 + rand() * 8;
    const h = 6 + rand() * 14;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(255,252,244,0.16)' : 'rgba(65,58,52,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= size; x += 16) {
      ctx.lineTo(x, y0 + Math.sin((x / size) * Math.PI * 2 + i) * amp);
    }
    for (let x = size; x >= 0; x -= 16) {
      ctx.lineTo(x, y0 + h + Math.sin((x / size) * Math.PI * 2 + i + 0.4) * amp);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Soft rounded storybook pebbles, mineral flecks & tiny organic root strokes
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 3 + rand() * 9;
    const ry = 2 + rand() * 5.5;
    const rot = (rand() - 0.5) * 0.7;
    const shade = rand() > 0.55 ? 'rgba(255,250,236,0.16)' : 'rgba(54,48,44,0.16)';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(rot);
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Delicate curved fine rootlets / mineral veins
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dx = (rand() - 0.5) * 38;
    const dy = 14 + rand() * 26;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(68,54,40,0.14)' : 'rgba(255,246,220,0.12)';
    ctx.lineWidth = 1.2 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * 0.6, y + dy * 0.4, x + dx, y + dy);
    ctx.stroke();
  }

  return toTexture(c, 1, 1, true);
}


