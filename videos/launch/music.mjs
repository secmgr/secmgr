import fs from "node:fs";
import path from "node:path";
import { BAR, BEAT, DURATION, OUT, rng } from "./lib/core.mjs";
import { SCENES } from "./scenes/index.mjs";

const SR = 48000;
const LEN = Math.ceil((DURATION + 0.5) * SR);
const rand = rng(42);
const TAU = Math.PI * 2;

function bus() {
  return { L: new Float32Array(LEN), R: new Float32Array(LEN) };
}

const B = {
  drums: bus(),
  kick: bus(),
  bass: bus(),
  pad: bus(),
  arp: bus(),
  fx: bus(),
  ui: bus(),
  verbSend: bus(),
  delaySend: bus(),
};

function add(b, start, sig, { gain = 1, pan = 0, verb = 0, delay = 0, sigR } = {}) {
  const i0 = Math.round(start * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const R = sigR ?? sig;
  for (let i = 0; i < sig.length; i++) {
    const j = i0 + i;
    if (j < 0 || j >= LEN) continue;
    const l = sig[i] * gl;
    const r = R[i] * gr;
    b.L[j] += l;
    b.R[j] += r;
    if (verb) {
      B.verbSend.L[j] += l * verb;
      B.verbSend.R[j] += r * verb;
    }
    if (delay) {
      B.delaySend.L[j] += l * delay;
      B.delaySend.R[j] += r * delay;
    }
  }
}

const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

function svf() {
  let ic1 = 0;
  let ic2 = 0;
  return (x, fc, q = Math.SQRT1_2, mode = "lp") => {
    const g = Math.tan((Math.PI * Math.min(fc, SR * 0.45)) / SR);
    const k = 1 / q;
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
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

function sawOsc(freq, phase0 = rand()) {
  let ph = phase0;
  const dt = freq / SR;
  return () => {
    ph += dt;
    if (ph >= 1) ph -= 1;
    return 2 * ph - 1 - polyblep(ph, dt);
  };
}

function noise() {
  return rand() * 2 - 1;
}

function kick(gain = 1) {
  const n = Math.round(0.55 * SR);
  const s = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 46 + 120 * Math.exp(-t / 0.032) + 40 * Math.exp(-t / 0.006);
    ph += (TAU * f) / SR;
    const env = Math.min(1, t / 0.0015) * Math.exp(-t / 0.19) * (t < 0.36 ? 1 : Math.max(0, 1 - (t - 0.36) / 0.12));
    let v = Math.sin(ph) * env;
    v += noise() * Math.exp(-t / 0.0025) * 0.25;
    s[i] = Math.tanh(v * 1.7) * 0.82 * gain;
  }
  return s;
}

function clap() {
  const n = Math.round(0.5 * SR);
  const s = new Float32Array(n);
  const f1 = svf();
  const f2 = svf();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let env = 0;
    for (const o of [0, 0.009, 0.018, 0.026]) if (t >= o) env = Math.max(env, Math.exp(-(t - o) / 0.006));
    env = Math.max(env, t > 0.026 ? 0.55 * Math.exp(-(t - 0.026) / 0.11) : 0);
    const x = noise() * env;
    s[i] = f2(f1(x, 1250, 0.8, "bp"), 450, 0.7, "hp") * 2.2;
  }
  return s;
}

function snare(gain = 1) {
  const n = Math.round(0.35 * SR);
  const s = new Float32Array(n);
  const f = svf();
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (TAU * (190 + 60 * Math.exp(-t / 0.01))) / SR;
    const tone = Math.sin(ph) * Math.exp(-t / 0.05) * 0.6;
    const nz = f(noise(), 1800, 0.6, "hp") * Math.exp(-t / 0.11);
    s[i] = (tone + nz) * gain;
  }
  return s;
}

const HAT_F = [205.3, 304.4, 369.6, 522.7, 540, 800];
function hat(decay = 0.035, gain = 1) {
  const n = Math.round(Math.min(1.2, decay * 7) * SR);
  const s = new Float32Array(n);
  const f1 = svf();
  const f2 = svf();
  const ph = HAT_F.map(() => rand());
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let m = 0;
    for (let k = 0; k < 6; k++) {
      ph[k] += (HAT_F[k] * 2.1) / SR;
      if (ph[k] > 1) ph[k] -= 1;
      m += ph[k] < 0.5 ? 1 : -1;
    }
    const x = m * 0.12 + noise() * 0.6;
    const env = Math.min(1, t / 0.0008) * Math.exp(-t / decay);
    s[i] = f2(f1(x, 7400, 0.9, "hp"), 11000, 0.7, "lp") * env * gain;
  }
  return s;
}

function shaker(gain = 1) {
  const n = Math.round(0.09 * SR);
  const s = new Float32Array(n);
  const f = svf();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.008) * Math.exp(-t / 0.025);
    s[i] = f(noise(), 6500, 1.2, "bp") * env * gain;
  }
  return s;
}

function cymbal(len = 2.4, gain = 1, reverse = false) {
  const n = Math.round(len * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const fl = svf();
  const fr = svf();
  const ph = HAT_F.map(() => rand());
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let m = 0;
    for (let k = 0; k < 6; k++) {
      ph[k] += (HAT_F[k] * 3.3) / SR;
      if (ph[k] > 1) ph[k] -= 1;
      m += ph[k] < 0.5 ? 1 : -1;
    }
    const env = Math.min(1, t / 0.002) * Math.exp(-t / (len * 0.32));
    L[i] = fl(m * 0.08 + noise() * 0.7, 4200, 0.7, "hp") * env * gain;
    R[i] = fr(m * 0.08 + noise() * 0.7, 4200, 0.7, "hp") * env * gain;
  }
  if (reverse) {
    L.reverse();
    R.reverse();
  }
  return { L, R };
}

function impact(gain = 1, len = 2.2) {
  const n = Math.round(len * SR);
  const s = new Float32Array(n);
  const f = svf();
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fr = 30 + 55 * Math.exp(-t / 0.18);
    ph += (TAU * fr) / SR;
    const boom = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t / 0.7);
    const nz = f(noise(), 900 + 3000 * Math.exp(-t / 0.08), 0.6, "lp") * Math.exp(-t / 0.25) * 0.5;
    s[i] = Math.tanh((boom * 1.2 + nz) * 1.3) * gain;
  }
  return s;
}

function riser(len, gain = 1, f0 = 250, f1 = 7000) {
  const n = Math.round(len * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const fl = svf();
  const fr = svf();
  const saw = sawOsc(110);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const fc = f0 * (f1 / f0) ** (k * k);
    const env = k ** 2.2;
    ph += (TAU * (110 * 2 ** (k * 2))) / SR;
    const tone = Math.sin(ph) * 0.08 + saw() * 0.0;
    L[i] = (fl(noise(), fc, 2.2, "bp") * 0.9 + tone) * env * gain;
    R[i] = (fr(noise(), fc * 1.03, 2.2, "bp") * 0.9 + tone) * env * gain;
  }
  return { L, R };
}

function whoosh(len, gain = 1, dir = 1) {
  const n = Math.round(len * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const f1 = svf();
  const f2 = svf();
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const env = Math.sin(Math.PI * k) ** 1.6;
    const fc = 400 + 4200 * Math.sin(Math.PI * Math.min(1, k * 1.1)) ** 2;
    const x = noise();
    const pan = dir * (k * 2 - 1);
    const v = f2(f1(x, fc, 1.4, "bp"), 9000, 0.7, "lp") * env * gain;
    L[i] = v * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    R[i] = v * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  }
  return { L, R };
}

function blip(f0, f1, len, gain = 1, shape = 0.02) {
  const n = Math.round(len * SR);
  const s = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const k = i / n;
    const f = f0 * (f1 / f0) ** k;
    ph += (TAU * f) / SR;
    s[i] = Math.sin(ph) * Math.min(1, t / 0.0015) * Math.exp(-t / shape) * gain;
  }
  return s;
}

function keyClick(gain = 1, soft = false) {
  const n = Math.round(0.05 * SR);
  const s = new Float32Array(n);
  const f = svf();
  const fc = 2400 + rand() * 2600;
  const tone = 1300 + rand() * 900;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (TAU * tone) / SR;
    const c = f(noise(), fc, 1.6, "bp") * Math.exp(-t / 0.0035);
    const b = Math.sin(ph) * Math.exp(-t / 0.009) * 0.25;
    const thock = Math.sin(TAU * 220 * t) * Math.exp(-t / 0.012) * (soft ? 0.15 : 0.3);
    s[i] = (c * 1.2 + b + thock) * gain;
  }
  return s;
}

function mouseClick(gain = 1) {
  const n = Math.round(0.12 * SR);
  const s = new Float32Array(n);
  const f = svf();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let e = Math.exp(-t / 0.0018);
    if (t > 0.07) e += 0.6 * Math.exp(-(t - 0.07) / 0.0015);
    s[i] = f(noise(), 3200, 1.4, "bp") * e * 1.6 * gain + Math.sin(TAU * 1800 * t) * Math.exp(-t / 0.006) * 0.2 * gain;
  }
  return s;
}

function thock(gain = 1, f0 = 170) {
  const n = Math.round(0.2 * SR);
  const s = new Float32Array(n);
  const f = svf();
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (TAU * (f0 + 90 * Math.exp(-t / 0.01))) / SR;
    s[i] =
      (Math.sin(ph) * Math.exp(-t / 0.035) * 0.9 + f(noise(), 1300, 1.0, "bp") * Math.exp(-t / 0.006) * 1.4) * gain;
  }
  return s;
}

function metalClunk(gain = 1) {
  const n = Math.round(0.9 * SR);
  const s = new Float32Array(n);
  const parts = [1, 2.76, 5.4, 8.93];
  const ph = parts.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    parts.forEach((pp, k) => {
      ph[k] += (TAU * 520 * pp) / SR;
      v += (Math.sin(ph[k]) * Math.exp(-t / (0.12 / (k + 1)))) / (k + 1);
    });
    const thud = Math.sin(TAU * 90 * t) * Math.exp(-t / 0.08);
    s[i] = (v * 0.5 + thud * 0.8 + noise() * Math.exp(-t / 0.004) * 0.6) * gain;
  }
  return s;
}

const CH = {
  Dm9: { notes: [50, 53, 57, 60, 64], root: 38 },
  Bb: { notes: [46, 50, 53, 57, 60], root: 34 },
  F: { notes: [53, 57, 60, 64, 67], root: 41 },
  C: { notes: [48, 52, 55, 57, 62], root: 36 },
};

const BARS = [];
const cycle = ["Dm9", "Bb", "F", "C"];
for (let b = 0; b < 32; b++) {
  let chord;
  let sec;
  if (b <= 2) [chord, sec] = [["Dm9", "Bb", "F"][b], "intro"];
  else if (b === 3) [chord, sec] = ["C", "meet"];
  else if (b === 4) [chord, sec] = ["Bb", "hit"];
  else if (b <= 16) [chord, sec] = [cycle[(b - 5) % 4], b >= 11 ? "grooveA+" : "grooveA"];
  else if (b <= 18) [chord, sec] = [b === 17 ? "Dm9" : "Bb", "dark"];
  else if (b <= 23) [chord, sec] = [cycle[(b - 19) % 4], b === 21 ? "break" : "grooveB"];
  else if (b <= 25) [chord, sec] = [b === 24 ? "Bb" : "C", "breakdown"];
  else if (b <= 27) [chord, sec] = ["Dm9", "slams"];
  else [chord, sec] = [["F", "Bb", "F", "F"][b - 28], "end"];
  BARS.push({ chord, sec, t: b * BAR });
}

function padNote(midi, len, { cutoff = 1800, gain = 0.06, attack = 0.5, release = 0.9, voices = 7 } = {}) {
  const n = Math.round((len + release) * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const f = mtof(midi);
  for (let v = 0; v < voices; v++) {
    const det = (v - (voices - 1) / 2) / ((voices - 1) / 2);
    const osc = sawOsc(f * 2 ** ((det * 14) / 1200));
    const pan = det * 0.8;
    const gl = Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < n; i++) {
      const x = osc();
      L[i] += x * gl;
      R[i] += x * gr;
    }
  }
  const fl = svf();
  const fr = svf();
  const lfoPh = rand() * TAU;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / attack) * (t > len ? Math.exp(-(t - len) / (release * 0.35)) : 1);
    const fc = cutoff * (0.75 + 0.25 * Math.sin(lfoPh + t * 0.9)) * (0.6 + 0.4 * Math.min(1, t / (attack * 2)));
    L[i] = (fl(L[i], fc, 0.6) * env * gain) / voices;
    R[i] = (fr(R[i], fc, 0.6) * env * gain) / voices;
  }
  return { L, R };
}

function pluck(midi, { gain = 0.1, cutoff = 3200, decay = 0.16, bright = 1 } = {}) {
  const n = Math.round(0.6 * SR);
  const s = new Float32Array(n);
  const f = mtof(midi);
  const o1 = sawOsc(f);
  const o2 = sawOsc(f * 1.004);
  const flt = svf();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fc = 260 + cutoff * bright * Math.exp(-t / 0.09);
    const env = Math.min(1, t / 0.002) * Math.exp(-t / decay);
    s[i] = flt((o1() + o2() * 0.7) * 0.5, fc, 0.9) * env * gain;
  }
  return s;
}

function bassNote(midi, len, { gain = 0.5, sub = 1, grit = 0.35, cutoff = 420 } = {}) {
  const n = Math.round((len + 0.05) * SR);
  const s = new Float32Array(n);
  const f = mtof(midi);
  let ph = 0;
  const saw = sawOsc(f);
  const flt = svf();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (TAU * f) / SR;
    const env =
      Math.min(1, t / 0.004) * (t > len ? Math.max(0, 1 - (t - len) / 0.05) : 1) * (0.85 + 0.15 * Math.exp(-t / 0.08));
    const mid = flt(saw(), cutoff + 900 * Math.exp(-t / 0.06), 1.1) * grit;
    s[i] = Math.tanh((Math.sin(ph) * sub + mid) * 1.3) * env * gain;
  }
  return s;
}

const kicks = [];

function drums(bar) {
  const { sec, t } = bar;
  const groove = sec.startsWith("groove");
  const plus = sec.endsWith("+") || sec === "grooveB";
  if (groove) {
    for (let b = 0; b < 4; b++) {
      add(B.kick, t + b * BEAT, kick(1), { gain: 0.95 });
      kicks.push(t + b * BEAT);
      if (b % 2 === 1) add(B.drums, t + b * BEAT, clap(), { gain: 0.42, verb: 0.18, pan: 0.02 });
      add(B.drums, t + b * BEAT + BEAT / 2, hat(0.04), { gain: 0.2, pan: 0.18 });
      if (plus) add(B.drums, t + b * BEAT + BEAT / 2, hat(0.16), { gain: 0.07, pan: -0.25, verb: 0.05 });
      for (const s of [0.25, 0.75])
        add(B.drums, t + b * BEAT + s * BEAT, shaker(), { gain: 0.13 + (plus ? 0.04 : 0), pan: -0.35 });
    }
  } else if (sec === "break") {
    for (let b = 0; b < 4; b++) {
      add(B.drums, t + b * BEAT + BEAT / 2, hat(0.04), { gain: 0.2, pan: 0.18 });
      for (const s of [0.25, 0.75]) add(B.drums, t + b * BEAT + s * BEAT, shaker(), { gain: 0.15, pan: -0.35 });
    }
    add(B.drums, t + 3 * BEAT, clap(), { gain: 0.38, verb: 0.3 });
  } else if (sec === "dark") {
    for (const b of [0, 2.5]) {
      add(B.kick, t + b * BEAT, kick(1), { gain: 0.95 });
      kicks.push(t + b * BEAT);
    }
    add(B.drums, t + 2 * BEAT, snare(1), { gain: 0.32, verb: 0.35 });
    add(B.drums, t + 2 * BEAT, clap(), { gain: 0.3, verb: 0.35 });
    for (let s = 0; s < 8; s++) add(B.drums, t + s * BEAT * 0.5 + BEAT * 0.25, hat(0.03), { gain: 0.1, pan: 0.3 });
  } else if (sec === "intro" && bar.t >= 2) {
    for (let s = 0; s < 16; s++)
      add(B.drums, t + s * BEAT * 0.25, hat(0.025), {
        gain: (s % 2 ? 0.05 : 0.09) * (bar.t >= 4 ? 1.4 : 1),
        pan: 0.25,
      });
    if (bar.t >= 4) {
      for (const b of [0, 1, 2, 3]) {
        add(B.kick, t + b * BEAT, kick(0.7), { gain: 0.55 });
        kicks.push(t + b * BEAT);
      }
    }
  }
}

function roll(t0, t1, gain = 0.25) {
  let t = t0;
  while (t < t1 - 0.01) {
    const k = (t - t0) / (t1 - t0);
    const step = k < 0.5 ? BEAT / 2 : k < 0.75 ? BEAT / 4 : BEAT / 8;
    add(B.drums, t, snare(0.5 + k * 0.6), { gain: gain * (0.4 + k * 0.8), verb: 0.25, pan: (rand() - 0.5) * 0.2 });
    t += step;
  }
}

function harmony(bar) {
  const { chord, sec, t } = bar;
  const C = CH[chord];
  const groove = sec.startsWith("groove") || sec === "break";
  if (sec === "slams" || sec === "meet") return;
  let cutoff = 2200;
  let gain = 0.11;
  if (sec === "intro") {
    cutoff = 600 + (t / 6) * 1600;
    gain = 0.1;
  }
  if (sec === "hit") {
    cutoff = 3200;
    gain = 0.15;
  }
  if (sec === "dark") {
    cutoff = 900;
    gain = 0.12;
  }
  if (sec === "breakdown") {
    cutoff = 1600 + (t - 48) * 500;
    gain = 0.14;
  }
  if (sec === "end") {
    cutoff = 2600 - (t - 56) * 180;
    gain = 0.13 * (t >= 62 ? 0.7 : 1);
  }
  const notes = sec === "dark" ? C.notes.map((m) => m - 12).slice(0, 4) : C.notes;
  const len = sec === "end" && t >= 62 ? 1.6 : BAR;
  for (const m of notes) {
    const p2 = padNote(m, len, {
      cutoff,
      gain,
      attack: sec === "intro" && t === 0 ? 1.4 : sec === "hit" ? 0.01 : 0.12,
      release: 1.2,
    });
    add(B.pad, t, p2.L, { sigR: p2.R, verb: 0.35 });
  }
  if (sec === "end" || sec === "hit" || sec === "breakdown") {
    const p3 = padNote(C.notes[4] + 12, len, { cutoff: cutoff * 1.4, gain: gain * 0.4, attack: 0.3, release: 1.6 });
    add(B.pad, t, p3.L, { sigR: p3.R, verb: 0.6 });
  }
  const arpOn = groove || sec === "intro" || sec === "breakdown" || sec === "dark" || (sec === "end" && t < 60);
  if (arpOn) {
    const pat = [0, 2, 4, 1, 3, 2, 4, 3, 0, 2, 4, 1, 3, 4, 2, 1];
    const steps = 16;
    for (let s = 0; s < steps; s++) {
      const m = C.notes[pat[s] % C.notes.length] + 12;
      const st = t + s * (BEAT / 4);
      let bright = 1;
      let gain2 = 0.075;
      if (sec === "intro") {
        bright = 0.25 + (st / 6) * 0.7;
        gain2 = 0.05;
      }
      if (sec === "dark") {
        bright = 0.3;
        gain2 = 0.05;
      }
      if (sec === "breakdown") bright = 0.5 + ((st - 48) / 4) * 0.6;
      if (sec === "end") {
        bright = 0.6;
        gain2 = 0.045 * (1 - (st - 56) / 4);
      }
      const accent = s % 4 === 0 ? 1.15 : s % 2 ? 0.75 : 0.9;
      add(B.arp, st, pluck(m, { gain: gain2 * accent, bright }), {
        pan: s % 2 ? 0.35 : -0.35,
        delay: 0.28,
        verb: 0.15,
      });
    }
  }
  const bassOn = groove || sec === "dark" || sec === "breakdown" || sec === "hit";
  if (bassOn) {
    const r = C.root;
    if (sec === "dark") {
      add(B.bass, t, bassNote(r, BAR - 0.05, { gain: 0.42, grit: 0.12, cutoff: 200 }));
    } else if (sec === "breakdown" || sec === "hit") {
      add(B.bass, t, bassNote(r, BAR - 0.05, { gain: 0.32, grit: 0.05, cutoff: 160 }));
    } else {
      const hits = [
        [0, 0.45, r],
        [0.5, 0.42, r],
        [1.5, 0.42, r],
        [2, 0.4, r + 12],
        [2.5, 0.42, r],
        [3.5, 0.42, r + 7],
      ];
      for (const [b, l, m] of hits)
        add(B.bass, t + b * BEAT, bassNote(m, l * BEAT * 2, { gain: 0.42, grit: sec === "break" ? 0.5 : 0.35 }));
    }
  }
}

function hitAt(t, big = false) {
  add(B.fx, t, impact(big ? 0.9 : 0.7), { verb: 0.35 });
  const c = cymbal(big ? 3.2 : 2.4, big ? 0.4 : 0.32);
  add(B.fx, t, c.L, { sigR: c.R, verb: 0.2 });
  add(B.kick, t, kick(1.1), { gain: 1 });
  kicks.push(t);
}

function stab(t, chord, gain = 0.2) {
  const C = CH[chord];
  for (const m of [...C.notes, C.notes[0] + 12]) {
    const s = padNote(m, 0.14, { cutoff: 4200, gain, attack: 0.003, release: 0.5, voices: 5 });
    add(B.pad, t, s.L, { sigR: s.R, verb: 0.55 });
  }
  add(B.bass, t, bassNote(C.root, 0.4, { gain: 0.5, grit: 0.4 }));
}

function crash(t, gain = 0.28) {
  const c = cymbal(2.6, gain);
  add(B.fx, t, c.L, { sigR: c.R, verb: 0.15 });
}

function reverseCrash(tEnd, len = 1.2, gain = 0.3) {
  const c = cymbal(len, gain, true);
  add(B.fx, tEnd - len, c.L, { sigR: c.R, verb: 0.1 });
}

function arrangement() {
  for (const bar of BARS) {
    drums(bar);
    harmony(bar);
  }
  const r1 = riser(1.5, 0.22);
  add(B.fx, 4.5, r1.L, { sigR: r1.R, verb: 0.2 });
  reverseCrash(6.0, 0.9, 0.28);
  add(B.fx, 6.0, impact(0.35, 1.2), { verb: 0.5 });
  const drone = padNote(48, 2, { cutoff: 700, gain: 0.05, attack: 0.3, release: 0.6, voices: 5 });
  add(B.pad, 6.0, drone.L, { sigR: drone.R, verb: 0.4 });
  reverseCrash(8.0, 1.0, 0.32);
  const r2 = riser(1.0, 0.16, 400, 6000);
  add(B.fx, 7.0, r2.L, { sigR: r2.R, verb: 0.3 });
  hitAt(8.0, true);
  roll(9.0, 10.0, 0.2);
  const r3 = riser(2.0, 0.18);
  add(B.fx, 8.0, r3.L, { sigR: r3.R, verb: 0.2 });
  crash(10.0, 0.32);
  add(B.fx, 10.0, impact(0.5, 1.2), { verb: 0.2 });
  crash(18.0, 0.2);
  crash(26.0, 0.22);
  roll(33.0, 34.0, 0.22);
  reverseCrash(34.0, 0.8, 0.26);
  hitAt(34.0, false);
  crash(38.0, 0.3);
  add(B.fx, 38.0, impact(0.45, 1.2), { verb: 0.2 });
  reverseCrash(44.0, 0.9, 0.26);
  crash(44.0, 0.28);
  add(B.kick, 44.0, kick(1.1), { gain: 1 });
  add(B.fx, 48.0, impact(0.5, 2.0), { verb: 0.5 });
  const r4 = riser(2.0, 0.22, 300, 8000);
  add(B.fx, 50.0, r4.L, { sigR: r4.R, verb: 0.2 });
  roll(51.0, 52.0, 0.25);
  const slamChords = ["Dm9", "Bb", "F", "C"];
  for (let i = 0; i < 4; i++) {
    const t = 52 + i;
    stab(t, slamChords[i], 0.2);
    add(B.kick, t, kick(1.1), { gain: 1 });
    kicks.push(t);
    crash(t, 0.2);
    add(B.fx, t, impact(0.4, 0.9), { verb: 0.3 });
    if (i < 3) add(B.drums, t + 0.75, clap(), { gain: 0.3, verb: 0.4 });
  }
  roll(55.0, 56.0, 0.28);
  const r5 = riser(1.0, 0.25, 500, 9000);
  add(B.fx, 55.0, r5.L, { sigR: r5.R, verb: 0.2 });
  reverseCrash(56.0, 1.0, 0.32);
  hitAt(56.0, true);
  const tail = padNote(29, 6.5, { cutoff: 300, gain: 0.16, attack: 0.05, release: 1.5, voices: 3 });
  add(B.bass, 56.0, tail.L, { sigR: tail.R });
}

function sfx(cues) {
  const pitchOf = { key: 0 };
  for (const c of cues) {
    const t = c.t;
    const pan = c.pan ?? (rand() - 0.5) * 0.3;
    switch (c.type) {
      case "key":
        add(B.ui, t, keyClick(c.soft ? 0.16 : 0.22, c.soft), { pan: (rand() - 0.5) * 0.4 });
        break;
      case "swap":
      case "word": {
        const w = whoosh(0.22, 0.05, rand() > 0.5 ? 1 : -1);
        add(B.ui, t - 0.05, w.L, { sigR: w.R, verb: 0.2 });
        break;
      }
      case "pop":
        add(B.ui, t, blip(820 + (c.v ?? 0) * 80, 480, 0.09, 0.12, 0.03), { pan, verb: 0.15 });
        break;
      case "tick":
        add(B.ui, t, blip(2400 + (c.v ?? 0) * 120, 2200, 0.03, 0.05, 0.008), { pan: (rand() - 0.5) * 0.5 });
        break;
      case "click":
        add(B.ui, t, mouseClick(0.3), { pan: 0.1 });
        break;
      case "keycap":
        add(B.ui, t, thock(0.38), { pan: 0.05, verb: 0.08 });
        break;
      case "keydrop":
        add(B.ui, t + 0.12, thock(0.3, 120), { pan, verb: 0.15 });
        break;
      case "enter":
        add(B.ui, t, thock(0.4, 140), { verb: 0.1 });
        break;
      case "whoosh":
      case "swish": {
        const len = c.dur ?? 0.5;
        const w = whoosh(len, c.type === "whoosh" ? 0.16 : 0.08, rand() > 0.5 ? 1 : -1);
        add(B.fx, t - len * 0.35, w.L, { sigR: w.R, verb: 0.15 });
        break;
      }
      case "scramble": {
        for (let s = 0; s < (c.dur ?? 0.5) * 34; s++)
          add(B.ui, t + s / 34, blip(1800 + rand() * 1600, 1700, 0.02, 0.025, 0.005), { pan: (rand() - 0.5) * 0.6 });
        break;
      }
      case "drop":
        add(B.ui, t, thock(0.35, 110), { verb: 0.2 });
        add(B.ui, t, blip(300, 120, 0.2, 0.15, 0.06), { verb: 0.2 });
        break;
      case "suck": {
        const w = riser(0.65, 0.16, 800, 9000);
        add(B.fx, t, w.L, { sigR: w.R });
        break;
      }
      case "lock":
        add(B.fx, t, metalClunk(0.35), { verb: 0.4 });
        add(B.kick, t, kick(0.9), { gain: 0.7 });
        break;
      case "split":
        add(B.ui, t, blip(220, 330, 0.5, 0.12, 0.2), { verb: 0.4 });
        break;
      default:
        break;
    }
    pitchOf.key++;
  }
}

function sidechain() {
  const env = new Float32Array(LEN).fill(1);
  for (const k of kicks) {
    const i0 = Math.round(k * SR);
    const n = Math.round(0.42 * SR);
    for (let i = 0; i < n; i++) {
      const j = i0 + i;
      if (j >= LEN) break;
      const t = i / SR;
      const g = 1 - 0.62 * Math.exp(-t / 0.11) * (t < 0.004 ? t / 0.004 : 1);
      env[j] = Math.min(env[j], g);
    }
  }
  for (const b of [B.bass, B.pad, B.arp]) {
    for (let i = 0; i < LEN; i++) {
      b.L[i] *= env[i];
      b.R[i] *= env[i];
    }
  }
}

function fft(re, im, invert = false) {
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
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      const half = len >> 1;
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
  if (invert)
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
}

function convolveStereo(L, R, irL, irR) {
  let n = 1;
  while (n < LEN + irL.length) n <<= 1;
  const out = [];
  const pairs = [
    [L, irL],
    [R, irR],
  ];
  for (const [x, h] of pairs) {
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
    out.push(Float32Array.from(xr.subarray(0, LEN)));
  }
  return out;
}

function makeIR(len = 3.2, decay = 0.9) {
  const n = Math.round(len * SR);
  const mk = () => {
    const h = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const pre = 0.018;
      if (t < pre) continue;
      const tt = t - pre;
      const a = Math.exp(-tt / (decay * 0.36));
      const damp = Math.min(0.95, 0.15 + tt * 0.45);
      lp = lp * damp + noise() * (1 - damp);
      h[i] = lp * a * (1 + damp * 1.5);
    }
    for (let k = 0; k < 14; k++) {
      const i = Math.round((0.004 + rand() * 0.07) * SR);
      h[i] += (rand() - 0.5) * 0.6 * Math.exp(-i / SR / 0.05);
    }
    let e = 0;
    for (let i = 0; i < n; i++) e += h[i] * h[i];
    const g = 1 / Math.sqrt(e);
    for (let i = 0; i < n; i++) h[i] *= g * 0.5;
    return h;
  };
  return [mk(), mk()];
}

function pingPong(b, time = BEAT * 0.75, fb = 0.38) {
  const d = Math.round(time * SR);
  const L = new Float32Array(LEN);
  const R = new Float32Array(LEN);
  const fl = svf();
  const fr = svf();
  for (let i = 0; i < LEN; i++) {
    const inL = b.L[i] * 0.5 + b.R[i] * 0.5;
    const dl = i >= d ? R[i - d] : 0;
    const dr = i >= d ? L[i - d] : 0;
    L[i] = fl(inL + dl * fb, 4200, 0.6, "lp");
    R[i] = fr(dr * 1.0, 4200, 0.6, "lp");
  }
  return { L, R };
}

function kWeightedLoudness(L, R) {
  const stage = (x) => {
    const y = new Float64Array(x.length);
    const biq = (inp, out, b0, b1, b2, a1, a2) => {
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
    };
    const tmp = new Float64Array(x.length);
    biq(x, tmp, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585);
    biq(tmp, y, 1.0, -2.0, 1.0, -1.99004745483398, 0.99007225036621);
    return y;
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
  const rel = lk(mean) - 10;
  const g2 = abs.filter((z) => lk(z) > rel);
  return lk(g2.reduce((a, b) => a + b, 0) / g2.length);
}

function limiter(L, R, ceiling = 0.84) {
  const look = Math.round(0.005 * SR);
  const rel = Math.exp(-1 / (0.08 * SR));
  const need = new Float32Array(LEN);
  for (let i = 0; i < LEN; i++) {
    const pk = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    need[i] = pk > ceiling ? ceiling / pk : 1;
  }
  const m = new Float32Array(LEN);
  const dq = new Int32Array(LEN + 1);
  let head = 0;
  let tail = 0;
  for (let i = LEN - 1; i >= 0; i--) {
    while (tail > head && need[dq[tail - 1]] >= need[i]) tail--;
    dq[tail++] = i;
    while (dq[head] > i + look - 1) head++;
    m[i] = need[dq[head]];
  }
  let acc = 0;
  let cur = 1;
  for (let i = 0; i < LEN; i++) {
    acc += m[i];
    if (i >= look) acc -= m[i - look];
    const s2 = acc / Math.min(i + 1, look);
    cur = s2 < cur ? s2 : rel * cur + (1 - rel) * s2;
    L[i] = Math.max(-ceiling, Math.min(ceiling, L[i] * cur));
    R[i] = Math.max(-ceiling, Math.min(ceiling, R[i] * cur));
  }
}

function writeWav(file, L, R, n) {
  const buf = Buffer.alloc(44 + n * 4 * 2);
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

const _t0 = performance.now();
arrangement();
const cues = SCENES.flatMap((s) => (s.cues ? s.cues() : [])).sort((a, b) => a.t - b.t);
sfx(cues);
sidechain();
const dly = pingPong(B.delaySend);
for (let i = 0; i < LEN; i++) {
  B.verbSend.L[i] += dly.L[i] * 0.25;
  B.verbSend.R[i] += dly.R[i] * 0.25;
}
const [irL, irR] = makeIR(3.4, 1.0);
const [vL, vR] = convolveStereo(B.verbSend.L, B.verbSend.R, irL, irR);
const mixL = new Float32Array(LEN);
const mixR = new Float32Array(LEN);
const G = { kick: 0.5, drums: 1.35, bass: 0.42, pad: 2.3, arp: 1.9, fx: 0.75, ui: 1.0 };
const hpL = svf();
const hpR = svf();
const lpL = svf();
const lpR = svf();
for (let i = 0; i < LEN; i++) {
  let l = 0;
  let r = 0;
  for (const [k, g] of Object.entries(G)) {
    l += B[k].L[i] * g;
    r += B[k].R[i] * g;
  }
  l += dly.L[i] * 0.9 + vL[i] * 1.5;
  r += dly.R[i] * 0.9 + vR[i] * 1.5;
  mixL[i] = lpL(hpL(l, 32, 0.7, "hp"), 16500, 0.6, "lp");
  mixR[i] = lpR(hpR(r, 32, 0.7, "hp"), 16500, 0.6, "lp");
}
const end = Math.round(DURATION * SR);
for (let i = Math.round((DURATION - 1.2) * SR); i < LEN; i++) {
  const k = Math.max(0, (end - i) / (1.2 * SR));
  mixL[i] *= k * k;
  mixR[i] *= k * k;
}
{
  const lufs = kWeightedLoudness(mixL, mixR);
  const g = 10 ** ((-13.6 - lufs) / 20);
  for (let i = 0; i < LEN; i++) {
    mixL[i] = Math.tanh(mixL[i] * g * 0.8) / 0.8;
    mixR[i] = Math.tanh(mixR[i] * g * 0.8) / 0.8;
  }
  limiter(mixL, mixR, 0.8);
  for (let pass = 0; pass < 2; pass++) {
    const l2 = kWeightedLoudness(mixL, mixR);
    const g2 = 10 ** ((-14 - l2) / 20);
    for (let i = 0; i < LEN; i++) {
      mixL[i] *= g2;
      mixR[i] *= g2;
    }
    limiter(mixL, mixR, 0.8);
  }
}
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, "music.wav");
writeWav(file, mixL, mixR, end);
