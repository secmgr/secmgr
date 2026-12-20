import path from "node:path";
import { fileURLToPath } from "node:url";
import { Canvas, DOMMatrix, FontLibrary, Path2D } from "skia-canvas";

export { Canvas, DOMMatrix, Path2D };

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LAUNCH = path.resolve(HERE, "..");
export const ROOT = path.resolve(LAUNCH, "../..");
export const OUT = path.join(LAUNCH, "out");

const FONTS = path.join(ROOT, "packages/ui/src/fonts");
FontLibrary.use("Geist", [path.join(FONTS, "Geist-Variable.woff2")]);
FontLibrary.use("GeistMono", [path.join(FONTS, "GeistMono-Variable.woff2")]);

export const W = 1920;
export const H = 1080;
export const FPS = 60;
export const BPM = 120;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const DURATION = 64;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));
export const smooth = (t) => t * t * (3 - 2 * t);
export const fract = (x) => x - Math.floor(x);

export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

export const E = {
  linear: (t) => t,
  out: bezier(0.16, 1, 0.3, 1),
  outSoft: bezier(0.22, 1, 0.36, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
  inOutSoft: bezier(0.45, 0, 0.2, 1),
  in: bezier(0.7, 0, 0.84, 0),
  inSoft: bezier(0.32, 0, 0.67, 0),
  emph: bezier(0.2, 0, 0, 1),
  back: bezier(0.34, 1.56, 0.64, 1),
  backSoft: bezier(0.3, 1.3, 0.6, 1),
};

export const p = (t, start, dur, ease = E.out) => ease(clamp((t - start) / dur));

export function spring(t, { k = 170, c = 26, m = 1 } = {}) {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(k / m);
  const z = c / (2 * Math.sqrt(k * m));
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

export const sp = (t, start, opts) => spring(t - start, opts);

export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function noise1(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}

export function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a * 57.0 + b * 113.0);
  const a = h(ix, iy);
  const b = h(ix + 1, iy);
  const c = h(ix, iy + 1);
  const d = h(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}

function hex(h) {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.replace(/./g, (c) => c + c) : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(h, a = 1) {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
}

export function mix(a, b, t) {
  const x = hex(a);
  const y = hex(b);
  const c = x.map((v, i) => Math.round(lerp(v, y[i], clamp(t))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export const LIGHT = {
  bg: "#f9f9f8",
  bgSubtle: "#f2f2f0",
  surface: "#ffffff",
  fill: "#f0f0ee",
  fillHover: "#e8e8e5",
  fillActive: "#dfdfdb",
  border: "#e8e8e5",
  borderStrong: "#d9d9d5",
  borderHover: "#bdbdb7",
  text: "#1a1a19",
  text2: "#5c5c58",
  text3: "#6b6b67",
  textOff: "#a9a9a4",
  primary: "#1a1a19",
  onPrimary: "#fafaf9",
  accent: "#2563d9",
  accentSoft: "#eef3fd",
  selection: "#d7e3fb",
  success: "#18794a",
  successSoft: "#e9f6ee",
  warning: "#8f5500",
  warningSoft: "#fcf3e0",
  danger: "#c42b2b",
  dangerSoft: "#fcecec",
  teal: "#0b6259",
  violetText: "#5f30d0",
  ink: "#0b0b0c",
  paper: "#fafaf9",
  shadow: "20,20,18",
};

export const DARK = {
  bg: "#09090a",
  bgSubtle: "#131314",
  surface: "#101011",
  surfaceRaised: "#18181a",
  fill: "#1b1b1d",
  fillHover: "#232326",
  fillActive: "#2c2c30",
  border: "#222225",
  borderStrong: "#303034",
  borderHover: "#48484e",
  text: "#ececed",
  text2: "#a1a1a7",
  text3: "#8a8a91",
  textOff: "#56565c",
  primary: "#ececed",
  onPrimary: "#0a0a0b",
  accent: "#5c9bff",
  accentSoft: "#15223a",
  selection: "#1f3a66",
  success: "#3fcf7a",
  successSoft: "#0f2a1b",
  warning: "#f0b23e",
  warningSoft: "#2d220f",
  danger: "#ff6b61",
  dangerSoft: "#3a1614",
  teal: "#7ee6d7",
  violetText: "#c9b8ff",
  ink: "#ececed",
  paper: "#09090a",
  shadow: "0,0,0",
};

export const ENV = {
  light: {
    development: { c: "#3b7cf0", soft: "#ebf2fe", text: "#1d4fc4" },
    staging: { c: "#b27800", soft: "#fcf3dc", text: "#7d5200" },
    production: { c: "#e0424b", soft: "#fdecee", text: "#ad1f2b" },
    preview: { c: "#8457f0", soft: "#f1ecfe", text: "#5f30d0" },
    teal: { c: "#0f8f84", soft: "#e5f5f3", text: "#0b6259" },
    green: { c: "#23924f", soft: "#e8f6ec", text: "#17693a" },
    gray: { c: "#85857f", soft: "#f0f0ee", text: "#52524e" },
  },
  dark: {
    development: { c: "#5b9bff", soft: "#13213a", text: "#9cc2ff" },
    staging: { c: "#f5b83d", soft: "#2e2310", text: "#f8cf7a" },
    production: { c: "#ff6b72", soft: "#3a1519", text: "#ffa3a8" },
    preview: { c: "#a78bfa", soft: "#221a3d", text: "#c9b8ff" },
    teal: { c: "#2dd4bf", soft: "#0d2a27", text: "#7ee6d7" },
    green: { c: "#3fcf7a", soft: "#0f2a1b", text: "#86e3aa" },
    gray: { c: "#8f8f96", soft: "#1f1f22", text: "#c4c4ca" },
  },
};

export const SANS = "Geist";
export const MONO = "GeistMono";

export function setFont(ctx, size, weight = 500, family = SANS, tracking = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = `${tracking * size}px`;
}

export function textWidth(ctx, s) {
  return ctx.measureText(s).width;
}

export const scratch = new Canvas(8, 8).getContext("2d");
