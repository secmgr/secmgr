import { BEAT, clamp, E, H, lerp, MONO, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, fancyText, mark, measure, mono, text, wordmarkLayout } from "../lib/draw.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { theme } from "../lib/ui.mjs";

const lt = theme(false);
const dk = theme(true);
const START = 52;
const SLAMS = [
  { at: 0, s: "Open source.", dark: false },
  { at: 1, s: "MIT licensed.", dark: true },
  { at: 2, s: "Self-hostable.", dark: false },
  { at: 3, s: "npm i -g secmgr", dark: true, mono: true },
];
const TREE = [
  ["apps/web", "Next.js: homepage, dashboard and the /api/v1 API"],
  ["apps/cli", "CLI, published to npm as secmgr"],
  ["packages/db", "Drizzle schema, SQL migrations and runner"],
  ["packages/crypto", "Envelope encryption"],
  ["packages/api", "Shared API schemas"],
  ["packages/ui", "Design tokens, foundation styles and fonts"],
  ["docker", "Self-hosting and local Postgres"],
];
const MIT = [
  "Permission is hereby granted, free of charge, to any person obtaining a copy",
  'of this software and associated documentation files (the "Software"), to deal',
  "in the Software without restriction, including without limitation the rights",
  "to use, copy, modify, merge, publish, distribute, sublicense, and/or sell",
  "copies of the Software, and to permit persons to whom the Software is",
  "furnished to do so, subject to the following conditions:",
];
const END = 4;
const SLOGAN_AT = END + 1.75;
const LINKS_AT = END + 3.25;
const SLOGAN = ["The", "open", "source", "secret", "manager", "for", "teams."];

function slam(ctx, t, sl, i) {
  const th = sl.dark ? dk : lt;
  const lt0 = t - sl.at;
  paper(ctx, th.bg);
  const drift = lt0 * 18;
  if (i === 0) {
    ctx.save();
    ctx.globalAlpha = 0.5 * p(lt0, 0, 0.3);
    TREE.forEach(([a, b], j) => {
      const y = 140 + j * 120 - drift;
      mono(ctx, a, 120, y, 26, lt.textOff, { weight: 500 });
      text(ctx, b, 520, y, { size: 26, weight: 400, color: "#c9c9c4" });
    });
    ctx.restore();
  } else if (i === 1) {
    ctx.save();
    ctx.globalAlpha = 0.55 * p(lt0, 0, 0.3);
    MIT.forEach((ln, j) => {
      mono(ctx, ln, 110, 170 + j * 140 - drift, 25, "#3a3a3f");
    });
    ctx.restore();
  } else if (i === 2) {
    dotGrid(ctx, t, {
      alpha: 0.35,
      gap: 22,
      color: lt.text,
      reveal: p(lt0, 0, 0.6, E.out),
      max: 2,
      wave: 1,
      mask: (x, y) => clamp(Math.hypot((x - W / 2) / 800, (y - H / 2) / 300) - 0.5, 0, 1) * 1.6,
    });
  } else {
    ctx.save();
    ctx.globalAlpha = 0.6;
    aura(ctx, t, { alpha: 0.5, spread: 0.8 });
    ctx.restore();
  }
  const k = p(lt0, 0, 0.42, E.out);
  const s = lerp(1.14, 1, k) * (1 + lt0 * 0.03);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(s, s);
  const b = (1 - k) * 18;
  if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
  if (sl.mono) {
    const size = 120;
    const n = clamp(Math.floor((lt0 - 0.02) / 0.022) + 1, 0, sl.s.length);
    const shown = sl.s.slice(0, n);
    setFont(ctx, size, 500, MONO, 0);
    const full = ctx.measureText(sl.s).width;
    const x0 = -full / 2 + 40;
    mono(ctx, "$", x0 - 110, size * 0.36, size, "#56565c", { weight: 500 });
    const xs = charPositions(ctx, sl.s);
    mono(ctx, shown.slice(0, 9), x0, size * 0.36, size, "#a1a1a7", { weight: 500 });
    if (shown.length > 9) mono(ctx, shown.slice(9), x0 + xs[9], size * 0.36, size, dk.text, { weight: 600 });
    const cx = x0 + xs[n] + 6;
    if (Math.floor(lt0 * 4) % 2 === 0 || lt0 < 0.5) {
      ctx.fillStyle = "#ececed";
      ctx.fillRect(cx, -size * 0.5, size * 0.56, size * 1.0);
    }
  } else {
    const size = 210;
    ctx.globalAlpha = clamp(k * 2);
    fancyText(ctx, sl.s, 0, size * 0.36, {
      size,
      weight: 500,
      tracking: -0.05,
      color: th.text,
      align: "center",
      each: (ci) => {
        const kk = p(lt0, ci * 0.012, 0.4, E.out);
        return { dy: (1 - kk) * 40, alpha: clamp(kk * 2) };
      },
    });
  }
  ctx.restore();
}

function endCard(ctx, t) {
  const th = lt;
  const lt0 = t - END;
  paper(ctx, th.bg);
  const bloom = p(lt0, 0, 1.2, E.out);
  aura(ctx, t, { alpha: 0.25 + bloom * 0.55 - p(lt0, 1.5, 3) * 0.2, spread: lerp(0.6, 1.1, bloom) });
  dotGrid(ctx, t, {
    alpha: 0.2,
    gap: 22,
    color: th.text,
    reveal: p(lt0, 1.6, 2.4, E.outSoft),
    max: 1.6,
    wave: 0.5,
    mask: (x, y) => clamp(Math.hypot((x - W / 2) / 820, (y - H / 2) / 340) - 0.55, 0, 1) * 1.6,
  });
  const WM = 140;
  const L = wordmarkLayout(ctx, WM);
  const solo = 420;
  const formK = sp(lt0, 1.0, { k: 150, c: 22 });
  const ms = lerp(solo, L.ms, formK);
  const total = lerp(ms, L.w, formK);
  const up = sp(lt0, 1.7, { k: 120, c: 20 });
  const push = 1 + p(lt0, 0, 8, E.inOutSoft) * 0.05;
  const cy = lerp(H / 2, H / 2 - 110, up);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(push, push);
  ctx.translate(-W / 2, -H / 2);
  const mx = W / 2 - total / 2 + ms / 2;
  const appear = sp(lt0, 0, { k: 150, c: 17 });
  const draw = p(lt0, 0, 0.5, E.outSoft);
  const split = sp(lt0, 0.35, { k: 210, c: 15 });
  const weave = p(lt0, 0.55, 0.25, E.out);
  ctx.save();
  ctx.globalAlpha = clamp(appear * 2);
  const blur = (1 - clamp(appear * 1.3)) * 22;
  if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
  mark(ctx, mx, cy, ms * lerp(0.5, 1, appear), th.ink, { split: clamp(split, 0, 1.15), draw, weave });
  ctx.restore();
  if (lt0 > 0.98) {
    fancyText(ctx, "secmgr", mx + ms / 2 + L.gap, cy + WM * 0.272, {
      size: WM,
      weight: 500,
      tracking: -0.035,
      color: th.ink,
      each: (i) => {
        const k = p(lt0, 1.02 + i * 0.05, 0.55, E.out);
        return { alpha: clamp(k * 1.7), dx: (1 - k) * -36, blur: (1 - k) * 14 };
      },
    });
  }
  for (const [at, r0, r1, a0] of [
    [0.35, 200, 1100, 0.18],
    [0.5, 150, 760, 0.12],
  ]) {
    const k = p(lt0, at, 1.1, E.out);
    if (k > 0 && k < 1) {
      ctx.save();
      ctx.strokeStyle = `rgba(26,26,25,${a0 * (1 - k)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, lerp(r0, r1, k), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (lt0 > 1.6) {
    const size = 58;
    setFont(ctx, size, 500, SANS, -0.03);
    const full = SLOGAN.join(" ");
    const xs = charPositions(ctx, full);
    const x0 = W / 2 - xs[full.length] / 2;
    const y = cy + 170;
    let ci = 0;
    SLOGAN.forEach((wd, wi) => {
      const at = 1.75 + wi * (BEAT / 2);
      for (let i = 0; i < wd.length; i++) {
        const k = p(lt0, at + i * 0.016, 0.6, E.out);
        const ck = p(lt0, at + 0.22, 0.55, E.inOut);
        ctx.save();
        ctx.globalAlpha = clamp(k * 1.6);
        const b = (1 - k) * 14;
        if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
        const a = [37, 99, 217];
        const z = [26, 26, 25];
        ctx.fillStyle = `rgb(${a.map((v, j) => Math.round(lerp(v, z[j], ck))).join(",")})`;
        ctx.fillText(wd[i], x0 + xs[ci + i], y + (1 - k) * 30);
        ctx.restore();
      }
      ci += wd.length + 1;
    });
  }
  const lk = p(lt0, 3.25, 0.7, E.out);
  if (lk > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(lk * 1.5);
    const y = cy + 290 + (1 - lk) * 20;
    const url = "secmgr.xyz";
    const uw = measure(ctx, url, 30, 500);
    const cmd = "npm i -g secmgr";
    const cw = measure(ctx, cmd, 25, 450, MONO) + 56;
    const gap = 44;
    const totalW = uw + gap + cw;
    const x0 = W / 2 - totalW / 2;
    text(ctx, url, x0, y + 10, { size: 30, weight: 500, color: th.text, tracking: -0.01 });
    ctx.fillStyle = th.borderStrong;
    ctx.fillRect(x0 + uw + gap / 2, y - 16, 1, 32);
    box(ctx, x0 + uw + gap, y - 24, cw, 50, 12, { fill: th.surface, stroke: th.border, shadow: "sm" });
    mono(ctx, "$", x0 + uw + gap + 18, y + 9, 25, th.textOff, { weight: 450 });
    mono(ctx, cmd.slice(0), x0 + uw + gap + 42, y + 9, 25, th.text, { weight: 450 });
    ctx.restore();
  }
  ctx.restore();
  const fade = p(t, 11.25, 0.75, E.inOut);
  if (fade > 0) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

export default {
  id: "finale",
  start: START,
  draw(ctx, t) {
    if (t < END) {
      let idx = 0;
      SLAMS.forEach((s, i) => {
        if (t >= s.at) idx = i;
      });
      slam(ctx, t, SLAMS[idx], idx);
      const flashK = 1 - p(t - SLAMS[idx].at, 0, 0.12);
      if (idx > 0 && flashK > 0) {
        ctx.save();
        ctx.globalAlpha = flashK * 0.35;
        ctx.fillStyle = SLAMS[idx].dark ? "#fff" : "#000";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      const zoomOut = p(t, END - 0.3, 0.3, E.in);
      if (zoomOut > 0) {
        ctx.save();
        ctx.globalAlpha = zoomOut;
        ctx.fillStyle = "#f9f9f8";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    } else endCard(ctx, t);
  },
  cues() {
    const c = SLAMS.map((s) => ({ t: START + s.at, type: "slam", v: s.dark ? 1 : 0 }));
    for (let i = 0; i < 15; i++) c.push({ t: START + 3 + 0.02 + i * 0.022, type: "key", v: i, soft: true });
    c.push({ t: START + END, type: "hit", big: true });
    for (let i = 0; i < 6; i++) c.push({ t: START + END + 1.02 + i * 0.05, type: "tick", v: i });
    SLOGAN.forEach((_, i) => {
      c.push({ t: START + SLOGAN_AT + i * (BEAT / 2), type: "word", v: i });
    });
    c.push({ t: START + LINKS_AT, type: "chime" });
    return c;
  },
};
