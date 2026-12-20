import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { BEAT, clamp, DOMMatrix, E, lerp, MONO, Path2D, p, rgba, SANS, setFont } from "./core.mjs";

const require = createRequire(import.meta.url);
const ICON_DIR = path.join(path.dirname(require.resolve("lucide-static/package.json")), "icons");

function readIcon(name) {
  const svg = fs.readFileSync(path.join(ICON_DIR, `${name}.svg`), "utf8");
  const out = [];
  for (const m of svg.matchAll(/<(path|circle|rect|line|polyline|polygon|ellipse)\b([^>]*?)\/?>/g)) {
    const at = {};
    for (const a of m[2].matchAll(/([a-zA-Z0-9-]+)="([^"]*)"/g)) at[a[1]] = a[2];
    out.push([m[1], at]);
  }
  return out;
}

const sqCache = new Map();

function corner(r, s, budget) {
  let pp = (1 + s) * r;
  const maxS = budget / r - 1;
  s = Math.max(0, Math.min(s, maxS));
  pp = Math.min(pp, budget);
  const arcMeasure = 90 * (1 - s);
  const arc = Math.sin(((arcMeasure / 2) * Math.PI) / 180) * r * Math.SQRT2;
  const alpha = (90 - arcMeasure) / 2;
  const p34 = r * Math.tan(((alpha / 2) * Math.PI) / 180);
  const beta = 45 * s;
  const c = p34 * Math.cos((beta * Math.PI) / 180);
  const d = c * Math.tan((beta * Math.PI) / 180);
  const b = (pp - arc - c - d) / 3;
  const a = 2 * b;
  return { a, b, c, d, p: pp, arc, r };
}

export function squirclePath(w, h, r, s = 0.6) {
  const key = `${w.toFixed(2)}|${h.toFixed(2)}|${r.toFixed(2)}|${s}`;
  let path2 = sqCache.get(key);
  if (path2) return path2;
  const budget = Math.min(w, h) / 2;
  r = Math.min(r, budget);
  path2 = new Path2D();
  if (r <= 0.01) {
    path2.rect(0, 0, w, h);
  } else {
    const { a, b, c, d, p: q, arc, r: R } = corner(r, s, budget);
    const f = (v) => v.toFixed(3);
    const str = [
      `M ${f(w - q)} 0`,
      `c ${f(a)} 0 ${f(a + b)} 0 ${f(a + b + c)} ${f(d)}`,
      `a ${f(R)} ${f(R)} 0 0 1 ${f(arc)} ${f(arc)}`,
      `c ${f(d)} ${f(c)} ${f(d)} ${f(b + c)} ${f(d)} ${f(a + b + c)}`,
      `L ${f(w)} ${f(h - q)}`,
      `c 0 ${f(a)} 0 ${f(a + b)} ${f(-d)} ${f(a + b + c)}`,
      `a ${f(R)} ${f(R)} 0 0 1 ${f(-arc)} ${f(arc)}`,
      `c ${f(-c)} ${f(d)} ${f(-(b + c))} ${f(d)} ${f(-(a + b + c))} ${f(d)}`,
      `L ${f(q)} ${f(h)}`,
      `c ${f(-a)} 0 ${f(-(a + b))} 0 ${f(-(a + b + c))} ${f(-d)}`,
      `a ${f(R)} ${f(R)} 0 0 1 ${f(-arc)} ${f(-arc)}`,
      `c ${f(-d)} ${f(-c)} ${f(-d)} ${f(-(b + c))} ${f(-d)} ${f(-(a + b + c))}`,
      `L 0 ${f(q)}`,
      `c 0 ${f(-a)} 0 ${f(-(a + b))} ${f(d)} ${f(-(a + b + c))}`,
      `a ${f(R)} ${f(R)} 0 0 1 ${f(arc)} ${f(-arc)}`,
      `c ${f(c)} ${f(-d)} ${f(b + c)} ${f(-d)} ${f(a + b + c)} ${f(-d)}`,
      "Z",
    ].join(" ");
    path2 = new Path2D(str);
  }
  if (sqCache.size > 4000) sqCache.clear();
  sqCache.set(key, path2);
  return path2;
}

export function clipSq(ctx, x, y, w, h, r) {
  const pth = new Path2D();
  pth.addPath(squirclePath(Math.max(0.01, w), Math.max(0.01, h), r), new DOMMatrix().translate(x, y));
  ctx.clip(pth);
}

export function sq(ctx, x, y, w, h, r, fn) {
  ctx.save();
  ctx.translate(x, y);
  fn(squirclePath(Math.max(0.01, w), Math.max(0.01, h), r));
  ctx.restore();
}

export const SHADOWS = {
  xs: [[0, 1, 0, 0, 0.04]],
  sm: [
    [0, 0, 0, 1, 0.06, "ring"],
    [0, 1, 2, 0, 0.06],
  ],
  md: [
    [0, 0, 0, 1, 0.07, "ring"],
    [0, 4, 12, -2, 0.08],
    [0, 12, 32, -8, 0.12],
  ],
  lg: [
    [0, 0, 0, 1, 0.06, "ring"],
    [0, 16, 48, -12, 0.24],
  ],
  xl: [
    [0, 0, 0, 1, 0.06, "ring"],
    [0, 32, 80, -16, 0.32],
  ],
};

export function box(
  ctx,
  x,
  y,
  w,
  h,
  r,
  {
    fill = "#fff",
    stroke,
    strokeWidth = 1,
    shadow,
    shadowRGB = "20,20,18",
    shadowScale = 1,
    alpha = 1,
    dark = false,
  } = {},
) {
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  if (shadow) {
    const layers = typeof shadow === "string" ? SHADOWS[shadow] : shadow;
    for (const [ox, oy, blur, spread, a, kind] of layers) {
      if (kind === "ring") {
        sq(ctx, x - spread, y - spread, w + spread * 2, h + spread * 2, r + spread, (pth) => {
          ctx.fillStyle = dark ? `rgba(255,255,255,${a + 0.02})` : `rgba(${shadowRGB},${a})`;
          ctx.fill(pth);
        });
        continue;
      }
      ctx.shadowColor = `rgba(${shadowRGB},${clamp(a * (dark ? 2.6 : 1))})`;
      ctx.shadowBlur = blur * shadowScale;
      ctx.shadowOffsetX = ox * shadowScale;
      ctx.shadowOffsetY = oy * shadowScale;
      const s = spread * shadowScale;
      sq(ctx, x - s, y - s, w + s * 2, h + s * 2, Math.max(0, r + s), (pth) => {
        ctx.fillStyle = fill;
        ctx.fill(pth);
      });
    }
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  sq(ctx, x, y, w, h, r, (pth) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(pth);
    }
    if (stroke) {
      ctx.save();
      ctx.clip(pth);
      ctx.lineWidth = strokeWidth * 2;
      ctx.strokeStyle = stroke;
      ctx.stroke(pth);
      ctx.restore();
    }
  });
  ctx.restore();
}

const iconCache = new Map();

function iconPaths(name) {
  let list = iconCache.get(name);
  if (list) return list;
  const nodes = readIcon(name);
  list = [];
  for (const [tag, at] of nodes) {
    const pth = new Path2D();
    let fill = at.fill === "currentColor";
    if (tag === "path") pth.addPath(new Path2D(at.d));
    else if (tag === "circle") pth.arc(+at.cx, +at.cy, +at.r, 0, Math.PI * 2);
    else if (tag === "ellipse") pth.ellipse(+at.cx, +at.cy, +at.rx, +at.ry, 0, 0, Math.PI * 2);
    else if (tag === "rect") {
      const rx = +(at.rx ?? 0);
      pth.roundRect(+(at.x ?? 0), +(at.y ?? 0), +at.width, +at.height, rx);
    } else if (tag === "line") {
      pth.moveTo(+at.x1, +at.y1);
      pth.lineTo(+at.x2, +at.y2);
    } else if (tag === "polyline" || tag === "polygon") {
      const pts = at.points
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      pth.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) pth.lineTo(pts[i], pts[i + 1]);
      if (tag === "polygon") pth.closePath();
    }
    if (+at.r && +at.r < 0.8 && tag === "circle") fill = true;
    list.push({ pth, fill });
  }
  iconCache.set(name, list);
  return list;
}

export function icon(ctx, name, x, y, size, color, { stroke = 1.75, filled = false } = {}) {
  const list = iconPaths(name);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = stroke;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  for (const { pth, fill } of list) {
    if (fill || filled) ctx.fill(pth);
    ctx.stroke(pth);
  }
  ctx.restore();
}

const R = 8.75;
const CLIP = 5.2;

function annulus(cx, cy, r, width, a0 = 0, a1 = Math.PI * 2) {
  const pth = new Path2D();
  const ro = r + width / 2;
  const ri = Math.max(0, r - width / 2);
  if (a1 - a0 >= Math.PI * 2 - 1e-4) {
    pth.arc(cx, cy, ro, 0, Math.PI * 2);
    pth.closePath();
    const inner = new Path2D();
    inner.arc(cx, cy, ri, 0, Math.PI * 2);
    inner.closePath();
    return pth.difference(inner);
  }
  pth.arc(cx, cy, ro, a0, a1);
  pth.arc(cx, cy, ri, a1, a0, true);
  pth.closePath();
  return pth;
}

function disc(cx, cy, r) {
  const pth = new Path2D();
  pth.arc(cx, cy, r, 0, Math.PI * 2);
  pth.closePath();
  return pth;
}

const markCache = new Map();

export function markPaths({ split = 1, stroke = 2, gap = 1.1, draw = 1, weave = 1 } = {}) {
  const key = `${split.toFixed(4)}|${stroke}|${gap}|${draw.toFixed(4)}|${weave.toFixed(3)}`;
  const hit = markCache.get(key);
  if (hit) return hit;
  const half = (R / 2) * split;
  const c1 = 16 - half;
  const c2 = 16 + half;
  const d = c2 - c1;
  const dy = Math.sqrt(Math.max(0, R * R - (d / 2) * (d / 2)));
  const top = 16 - dy;
  const bot = 16 + dy;
  const cut = stroke + gap * 2 * weave;
  const sweep = Math.PI * 2 * clamp(draw);
  const startA = -Math.PI / 2 - 0.35;
  let ringA = annulus(c1, 16, R, stroke, startA + Math.PI, startA + Math.PI + sweep);
  let ringB = annulus(c2, 16, R, stroke, startA, startA + sweep);
  if (split > 0.05 && weave > 0.001) {
    const clipR = CLIP * Math.min(1, split * 1.2);
    const bandB = annulus(c2, 16, R, cut).intersect(disc(16, top, clipR));
    const bandA = annulus(c1, 16, R, cut).intersect(disc(16, bot, clipR));
    ringA = ringA.difference(bandB);
    ringB = ringB.difference(bandA);
  }
  const out = { a: ringA, b: ringB };
  if (markCache.size > 3000) markCache.clear();
  markCache.set(key, out);
  return out;
}

export function mark(ctx, cx, cy, size, color, opts = {}) {
  const { a, b } = markPaths(opts);
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 32, size / 32);
  ctx.fillStyle = color;
  ctx.fill(a);
  ctx.fill(b);
  ctx.restore();
}

export function wordmarkLayout(ctx, size) {
  setFont(ctx, size, 500, SANS, -0.035);
  const tw = ctx.measureText("secmgr").width;
  const ms = size * 1.28;
  const gap = size * 0.4;
  return { tw, ms, gap, w: ms + gap + tw };
}

export function caret(ctx, x, y, size, color, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  const w = Math.max(2, size * 0.055);
  const h = size * 0.98;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h * 0.8, w, h, w / 2);
  ctx.fill();
  ctx.restore();
}

export function blink(t, since) {
  if (t < since) return 1;
  const ph = ((t - since) / (BEAT * 2)) % 1;
  return ph < 0.5 ? 1 : clamp(1 - (ph - 0.5) * 8) + clamp((ph - 0.875) * 8);
}

export function charPositions(ctx, text) {
  const xs = [0];
  for (let i = 1; i <= text.length; i++) xs.push(ctx.measureText(text.slice(0, i)).width);
  return xs;
}

export function fancyText(
  ctx,
  text,
  x,
  y,
  { size, weight = 500, family = SANS, tracking = -0.03, color = "#1a1a19", align = "left", each },
) {
  setFont(ctx, size, weight, family, tracking);
  const xs = charPositions(ctx, text);
  const total = xs[text.length];
  const ox = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === " ") continue;
    const st = each ? each(i, ch, text.length) : {};
    const a = st.alpha ?? 1;
    if (a <= 0.001) continue;
    ctx.save();
    ctx.globalAlpha *= a;
    const blur = st.blur ?? 0;
    if (blur > 0.25) ctx.filter = `blur(${blur.toFixed(2)}px)`;
    ctx.fillStyle = st.color ?? color;
    const cx = ox + xs[i] + (st.dx ?? 0);
    const cy = y + (st.dy ?? 0);
    if (st.scale && st.scale !== 1) {
      const cw = xs[i + 1] - xs[i];
      ctx.translate(cx + cw / 2, cy - size * 0.35);
      ctx.scale(st.scale, st.scale);
      if (st.rot) ctx.rotate(st.rot);
      ctx.fillText(ch, -cw / 2, size * 0.35);
    } else {
      ctx.fillText(ch, cx, cy);
    }
    ctx.restore();
  }
  return { x: ox, w: total, xs };
}

export function text(
  ctx,
  s,
  x,
  y,
  {
    size,
    weight = 500,
    family = SANS,
    tracking = 0,
    color,
    align = "left",
    alpha = 1,
    blur = 0,
    baseline = "alphabetic",
  },
) {
  if (alpha <= 0.001) return 0;
  ctx.save();
  setFont(ctx, size, weight, family, tracking);
  ctx.globalAlpha *= alpha;
  if (blur > 0.25) ctx.filter = `blur(${blur.toFixed(2)}px)`;
  ctx.fillStyle = color;
  ctx.textBaseline = baseline;
  const w = ctx.measureText(s).width;
  const ox = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  ctx.fillText(s, ox, y);
  ctx.restore();
  return w;
}

export function measure(ctx, s, size, weight = 500, family = SANS, tracking = 0) {
  ctx.save();
  setFont(ctx, size, weight, family, tracking);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}

export function mono(ctx, s, x, y, size, color, opts = {}) {
  return text(ctx, s, x, y, { size, weight: opts.weight ?? 450, family: MONO, color, ...opts });
}

export function riseIn(t, start, { dur = 0.7, dist = 28, blur = 14, ease = E.out } = {}) {
  const k = p(t, start, dur, ease);
  return { alpha: clamp(k * 1.6), dy: (1 - k) * dist, blur: (1 - k) * blur, k };
}

export function exitUp(t, start, { dur = 0.5, dist = 28, blur = 14, ease = E.inSoft } = {}) {
  const k = p(t, start, dur, ease);
  return { alpha: 1 - k, dy: -k * dist, blur: k * blur, k };
}

export function withAlpha(ctx, a, fn) {
  if (a <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= a;
  fn();
  ctx.restore();
}

export function scrambleText(target, k, seed = 1, set = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789_") {
  let out = "";
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    if (ch === " ") {
      out += " ";
      continue;
    }
    const lock = (i + 1) / target.length;
    if (k >= lock) out += ch;
    else {
      const r = Math.floor(
        (Math.sin((i + 1) * 91.7 + seed * 13.1 + Math.floor(k * 40) * 7.3) * 0.5 + 0.5) * set.length,
      );
      out += set[r % set.length];
    }
  }
  return out;
}

export function lerpPt(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

export function radialGlow(ctx, x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.45, rgba(color, a * 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export { MONO, SANS };
