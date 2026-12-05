// LOWLIGHT — renderer.js
// Own hand-written canvas 2D drawing: seeded starfield, shaded spheres with
// a terminator, rings, the ship silhouette, and the Gloam front. No libraries.

export const PALETTE = {
  space: '#05070f',
  space2: '#0a0f22',
  amber: '#ffb347',
  amberDim: '#c98a3a',
  cyan: '#7fd4e8',
  violet: '#8a6fd8',
  gloam: '#171226',
  gloamEdge: '#a582ff',
  ink: '#e8e4d8',
  dim: '#8a94a8',
  faint: '#5a6478',
  red: '#ff6a5e',
  green: '#7fd4a8',
  panel: 'rgba(8, 12, 26, 0.82)',
  panelLine: 'rgba(127, 212, 232, 0.28)',
};

// Deterministic PRNG so every render of a shot is pixel-identical.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function starfield(ctx, w, h, seed, count, parallax = 1) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = rnd() * h;
    const r = rnd() * 1.3 + 0.3;
    const tw = 0.35 + rnd() * 0.65;
    const warm = rnd() > 0.72;
    ctx.globalAlpha = tw * parallax;
    ctx.fillStyle = warm ? '#ffd9a0' : (rnd() > 0.5 ? '#cfe4ff' : '#ffffff');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // a few bright stars with a cross glint
  const rnd2 = mulberry32(seed + 7);
  for (let i = 0; i < 9; i++) {
    const x = rnd2() * w, y = rnd2() * h, s = 3 + rnd2() * 5;
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#dfeaff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function nebula(ctx, w, h, seed) {
  const rnd = mulberry32(seed + 99);
  const blobs = [
    ['rgba(38, 52, 110, 0.20)', 0.30, 0.28, 340],
    ['rgba(88, 52, 120, 0.16)', 0.72, 0.62, 380],
    ['rgba(20, 70, 80, 0.14)', 0.55, 0.85, 300],
    ['rgba(120, 70, 40, 0.10)', 0.12, 0.75, 260],
  ];
  for (const [color, fx, fy, r] of blobs) {
    const g = ctx.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  void rnd;
}

// A shaded sphere: lit from the upper-left, terminator to the lower-right,
// with a storm band for giants. lx/ly is the light direction.
export function planet(ctx, x, y, r, base, opts = {}) {
  const { light = [-0.6, -0.6], band = null, ring = false } = opts;
  const lx = x + light[0] * r, ly = y + light[1] * r;
  const g = ctx.createRadialGradient(lx, ly, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, lighten(base, 0.55));
  g.addColorStop(0.45, base);
  g.addColorStop(1, '#05060c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (band) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = band;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.15, r * 0.95, r * 0.28, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r * 0.9, r * 0.2, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 201, 138, 0.75)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 201, 138, 0.35)';
    ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 2.15, r * 0.58, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.restore();
    // front half of the ring, over the planet
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 201, 138, 0.85)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, Math.PI * 0.02, Math.PI * 0.98); ctx.stroke();
    ctx.restore();
  }
  // thin lit rim on the light side
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r - 0.5, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
}

// The SS LOWLIGHT silhouette — the same shape in every shot, so the eye
// recognises it at a glance. angle in radians; plume draws when thrusting.
export function ship(ctx, x, y, angle, opts = {}) {
  const { plume = 0, scale = 1, drift = null } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (plume > 0) {
    const len = 16 + plume * 26;
    const g = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 120, 40, 0.7)');
    g.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-13, -4); ctx.lineTo(-14 - len, 0); ctx.lineTo(-13, 4);
    ctx.closePath(); ctx.fill();
  }
  // hull: long dart with swept wings
  ctx.fillStyle = '#d8dce8';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-6, -5); ctx.lineTo(-14, -13); ctx.lineTo(-10, -3);
  ctx.lineTo(-14, 0); ctx.lineTo(-10, 3); ctx.lineTo(-14, 13); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a94a8';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-6, -5); ctx.lineTo(-14, 0); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill();
  // amber running lights + cockpit
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(6, -1.5, 4, 3);
  ctx.fillStyle = '#7fd4e8';
  ctx.beginPath(); ctx.arc(12, 0, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (drift) {
    // drift vector: dashed amber arrow showing where the ship is actually going
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.9)';
    ctx.fillStyle = 'rgba(255, 179, 71, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + drift.x, y + drift.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const a = Math.atan2(drift.y, drift.x);
    ctx.translate(x + drift.x, y + drift.y);
    ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, -4); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// The Gloam: cold violet-black mass eating the corner, with a glowing edge.
export function gloamMass(ctx, cx, cy, r, w, h) {
  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  g.addColorStop(0, 'rgba(10, 6, 20, 0.98)');
  g.addColorStop(0.75, 'rgba(23, 18, 38, 0.92)');
  g.addColorStop(0.92, 'rgba(60, 44, 110, 0.55)');
  g.addColorStop(1, 'rgba(60, 44, 110, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // glowing front edge
  ctx.strokeStyle = 'rgba(165, 130, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, Math.PI * 0.35, Math.PI * 0.95); ctx.stroke();
  ctx.strokeStyle = 'rgba(165, 130, 255, 0.25)';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, Math.PI * 0.35, Math.PI * 0.95); ctx.stroke();
}

// A scan pulse: expanding ring + highlighted answer marker.
export function scanPulse(ctx, x, y, r, color = '#7fd4e8') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(x, y, r * 0.66, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function panel(ctx, x, y, w, h, opts = {}) {
  const { fill = PALETTE.panel, line = PALETTE.panelLine, radius = 6 } = opts;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius); else ctx.rect(x, y, w, h);
  ctx.fill(); ctx.stroke();
  // corner ticks — the LOWLIGHT panel signature
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.7)';
  ctx.lineWidth = 1.5;
  const t = 7;
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * t, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * t);
    ctx.stroke();
  }
  ctx.restore();
}

export function text(ctx, s, x, y, opts = {}) {
  const { font = '13px ui-monospace, Menlo, Consolas, monospace', color = PALETTE.ink, align = 'left', alpha = 1, spacing = 0 } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (spacing > 0 && ctx.letterSpacing !== undefined) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(s, x, y);
  ctx.restore();
}

export function label(ctx, s, x, y, color = PALETTE.dim) {
  text(ctx, s, x, y, { font: '600 10px ui-monospace, Menlo, Consolas, monospace', color, spacing: 2 });
}

export function hbar(ctx, x, y, w, h, frac, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * amt);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * amt);
  const b = Math.min(255, (n & 255) + 255 * amt);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
