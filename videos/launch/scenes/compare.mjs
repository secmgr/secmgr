import { BEAT, clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, clipSq, icon, mono, text } from "../lib/draw.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, S, T } from "../lib/three.mjs";
import { checkbox, checkMark, dashedBox, envBadge, envDot, neq, theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 26;
const MW = 1320;
const COLS = [
  ["development", "24 secrets"],
  ["staging", "24 secrets"],
  ["production", "Reference", true],
  ["preview", "18 secrets"],
];
const ROWS = [
  { key: "API_BASE_URL", cells: ["≠1242", "≠4dbc", "cead", "≠2f05"], bar: "warn" },
  { group: "AWS_", keys: 3, diff: 2, cells: ["2 differ", "2 differ", "ok", "2 missing"] },
  { key: "AWS_ACCESS_KEY_ID", pre: "AWS_", cells: ["≠70f9", "≠1240", "d6c1", "missing"], bar: "danger" },
  { key: "AWS_REGION", pre: "AWS_", cells: ["=75f9", "=75f9", "75f9", "=75f9"], same: true },
  { key: "AWS_SECRET_ACCESS_KEY", pre: "AWS_", cells: ["≠7995", "≠633b", "7edb", "missing"], bar: "danger" },
  { key: "CORS_ORIGINS", cells: ["≠b77c", "≠6ff2", "9d0e", "≠29da"], bar: "warn" },
  { group: "DATABASE_", keys: 3, diff: 3, cells: ["3 differ", "2 differ", "ok", "1 missing"] },
  { key: "DATABASE_POOL_SIZE", pre: "DATABASE_", cells: ["≠f52c", "=8655", "8655", "=8655"], bar: "warn" },
  { key: "DATABASE_REPLICA_URL", pre: "DATABASE_", cells: ["≠a579", "≠bbb4", "4bd4", "missing"], bar: "danger" },
  { key: "DATABASE_URL", pre: "DATABASE_", cells: ["≠5ca6", "≠bd4e", "85d1", "≠bd4e"], bar: "warn" },
  { key: "EMAIL_FROM", cells: ["≠bfa9", "=2b63", "2b63", "=2b63"], bar: "warn" },
  { key: "FEATURE_NEW_CHECKOUT", cells: ["0b83", "0b83", "missing", "0b83"], bar: "danger" },
];
const MATRIX_AT = 1.0;
const RESOLVE_AT = 1.55;
const ONLY_AT = 2.75;

function headline(ctx, t) {
  const size = 80;
  const parts = [
    { w: "Compare", at: 0.0 },
    { env: "staging", at: 0.25 },
    { w: "against", at: 0.5 },
    { env: "production", at: 0.75, lock: true },
  ];
  const bsize = 50;
  setFont(ctx, size, 500, SANS, -0.035);
  const gap = size * 0.26;
  const widths = parts.map((pt) =>
    pt.w ? ctx.measureText(pt.w).width : envBadge(ctx, -9999, -9999, pt.env, th, { size: bsize, lock: pt.lock }),
  );
  const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  const up = sp(t, MATRIX_AT - 0.05, { k: 140, c: 22 });
  const cy = lerp(H / 2, 92, up);
  const sc = lerp(1, 0.62, up);
  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.scale(sc, sc);
  let x = -total / 2;
  parts.forEach((pt, i) => {
    const k = p(t, pt.at, 0.55, E.out);
    const ks = sp(t, pt.at, { k: 240, c: 18 });
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.8);
    const b = (1 - k) * 14;
    if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
    if (pt.w) {
      setFont(ctx, size, 500, SANS, -0.035);
      ctx.fillStyle = th.text;
      ctx.fillText(pt.w, x, size * 0.36 + (1 - k) * 30);
    } else {
      ctx.translate(x + widths[i] / 2, -2);
      const s2 = lerp(0.5, 1, ks);
      ctx.scale(s2, s2);
      envBadge(ctx, -widths[i] / 2, 0, pt.env, th, { size: bsize, lock: pt.lock });
    }
    ctx.restore();
    x += widths[i] + gap;
  });
  ctx.restore();
}

function cellContent(ctx, x, y, s, t, at) {
  const k = p(t, at, 0.35, E.out);
  if (k <= 0) {
    const sh = 0.5 + 0.5 * Math.sin(t * 8 - x * 0.02);
    box(ctx, x, y - 14, 72, 12, 6, { fill: `rgba(26,26,25,${0.05 + sh * 0.04})` });
    return;
  }
  ctx.save();
  ctx.globalAlpha = clamp(k * 1.6);
  const dy = (1 - k) * 8;
  if (s === "missing") {
    const pop = sp(t, at, { k: 320, c: 18 });
    ctx.translate(x + 82, y - 8);
    ctx.scale(lerp(0.7, 1, pop), lerp(0.7, 1, pop));
    dashedBox(ctx, -82, -19, 172, 38, 7, "#d9a5a5", [4, 3], 1.3);
    text(ctx, "Missing", -66, 6, { size: 15.5, weight: 500, color: th.danger });
  } else if (s.endsWith("differ") || s.endsWith("missing")) {
    text(ctx, s, x, y + dy, { size: 15.5, weight: 500, color: s.endsWith("missing") ? th.danger : th.warning });
  } else if (s === "ok") {
    checkMark(ctx, x, y + dy, 22, th.text3);
  } else if (s[0] === "≠") {
    neq(ctx, x, y + dy, 20, th.warning);
    mono(ctx, s.slice(1), x + 22, y + dy, 16, th.text, { weight: 450 });
  } else if (s[0] === "=") {
    checkMark(ctx, x, y + dy, 20, th.text3);
    mono(ctx, s.slice(1), x + 22, y + dy, 16, th.text3, { weight: 450 });
  } else {
    mono(ctx, s, x + 22, y + dy, 16, th.text3, { weight: 450 });
  }
  ctx.restore();
}

function matrix(ctx, t) {
  const keyW = 430;
  const colW = (MW - keyW) / 4;
  const only = p(t, ONLY_AT, 0.5, E.inOut);
  const rowsH = ROWS.map((r) => (r.group ? 50 : 52) * (r.same ? 1 - only : 1));
  const MH = 152 + rowsH.reduce((a, b) => a + b, 0) + 10;
  box(ctx, 0, 0, MW, MH, 16, { fill: th.surface, stroke: th.border, shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, MW, MH, 16);
  checkbox(ctx, 26, 26, only > 0.5, th, 18);
  text(ctx, "Only differences", 56, 41, { size: 16, weight: 500, color: th.text2 });
  text(ctx, "21", 196, 41, { size: 16, weight: 400, color: th.text3 });
  let lx = 246;
  checkMark(ctx, lx, 41, 20, th.text2);
  mono(ctx, "a3f9", lx + 22, 41, 15, th.text2);
  text(ctx, "Same as production", lx + 70, 41, { size: 15, weight: 400, color: th.text2 });
  lx += 236;
  neq(ctx, lx, 41, 18, th.warning);
  text(ctx, "Differs", lx + 22, 41, { size: 15, weight: 400, color: th.text2 });
  lx += 100;
  dashedBox(ctx, lx, 28, 17, 17, 3, th.borderHover, [3, 2], 1);
  text(ctx, "Missing", lx + 26, 41, { size: 15, weight: 400, color: th.text2 });
  const segX = MW - 520;
  text(ctx, "Reference", segX - 96, 41, { size: 15, weight: 400, color: th.text2 });
  box(ctx, segX, 16, 496, 40, 10, { fill: th.fill });
  const segs = ["development", "staging", "production", "preview"];
  segs.forEach((sname, i) => {
    const sx = segX + 4 + i * 122;
    if (sname === "production") box(ctx, sx, 20, 122, 32, 8, { fill: th.surface, shadow: "sm" });
    text(ctx, sname, sx + 61, 41, {
      size: 14.5,
      weight: sname === "production" ? 500 : 450,
      color: sname === "production" ? th.text : th.text2,
      align: "center",
    });
  });
  const hy = 72;
  ctx.fillStyle = th.fill;
  ctx.fillRect(0, hy, MW, 72);
  ctx.fillStyle = th.border;
  ctx.fillRect(0, hy, MW, 1);
  ctx.fillRect(0, hy + 72, MW, 1);
  text(ctx, "KEY", 28, hy + 42, { size: 13.5, weight: 500, color: th.text3, tracking: 0.08 });
  text(ctx, "24", 66, hy + 42, { size: 13.5, weight: 500, color: th.text3 });
  COLS.forEach(([name, sub, lock], i) => {
    const cx = keyW + i * colW;
    ctx.fillStyle = th.border;
    ctx.fillRect(cx, hy, 1, MH);
    envDot(ctx, cx + 24, hy + 26, th.env[name].c, 5);
    const nw = text(ctx, name, cx + 36, hy + 32, { size: 17, weight: 500, color: th.text });
    if (lock) icon(ctx, "lock", cx + 42 + nw, hy + 18, 16, th.text3);
    text(ctx, sub, cx + 22, hy + 56, { size: 14.5, weight: 400, color: th.text3 });
  });
  let y = hy + 73;
  ROWS.forEach((r, ri) => {
    const h = rowsH[ri];
    if (h < 0.5) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, MW, h);
    ctx.clip();
    ctx.globalAlpha = r.same ? 1 - only : 1;
    const by = y + h / 2 + 6;
    if (r.group) {
      ctx.fillStyle = th.bgSubtle;
      ctx.fillRect(0, y, MW, h);
      icon(ctx, "chevron-down", 26, by - 16, 16, th.text3);
      const gw = mono(ctx, r.group, 52, by, 16, th.text, { weight: 500 });
      const kw = text(ctx, `${r.keys} keys`, 60 + gw, by, { size: 15, weight: 400, color: th.text3 });
      const dk = p(t, RESOLVE_AT + 0.3 + ri * 0.03, 0.4);
      text(ctx, `${r.diff} with differences`, 70 + gw + kw, by, {
        size: 15,
        weight: 500,
        color: th.warning,
        alpha: dk,
      });
    } else {
      const lastBar = r.bar && t > RESOLVE_AT + 0.6 + ri * 0.035;
      if (lastBar) {
        const bk = sp(t, RESOLVE_AT + 0.6 + ri * 0.035, { k: 300, c: 22 });
        ctx.fillStyle = r.bar === "danger" ? th.danger : th.warning;
        ctx.beginPath();
        const bh = (h - 18) * clamp(bk);
        ctx.roundRect(0, y + h / 2 - bh / 2, 3.5, bh, 2);
        ctx.fill();
      }
      const kx = r.pre ? 56 : 28;
      if (r.pre) {
        const pw = mono(ctx, r.pre, kx, by, 16, th.text3, { weight: 450 });
        mono(ctx, r.key.slice(r.pre.length), kx + pw, by, 16, th.text, { weight: 450 });
      } else mono(ctx, r.key, kx, by, 16, th.text, { weight: 450 });
    }
    r.cells.forEach((cv, ci) => {
      const cx = keyW + ci * colW + 22;
      const at = RESOLVE_AT + ci * (BEAT / 4) + ri * 0.022;
      cellContent(ctx, cx, by, cv, t, at);
    });
    ctx.fillStyle = th.border;
    ctx.fillRect(0, y + h - 1, MW, 1);
    ctx.restore();
    y += h;
  });
  ctx.restore();
}

export default {
  id: "compare",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 26, { alpha: 0.35, colors: ["#b27800", "#e0424b", "#8457f0", "#3b7cf0"] });
    if (t > MATRIX_AT - 0.1) {
      const k = sp(t, MATRIX_AT, { k: 110, c: 19 });
      const drift = p(t, MATRIX_AT, 3.2, E.inOutSoft);
      const m = chain(
        T(W / 2 + lerp(0, -20, drift), lerp(H + 520, 668, k) + lerp(0, -40, drift), 0),
        RY(lerp(-6, 4, drift)),
        RX(lerp(38, 9, k)),
        S(1.0, 1.0, 1),
      );
      const MH = 900;
      const q = quadOf(m, MW, MH).pts;
      ctx.save();
      ctx.globalAlpha = clamp(k * 2);
      ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(q.flat(), [0, 0, MW, MH])));
      matrix(ctx, t);
      ctx.restore();
    }
    headline(ctx, t);
  },
  cues() {
    const c = [];
    [0, 0.25, 0.5, 0.75].forEach((a, i) => {
      c.push({ t: START + a, type: i % 2 ? "pop" : "word", v: i });
    });
    c.push({ t: START + MATRIX_AT, type: "whoosh", dur: 0.6 });
    for (let ci = 0; ci < 4; ci++) c.push({ t: START + RESOLVE_AT + ci * (BEAT / 4), type: "tick", v: ci + 2 });
    c.push({ t: START + ONLY_AT, type: "click" });
    c.push({ t: START + ONLY_AT + 0.05, type: "swish", dur: 0.4 });
    return c;
  },
};
