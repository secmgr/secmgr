import { BEAT, clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { blink, caret, charPositions, fancyText, mark, wordmarkLayout } from "../lib/draw.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 6;
const MEET_AT = 0.25;
const MEET_CPS = 8;
const RING_AT = 1.0;
const SPLIT_AT = 1.5;
const LOCK_AT = 2.0;
const SLOGAN_AT = 4.0;
const SLOGAN = ["The", "open", "source", "secret", "manager", "for", "teams."];
const WM = 150;

function mixHex(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * clamp(k))).join(",")})`;
}

function drawMeet(ctx, t) {
  const size = 150;
  const word = "Meet";
  setFont(ctx, size, 500, SANS, -0.04);
  const n = clamp(Math.floor((t - MEET_AT) * MEET_CPS) + 1, 0, 4);
  const shown = t < MEET_AT ? "" : word.slice(0, n);
  const w = ctx.measureText(shown).width;
  const out = p(t, RING_AT - 0.08, 0.42, E.inSoft);
  const x0 = W / 2 - w / 2 - out * 60;
  const y = H / 2 + size * 0.36;
  ctx.save();
  ctx.globalAlpha = 1 - out;
  if (out > 0.01) ctx.filter = `blur(${(out * 22).toFixed(1)}px)`;
  const xs = charPositions(ctx, shown);
  for (let i = 0; i < shown.length; i++) {
    const k = p(t, MEET_AT + i / MEET_CPS, 0.2);
    ctx.save();
    ctx.globalAlpha *= clamp(k * 2);
    ctx.fillStyle = th.text;
    ctx.fillText(shown[i], x0 + xs[i], y + (1 - k) * 12);
    ctx.restore();
  }
  ctx.restore();
  const doneAt = MEET_AT + 4 / MEET_CPS;
  caret(ctx, x0 + w + 10, y, size, th.accent, (t < MEET_AT ? blink(t, 0) : blink(t, doneAt)) * (1 - out));
}

function lockup(ctx, t) {
  const L = wordmarkLayout(ctx, WM);
  const solo = 300;
  const formK = sp(t, LOCK_AT, { k: 160, c: 22 });
  const ms = lerp(solo, L.ms, formK);
  const total = lerp(ms, L.w, formK);
  const up = sp(t, SLOGAN_AT, { k: 120, c: 20 });
  const scale = lerp(1, 0.78, up) * (1 + p(t, 2.2, 6, E.inOutSoft) * 0.03);
  const cy = lerp(H / 2, H / 2 - 92, up);
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -cy);
  const mx = W / 2 - total / 2 + ms / 2;
  const appear = sp(t, RING_AT, { k: 140, c: 18 });
  const draw = p(t, RING_AT, 0.6, E.outSoft);
  const split = sp(t, SPLIT_AT, { k: 200, c: 16 });
  const weave = p(t, LOCK_AT - 0.12, 0.2, E.out);
  if (t >= RING_AT - 0.01) {
    const s = ms * lerp(0.55, 1, appear);
    ctx.save();
    ctx.globalAlpha = clamp(appear * 2);
    const blur = (1 - clamp(appear * 1.3)) * 18;
    if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    mark(ctx, mx, cy, s, th.ink, { split: clamp(split, 0, 1.15), draw, weave });
    ctx.restore();
  }
  if (t >= LOCK_AT - 0.05) {
    const tx = mx + ms / 2 + L.gap;
    const word = "secmgr";
    fancyText(ctx, word, tx, cy + WM * 0.272, {
      size: WM,
      weight: 500,
      tracking: -0.035,
      color: th.ink,
      each: (i) => {
        const k = p(t, LOCK_AT + 0.02 + i * 0.055, 0.55, E.out);
        return { alpha: clamp(k * 1.7), dx: (1 - k) * -40, blur: (1 - k) * 16 };
      },
    });
  }
  ctx.restore();
  if (t >= LOCK_AT && t < LOCK_AT + 0.9) {
    const k = p(t, LOCK_AT, 0.9, E.out);
    ctx.save();
    ctx.strokeStyle = `rgba(26,26,25,${0.16 * (1 - k)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 160 + k * 900, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(26,26,25,${0.1 * (1 - k)})`;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 120 + k * 620, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function slogan(ctx, t) {
  if (t < SLOGAN_AT - 0.1) return;
  const size = 64;
  setFont(ctx, size, 500, SANS, -0.03);
  const full = SLOGAN.join(" ");
  const xs = charPositions(ctx, full);
  const total = xs[full.length];
  const x0 = W / 2 - total / 2;
  const y = H / 2 + 150;
  let ci = 0;
  for (let wi = 0; wi < SLOGAN.length; wi++) {
    const wd = SLOGAN[wi];
    const at = SLOGAN_AT + wi * (BEAT / 2);
    for (let i = 0; i < wd.length; i++) {
      const k = p(t, at + i * 0.018, 0.6, E.out);
      const ck = p(t, at + 0.22, 0.55, E.inOut);
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.6);
      const blur = (1 - k) * 14;
      if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
      ctx.fillStyle = mixHex(th.accent, th.text, ck);
      ctx.fillText(wd[i], x0 + xs[ci + i], y + (1 - k) * 34);
      ctx.restore();
    }
    ci += wd.length + 1;
  }
}

export default {
  id: "intro",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    const bloom = p(t, LOCK_AT, 1.2, E.out);
    aura(ctx, t + 6, { alpha: 0.18 + bloom * 0.5 - p(t, SLOGAN_AT, 1.5) * 0.25, spread: lerp(0.7, 1.1, bloom) });
    dotGrid(ctx, t, {
      alpha: 0.22,
      gap: 22,
      color: th.text,
      reveal: p(t, SLOGAN_AT - 0.1, 2.2, E.outSoft),
      max: 1.7,
      wave: 0.6,
      mask: (x, y) => {
        const dx = (x - W / 2) / 760;
        const dy = (y - H / 2) / 300;
        return clamp(Math.hypot(dx, dy) - 0.55, 0, 1) * 1.6;
      },
    });
    const push = 1 + p(t, 0, 8, E.inOutSoft) * 0.04 + p(t, 7.55, 0.45, E.in) * 0.1;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(push, push);
    ctx.translate(-W / 2, -H / 2);
    if (t < RING_AT + 0.4) drawMeet(ctx, t);
    lockup(ctx, t);
    slogan(ctx, t);
    ctx.restore();
  },
  cues() {
    const c = [];
    for (let i = 0; i < 4; i++) c.push({ t: START + MEET_AT + i / MEET_CPS, type: "key", v: i + 3 });
    c.push({ t: START + RING_AT, type: "ring" });
    c.push({ t: START + SPLIT_AT, type: "split" });
    c.push({ t: START + LOCK_AT, type: "hit" });
    for (let i = 0; i < 6; i++) c.push({ t: START + LOCK_AT + 0.02 + i * 0.055, type: "tick", v: i });
    for (let i = 0; i < SLOGAN.length; i++) c.push({ t: START + SLOGAN_AT + i * (BEAT / 2), type: "word", v: i });
    return c;
  },
};
