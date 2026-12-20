import { clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, icon, measure, mono, text } from "../lib/draw.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { button, cursor, envDot, ripple, spinner, theme } from "../lib/ui.mjs";

const th = theme(true);
const START = 34;
const LOCK_AT = 0.4;
const DIALOG_AT = 1.0;
const TYPE_AT = 1.4;
const WORD = "production";
const CPS = 1 / 0.062;
const MATCH_AT = TYPE_AT + WORD.length / CPS;
const CLICK_AT = 2.5;
const DONE_AT = 2.95;

function headline(ctx, t) {
  const s = "Production is different.";
  const up = sp(t, DIALOG_AT - 0.1, { k: 140, c: 22 });
  const size = lerp(96, 64, up);
  const y = lerp(250, 150, up);
  setFont(ctx, size, 500, SANS, -0.04);
  const xs = charPositions(ctx, s);
  const x0 = W / 2 - xs[s.length] / 2;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === " ") continue;
    const k = p(t, 0.05 + i * 0.014, 0.6, E.out);
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.6);
    const b = (1 - k) * 14;
    if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
    ctx.fillStyle = i < 10 ? lerpColor("#ff6b72", th.text, p(t, 0.5 + i * 0.02, 0.6)) : th.text;
    ctx.fillText(s[i], x0 + xs[i], y + (1 - k) * 34);
    ctx.restore();
  }
}

function lerpColor(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * clamp(k))).join(",")})`;
}

function bigBadge(ctx, x, y, s, _t, lockK) {
  const e = th.env.production;
  const size = 64;
  const tw = measure(ctx, "production", size, 500);
  const h = size * 1.7;
  const w = size * 0.6 * 2 + size * 0.62 + size * 0.42 + tw + size * 1.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-w / 2, 0);
  box(ctx, 0, -h / 2, w, h, size * 0.42, { fill: e.soft, stroke: "rgba(255,107,114,0.25)" });
  envDot(ctx, size * 0.6 + size * 0.3, 0, e.c, size * 0.3);
  text(ctx, "production", size * 0.6 + size * 0.62 + size * 0.42, size * 0.36, { size, weight: 500, color: e.text });
  const lx = w - size * 0.6 - size * 1.0;
  const ly = -size * 0.52;
  const ls = size * 1.04;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.scale(ls / 24, ls / 24);
  ctx.strokeStyle = e.text;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(3, 11, 18, 11, 2);
  ctx.stroke();
  const lift = (1 - lockK) * 4.5;
  const swing = (1 - lockK) * 0.0;
  ctx.beginPath();
  ctx.moveTo(7, 11 - lift);
  ctx.lineTo(7, 7 - lift);
  ctx.arc(12, 7 - lift, 5, Math.PI, 0);
  ctx.lineTo(17, lockK > 0.98 ? 11 : 9 - lift - swing);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  return w;
}

function dialog(ctx, t, k) {
  const dw = 760;
  const dh = 330;
  ctx.save();
  ctx.globalAlpha = clamp(k * 2);
  const s = lerp(0.92, 1, k);
  ctx.translate(W / 2, H / 2 + 80);
  ctx.scale(s, s);
  ctx.translate(-dw / 2, -dh / 2);
  box(ctx, 0, 0, dw, dh, 20, {
    fill: th.surfaceRaised,
    stroke: th.borderStrong,
    shadow: "xl",
    dark: true,
    shadowRGB: th.shadow,
  });
  const done = p(t, DONE_AT, 0.4, E.out);
  const busy = t > CLICK_AT + 0.05 && t < DONE_AT + 0.1;
  ctx.save();
  ctx.globalAlpha *= 1 - done;
  text(ctx, "Save 4 changes to production?", 36, 62, { size: 26, weight: 600, color: th.text, tracking: -0.01 });
  const bodyW = text(ctx, "Production is protected. Type ", 36, 100, { size: 17, weight: 400, color: th.text2 });
  const pw = mono(ctx, "production", 36 + bodyW, 100, 16.5, th.text, { weight: 500 });
  text(ctx, " to confirm.", 36 + bodyW + pw, 100, { size: 17, weight: 400, color: th.text2 });
  const fx = 36;
  const fy = 132;
  const fw = dw - 72;
  const fh = 58;
  const ringK = p(t, TYPE_AT - 0.25, 1.4, E.out);
  box(ctx, fx, fy, fw, fh, 12, { fill: th.bg, stroke: th.borderStrong });
  if (ringK > 0) {
    ctx.save();
    ctx.globalAlpha *= lerp(0.25, 1, ringK);
    ctx.strokeStyle = th.text;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(fx - 1.5 - ringK * 1.5, fy - 1.5 - ringK * 1.5, fw + 3 + ringK * 3, fh + 3 + ringK * 3, 13.5);
    ctx.stroke();
    ctx.restore();
  }
  const n = clamp(Math.floor((t - TYPE_AT) * CPS), 0, WORD.length);
  const typed = t < TYPE_AT ? "" : WORD.slice(0, n);
  if (!typed) mono(ctx, "production", fx + 20, fy + 37, 20, th.textOff, { weight: 450 });
  const tw = mono(ctx, typed, fx + 20, fy + 37, 20, th.text, { weight: 450 });
  if (t < MATCH_AT + 0.4 && t > TYPE_AT - 0.3) {
    const bl = Math.floor(t * 3) % 2 === 0 || t < MATCH_AT ? 1 : 0;
    ctx.fillStyle = `rgba(236,236,237,${bl})`;
    ctx.fillRect(fx + 22 + tw, fy + 16, 2, 26);
  }
  const ok = sp(t, MATCH_AT, { k: 320, c: 18 });
  if (t > MATCH_AT) {
    ctx.save();
    ctx.translate(fx + fw - 34, fy + fh / 2);
    ctx.scale(ok, ok);
    icon(ctx, "circle-check", -12, -12, 24, th.success);
    ctx.restore();
  }
  const enabled = t > MATCH_AT;
  const press = clamp(1 - Math.abs(t - CLICK_AT) / 0.08);
  const label = "Save 4 changes";
  const bw = measure(ctx, label, 17, 500) + 17 * 2.1;
  const bx = dw - 36 - bw;
  const by = dh - 36 - 46;
  if (busy) {
    box(ctx, bx, by, bw, 46, 8, { fill: th.primary });
    spinner(ctx, bx + bw / 2, by + 23, 11, t, th.onPrimary);
  } else {
    button(ctx, bx, by, label, th, {
      variant: "primary",
      size: 17,
      h: 46,
      press,
      disabled: !enabled,
      glow: enabled ? (1 - p(t, MATCH_AT, 0.9)) * 1 : 0,
    });
  }
  const cw = measure(ctx, "Cancel", 17, 500) + 17 * 2.1;
  button(ctx, bx - 12 - cw, by, "Cancel", th, { size: 17, h: 46 });
  ctx.restore();
  if (done > 0) {
    ctx.save();
    ctx.globalAlpha *= done;
    const ck = sp(t, DONE_AT, { k: 260, c: 16 });
    ctx.translate(dw / 2, dh / 2 - 30);
    ctx.save();
    ctx.scale(ck, ck);
    ctx.fillStyle = th.successSoft;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    icon(ctx, "check", -22, -22, 44, th.success, { stroke: 2.4 });
    ctx.restore();
    text(ctx, "Saved 4 changes to production", 0, 92, { size: 24, weight: 600, color: th.text, align: "center" });
    text(ctx, "You can undo it from the toast.", 0, 126, { size: 17, weight: 400, color: th.text2, align: "center" });
    ctx.restore();
  }
  ctx.restore();
  return { bx, by, bw, dw, dh, s };
}

export default {
  id: "production",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 34, {
      alpha: 0.5 + 0.4 * p(t, LOCK_AT, 0.3) * (1 - p(t, LOCK_AT + 0.3, 1.2)),
      colors: ["#ff6b72", "#a78bfa", "#ff6b72", "#5b9bff"],
      spread: 0.9,
    });
    dotGrid(ctx, t, { alpha: 0.16, gap: 24, color: "#ececed", reveal: p(t, 0, 2, E.outSoft), max: 1.4, wave: 0.8 });
    const push = 1 + p(t, 0, 4, E.inOutSoft) * 0.035;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(push, push);
    ctx.translate(-W / 2, -H / 2);
    headline(ctx, t);
    const lockK = E.back(p(t, LOCK_AT, 0.16, E.in));
    const bk = sp(t, 0.05, { k: 200, c: 18 });
    const toDialog = sp(t, DIALOG_AT, { k: 150, c: 22 });
    const bx = W / 2;
    const by = lerp(H / 2 + 80, H / 2 - 120, toDialog);
    const bs = lerp(lerp(0.6, 1, bk), 0.42, toDialog);
    if (t >= LOCK_AT && t < LOCK_AT + 0.8) {
      const rk = p(t, LOCK_AT + 0.12, 0.8, E.out);
      ctx.save();
      ctx.strokeStyle = `rgba(255,107,114,${0.5 * (1 - rk)})`;
      ctx.lineWidth = 3 * (1 - rk) + 0.5;
      ctx.beginPath();
      ctx.ellipse(bx, by, 260 + rk * 500, 70 + rk * 220, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const dk = sp(t, DIALOG_AT + 0.08, { k: 170, c: 22 });
    let geo = null;
    if (t > DIALOG_AT) geo = dialog(ctx, t, dk);
    ctx.save();
    ctx.globalAlpha = clamp(bk * 2);
    const jolt =
      t > LOCK_AT + 0.12 ? Math.sin((t - LOCK_AT - 0.12) * 50) * Math.exp(-(t - LOCK_AT - 0.12) * 12) * 6 : 0;
    bigBadge(ctx, bx, by + jolt, bs, t, clamp(lockK));
    ctx.restore();
    if (geo) {
      const left = W / 2 - (geo.dw / 2) * geo.s;
      const top = H / 2 + 80 - (geo.dh / 2) * geo.s;
      const tx = left + (geo.bx + geo.bw * 0.6) * geo.s;
      const ty = top + (geo.by + 30) * geo.s;
      const cin = p(t, MATCH_AT + 0.05, CLICK_AT - MATCH_AT - 0.1, E.outSoft);
      const cx = lerp(W - 200, tx, cin);
      const cy = lerp(H + 50, ty, cin);
      const press = clamp(1 - Math.abs(t - CLICK_AT) / 0.08);
      cursor(ctx, cx, cy, { scale: 1.35, press, alpha: p(t, MATCH_AT, 0.2) * (1 - p(t, DONE_AT, 0.3)) });
      ripple(ctx, cx, cy, t - CLICK_AT, "#ececed");
    }
    ctx.restore();
  },
  cues() {
    const c = [
      { t: START + 0.05, type: "word" },
      { t: START + LOCK_AT + 0.12, type: "lock" },
      { t: START + DIALOG_AT, type: "swish", dur: 0.4 },
    ];
    for (let i = 0; i < WORD.length; i++) c.push({ t: START + TYPE_AT + i / CPS, type: "key", v: i });
    c.push({ t: START + MATCH_AT, type: "success" });
    c.push({ t: START + CLICK_AT, type: "click" });
    c.push({ t: START + DONE_AT, type: "chime" });
    return c;
  },
};
