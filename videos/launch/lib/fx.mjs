import { Canvas, clamp, E, H, lerp, noise2, rgba, rng, W } from "./core.mjs";

export let SCALE = 1;
export function setScale(s) {
  SCALE = s;
}

const pool = [];
export function layer(i) {
  if (!pool[i] || pool[i].width !== W * SCALE) {
    const c = new Canvas(W * SCALE, H * SCALE);
    pool[i] = c;
  }
  const c = pool[i];
  const ctx = c.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  return { c, ctx };
}

export function blit(ctx, c, { alpha = 1, x = 0, y = 0, s = 1, ox = W / 2, oy = H / 2, blur = 0, op } = {}) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  if (op) ctx.globalCompositeOperation = op;
  if (blur > 0.3) ctx.filter = `blur(${(blur * SCALE).toFixed(2)}px)`;
  const S = SCALE;
  ctx.translate((ox + x) * S, (oy + y) * S);
  ctx.scale(s, s);
  ctx.translate(-ox * S, -oy * S);
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

export function motionBlit(ctx, c, dx, dy, { alpha = 1 } = {}) {
  const len = Math.hypot(dx, dy) * SCALE;
  if (len < 3) {
    blit(ctx, c, { alpha });
    return;
  }
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const k = Math.max(1, len / 8);
  const tmp = layer(7);
  const fw = W * SCALE;
  const fh = H * SCALE;
  const sw = vertical ? fw : Math.max(1, Math.ceil(fw / k));
  const sh = vertical ? Math.max(1, Math.ceil(fh / k)) : fh;
  const t = tmp.ctx;
  t.setTransform(1, 0, 0, 1, 0, 0);
  t.imageSmoothingQuality = "high";
  t.filter = "blur(2.2px)";
  t.drawImage(c, 0, 0, sw, sh);
  t.filter = "none";
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(tmp.c, 0, 0, sw, sh, 0, 0, fw, fh);
  ctx.restore();
}

export function paper(ctx, color = "#f9f9f8") {
  ctx.fillStyle = color;
  ctx.fillRect(-W, -H, W * 3, H * 3);
}

export function aura(
  ctx,
  t,
  { alpha = 1, colors = ["#3b7cf0", "#8457f0", "#e0424b", "#b27800"], spread = 1, cx = W / 2, cy = H / 2 } = {},
) {
  if (alpha <= 0) return;
  const blobs = [
    [-0.28, -0.22, 0.55, 0.0],
    [0.3, -0.18, 0.5, 1.7],
    [0.26, 0.3, 0.48, 3.1],
    [-0.3, 0.28, 0.46, 4.4],
  ];
  ctx.save();
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br, ph] = blobs[i];
    const x = cx + (bx * W + Math.sin(t * 0.35 + ph) * 90) * spread;
    const y = cy + (by * H + Math.cos(t * 0.28 + ph * 1.3) * 70) * spread;
    const r = br * W * (0.9 + 0.1 * Math.sin(t * 0.5 + ph));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const a = [0.2, 0.17, 0.11, 0.1][i] * alpha;
    g.addColorStop(0, rgba(colors[i % colors.length], a));
    g.addColorStop(0.5, rgba(colors[i % colors.length], a * 0.42));
    g.addColorStop(1, rgba(colors[i % colors.length], 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}

export function dotGrid(
  ctx,
  t,
  {
    alpha = 1,
    gap = 22,
    color = "#1a1a19",
    reveal = 1,
    ox = W / 2,
    oy = H / 2,
    max = 1.6,
    wave = 0,
    drift = 0,
    mask,
  } = {},
) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = color;
  const cols = Math.ceil(W / gap) + 2;
  const rows = Math.ceil(H / gap) + 2;
  const R = Math.hypot(W, H) * 0.62;
  const off = (drift * t) % gap;
  ctx.beginPath();
  for (let j = -1; j < rows; j++) {
    for (let i = -1; i < cols; i++) {
      const x = i * gap + off;
      const y = j * gap;
      const d = Math.hypot(x - ox, y - oy) / R;
      const front = reveal * 1.25 - d;
      if (front <= 0) continue;
      const n = noise2(x * 0.006 + t * 0.12, y * 0.006 - t * 0.08) * 0.5 + 0.5;
      let r = max * clamp(front * 3) * (0.35 + 0.65 * n);
      if (wave > 0) r *= 1 + wave * Math.max(0, Math.sin((d - t * 0.4) * 14)) * 0.8;
      if (mask) r *= mask(x, y);
      if (r < 0.15) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.globalAlpha *= alpha;
  ctx.fill();
  ctx.restore();
}

let grainTiles = null;
function makeGrain() {
  grainTiles = [];
  const r = rng(7);
  for (let k = 0; k < 4; k++) {
    const gw = 512;
    const gh = 512;
    const c = new Canvas(gw, gh);
    const g = c.getContext("2d");
    const img = g.createImageData(gw, gh);
    for (let i = 0; i < gw * gh; i++) {
      const v = Math.floor((r() + r() + r()) * 85);
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainTiles.push(c);
  }
}

export function grain(ctx, frame, amount = 0.045) {
  if (!grainTiles) makeGrain();
  const tile = grainTiles[frame % 4];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = amount;
  ctx.globalCompositeOperation = "overlay";
  const ox = (frame * 137) % 512;
  const oy = (frame * 251) % 512;
  for (let y = -oy; y < H * SCALE; y += 512) for (let x = -ox; x < W * SCALE; x += 512) ctx.drawImage(tile, x, y);
  ctx.restore();
}

export function vignette(ctx, amount = 0.08, color = "0,0,0") {
  if (amount <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(1, `rgba(${color},${amount})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function pixelate(ctx, c, block, alpha = 1) {
  const bw = Math.max(1, Math.round((W * SCALE) / block));
  const bh = Math.max(1, Math.round((H * SCALE) / block));
  const small = layer(6);
  small.ctx.setTransform(1, 0, 0, 1, 0, 0);
  small.ctx.imageSmoothingEnabled = true;
  small.ctx.drawImage(c, 0, 0, bw, bh);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small.c, 0, 0, bw, bh, 0, 0, W * SCALE, H * SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.restore();
}

export function flash(ctx, k, color = "#ffffff") {
  if (k <= 0.001) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = clamp(k);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W * SCALE, H * SCALE);
  ctx.restore();
}

export function irisMask(ctx, c, x, y, r) {
  ctx.save();
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.clip();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

export function camera(ctx, { x = 0, y = 0, z = 1, rot = 0, ox = W / 2, oy = H / 2 } = {}) {
  ctx.translate(ox, oy);
  ctx.scale(z, z);
  ctx.rotate(rot);
  ctx.translate(-ox + x, -oy + y);
}

export const TRANSITIONS = {
  cut(ctx, a, b, k) {
    blit(ctx, k < 0.5 ? a : b);
  },
  fade(ctx, a, b, k) {
    blit(ctx, a);
    blit(ctx, b, { alpha: E.inOut(k) });
  },
  whipUp(ctx, a, b, k) {
    const e = E.inOut(k);
    const v = Math.sin(k * Math.PI);
    const acc = layer(5);
    blit(acc.ctx, a, { y: -e * H });
    blit(acc.ctx, b, { y: (1 - e) * H });
    motionBlit(ctx, acc.c, 0, v * 260);
  },
  whipLeft(ctx, a, b, k) {
    const e = E.inOut(k);
    const v = Math.sin(k * Math.PI);
    const acc = layer(5);
    blit(acc.ctx, a, { x: -e * W });
    blit(acc.ctx, b, { x: (1 - e) * W });
    motionBlit(ctx, acc.c, v * 300, 0);
  },
  zoom(ctx, a, b, k) {
    const e = E.inOut(k);
    blit(ctx, a, { s: 1 + e * 0.35, alpha: 1, blur: e * 18 });
    blit(ctx, b, { s: 0.88 + 0.12 * E.out(k), alpha: E.out(clamp(k * 1.6 - 0.25)), blur: (1 - E.out(k)) * 14 });
  },
  zoomOut(ctx, a, b, k) {
    const e = E.inOut(k);
    blit(ctx, a, { s: 1 - e * 0.18, blur: e * 14 });
    blit(ctx, b, { s: 1.25 - 0.25 * E.out(k), alpha: E.out(clamp(k * 1.6 - 0.2)), blur: (1 - E.out(k)) * 16 });
  },
  pixel(ctx, a, b, k) {
    const steps = [1, 4, 10, 22, 44, 80];
    if (k < 0.5) {
      const i = Math.floor((k / 0.5) * steps.length);
      pixelate(ctx, a, steps[Math.min(steps.length - 1, i)]);
    } else {
      const i = Math.floor(((1 - k) / 0.5) * steps.length);
      pixelate(ctx, b, steps[Math.min(steps.length - 1, i)]);
    }
  },
};

export { lerp };
