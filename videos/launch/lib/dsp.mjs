import fs from "node:fs";
import { rng } from "./core.mjs";

export const SR = 48000;
export const TAU = Math.PI * 2;
export const rand = rng(42);
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
export const noise = () => rand() * 2 - 1;
export const db = (d) => 10 ** (d / 20);

export function svf() {
  let ic1 = 0;
  let ic2 = 0;
  let lastFc = -1;
  let lastQ = -1;
  let a1 = 0;
  let a2 = 0;
  let a3 = 0;
  let k = 0;
  return (x, fc, q = Math.SQRT1_2, mode = "lp") => {
    if (fc !== lastFc || q !== lastQ) {
      const g = Math.tan((Math.PI * Math.min(fc, SR * 0.45)) / SR);
      k = 1 / q;
      a1 = 1 / (1 + g * (g + k));
      a2 = g * a1;
      a3 = g * a2;
      lastFc = fc;
      lastQ = q;
    }
    const v3 = x - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    if (mode === "lp") return v2;
    if (mode === "bp") return v1;
    if (mode === "hp") return x - k * v1 - v2;
    return v2;
  };
}

export function filterBuf(buf, fc, q, mode) {
  const f = svf();
  for (let i = 0; i < buf.length; i++) buf[i] = f(buf[i], fc, q, mode);
  return buf;
}

function polyblep(t, dt) {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

export function saw(freq, phase0 = rand()) {
  let ph = phase0;
  const dt = freq / SR;
  return () => {
    ph += dt;
    if (ph >= 1) ph -= 1;
    return 2 * ph - 1 - polyblep(ph, dt);
  };
}

export function stereoBus(len) {
  return { L: new Float32Array(len), R: new Float32Array(len) };
}

export function fft(re, im, invert = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((invert ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k;
        const b = a + half;
        const vr = re[b] * cr - im[b] * ci;
        const vi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - vr;
        im[b] = im[a] - vi;
        re[a] += vr;
        im[a] += vi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
  if (invert) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

export function convolve(x, h, outLen) {
  let n = 1;
  while (n < x.length + h.length) n <<= 1;
  const xr = new Float64Array(n);
  const xi = new Float64Array(n);
  const hr = new Float64Array(n);
  const hi = new Float64Array(n);
  xr.set(x);
  hr.set(h);
  fft(xr, xi);
  fft(hr, hi);
  for (let i = 0; i < n; i++) {
    const a = xr[i] * hr[i] - xi[i] * hi[i];
    const b = xr[i] * hi[i] + xi[i] * hr[i];
    xr[i] = a;
    xi[i] = b;
  }
  fft(xr, xi, true);
  return Float32Array.from(xr.subarray(0, outLen));
}

export function hallIR({ len = 3.2, rtLow = 2.6, rtMid = 2.2, rtHigh = 1.0, predelay = 0.024, seed = 1 } = {}) {
  const r = rng(seed);
  const n = Math.round(len * SR);
  const h = new Float32Array(n);
  const lo = svf();
  const hi = svf();
  const tl = rtLow / 6.91;
  const tm = rtMid / 6.91;
  const th = rtHigh / 6.91;
  const pd = Math.round(predelay * SR);
  for (let i = pd; i < n; i++) {
    const t = (i - pd) / SR;
    const x = r() * 2 - 1;
    const l = lo(x, 450, 0.6, "lp");
    const hh = hi(x, 3800, 0.6, "hp");
    const m = x - l - hh;
    const env = Math.min(1, t / 0.012);
    h[i] = (l * Math.exp(-t / tl) * 0.8 + m * Math.exp(-t / tm) + hh * Math.exp(-t / th) * 0.7) * env;
  }
  for (let k = 0; k < 18; k++) {
    const i = Math.round((0.006 + r() * 0.06) * SR);
    h[i] += (r() - 0.5) * 0.9 * Math.exp(-i / SR / 0.04);
  }
  let e = 0;
  for (let i = 0; i < n; i++) e += h[i] * h[i];
  const g = 1 / Math.sqrt(e);
  for (let i = 0; i < n; i++) h[i] *= g;
  return h;
}

export function pingPong(L, R, len, { time, fb = 0.35, hp = 300, lp = 4500 }) {
  const d = Math.round(time * SR);
  const oL = new Float32Array(len);
  const oR = new Float32Array(len);
  const f1 = svf();
  const f2 = svf();
  const f3 = svf();
  const f4 = svf();
  for (let i = 0; i < len; i++) {
    const inp = (L[i] + R[i]) * 0.5;
    const dl = i >= d ? oR[i - d] : 0;
    const dr = i >= d ? oL[i - d] : 0;
    oL[i] = f2(f1(inp + dl * fb, hp, 0.7, "hp"), lp, 0.7, "lp");
    oR[i] = f4(f3(dr, hp, 0.7, "hp"), lp, 0.7, "lp");
  }
  return { L: oL, R: oR };
}

export function compressor(
  L,
  R,
  { threshold = -18, ratio = 2, attack = 0.015, release = 0.18, knee = 6, makeup = 0 } = {},
) {
  const aA = Math.exp(-1 / (attack * SR));
  const aR = Math.exp(-1 / (release * SR));
  let env = 0;
  let gr = 0;
  let maxGr = 0;
  for (let i = 0; i < L.length; i++) {
    const x = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    env = x > env ? aA * env + (1 - aA) * x : aR * env + (1 - aR) * x;
    const lvl = 20 * Math.log10(env + 1e-9);
    const over = lvl - threshold;
    let red = 0;
    if (over > knee / 2) red = over * (1 - 1 / ratio);
    else if (over > -knee / 2) red = ((over + knee / 2) ** 2 / (2 * knee)) * (1 - 1 / ratio);
    gr = red;
    if (gr > maxGr) maxGr = gr;
    const g = db(makeup - gr);
    L[i] *= g;
    R[i] *= g;
  }
  return maxGr;
}

export function limiter(L, R, ceiling = 0.8, release = 0.08) {
  const len = L.length;
  const look = Math.round(0.005 * SR);
  const rel = Math.exp(-1 / (release * SR));
  const need = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const pk = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    need[i] = pk > ceiling ? ceiling / pk : 1;
  }
  const m = new Float32Array(len);
  const dq = new Int32Array(len + 1);
  let head = 0;
  let tail = 0;
  for (let i = len - 1; i >= 0; i--) {
    while (tail > head && need[dq[tail - 1]] >= need[i]) tail--;
    dq[tail++] = i;
    while (dq[head] > i + look - 1) head++;
    m[i] = need[dq[head]];
  }
  let acc = 0;
  let cur = 1;
  for (let i = 0; i < len; i++) {
    acc += m[i];
    if (i >= look) acc -= m[i - look];
    const s2 = acc / Math.min(i + 1, look);
    cur = s2 < cur ? s2 : rel * cur + (1 - rel) * s2;
    L[i] = Math.max(-ceiling, Math.min(ceiling, L[i] * cur));
    R[i] = Math.max(-ceiling, Math.min(ceiling, R[i] * cur));
  }
}

export function loudness(L, R) {
  const stage = (x) => {
    const biq = (inp, b0, b1, b2, a1, a2) => {
      const out = new Float64Array(inp.length);
      let x1 = 0;
      let x2 = 0;
      let y1 = 0;
      let y2 = 0;
      for (let i = 0; i < inp.length; i++) {
        const v = b0 * inp[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = inp[i];
        y2 = y1;
        y1 = v;
        out[i] = v;
      }
      return out;
    };
    const a = biq(x, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585);
    return biq(a, 1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621);
  };
  const kl = stage(L);
  const kr = stage(R);
  const blk = Math.round(0.4 * SR);
  const hop = Math.round(0.1 * SR);
  const zs = [];
  for (let s = 0; s + blk <= kl.length; s += hop) {
    let e = 0;
    for (let i = s; i < s + blk; i++) e += kl[i] * kl[i] + kr[i] * kr[i];
    zs.push(e / blk);
  }
  const lk = (z) => -0.691 + 10 * Math.log10(z);
  const abs = zs.filter((z) => lk(z) > -70);
  const mean = abs.reduce((a, b) => a + b, 0) / abs.length;
  const g2 = abs.filter((z) => lk(z) > lk(mean) - 10);
  return lk(g2.reduce((a, b) => a + b, 0) / g2.length);
}

export function truePeak(L, R) {
  let pk = 0;
  for (const x of [L, R]) {
    for (let i = 1; i < x.length - 2; i++) {
      for (const t of [0.25, 0.5, 0.75]) {
        const a = x[i - 1];
        const b = x[i];
        const c = x[i + 1];
        const d = x[i + 2];
        const v = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
        if (Math.abs(v) > pk) pk = Math.abs(v);
      }
    }
  }
  return pk;
}

export function writeWav(file, L, R, n) {
  const buf = Buffer.alloc(44 + n * 8);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 8, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(3, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 8, 28);
  buf.writeUInt16LE(8, 32);
  buf.writeUInt16LE(32, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) {
    buf.writeFloatLE(L[i], 44 + i * 8);
    buf.writeFloatLE(R[i], 48 + i * 8);
  }
  fs.writeFileSync(file, buf);
}
