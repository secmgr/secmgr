import { clamp, E, H, lerp, p, sp, W } from "../lib/core.mjs";
import { box, icon, measure, mono, text } from "../lib/draw.mjs";
import { drawSprite, sprite } from "../lib/engine.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { dots, theme } from "../lib/ui.mjs";

const th = theme(true);
const START = 48;
const RINGS = [
  { r: 250, at: 0.5, speed: 0.5, label: "AES-256-GCM", ic: "shield-check", dash: [3, 9], lw: 2 },
  { r: 370, at: 1.0, speed: -0.32, label: "Per-project data key", ic: "key-round", dash: [], lw: 1.4, beads: 10 },
  { r: 500, at: 1.5, speed: 0.2, label: "Master key, never in the database", ic: "lock", dash: [1, 7], lw: 2.2 },
];
const ZOOM_AT = 2.05;
const ENV_COLORS = ["#5b9bff", "#f5b83d", "#ff6b72", "#a78bfa"];

function card(ctx, x, y, s, a) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  const w = 460;
  const h = 136;
  box(ctx, -w / 2, -h / 2, w, h, 20, {
    fill: th.surfaceRaised,
    stroke: th.borderStrong,
    shadow: "xl",
    dark: true,
    shadowRGB: th.shadow,
  });
  box(ctx, -w / 2 + 26, -h / 2 + 26, 48, 48, 12, { fill: th.fill });
  icon(ctx, "lock", -w / 2 + 38, -h / 2 + 38, 24, th.text);
  mono(ctx, "STRIPE_SECRET_KEY", -w / 2 + 92, -h / 2 + 50, 21, th.text, { weight: 500 });
  dots(ctx, -w / 2 + 92, -h / 2 + 84, 14, th.text3, 18);
  ctx.fillStyle = th.border;
  ctx.fillRect(-w / 2 + 26, h / 2 - 34, w - 52, 1);
  text(ctx, "lumen-api/production", -w / 2 + 26, h / 2 - 9, { size: 15, weight: 450, color: th.text3 });
  ctx.restore();
}

function chip(ctx, x, y, label, ic, a) {
  const w = measure(ctx, label, 17, 500) + 58;
  ctx.save();
  ctx.globalAlpha *= a;
  box(ctx, x - w / 2, y - 20, w, 40, 20, {
    fill: "#141416",
    stroke: th.borderStrong,
    shadow: "md",
    dark: true,
    shadowRGB: th.shadow,
  });
  icon(ctx, ic, x - w / 2 + 14, y - 9.5, 19, th.text2);
  text(ctx, label, x - w / 2 + 42, y + 6, { size: 17, weight: 500, color: th.text });
  ctx.restore();
}

function ring(ctx, cx, cy, R, t, k) {
  if (k <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(236,236,237,${0.32 * clamp(k * 1.4)})`;
  ctx.lineWidth = R.lw;
  ctx.lineCap = "round";
  ctx.setLineDash(R.dash);
  const rot = t * R.speed;
  ctx.lineDashOffset = -rot * R.r;
  ctx.beginPath();
  ctx.arc(cx, cy, R.r, rot - Math.PI / 2, rot - Math.PI / 2 + Math.PI * 2 * E.outSoft(k));
  ctx.stroke();
  ctx.setLineDash([]);
  if (R.beads) {
    for (let i = 0; i < R.beads; i++) {
      const a = rot * 1.4 + (i / R.beads) * Math.PI * 2;
      const bk = clamp(k * 3 - i * 0.12);
      ctx.fillStyle = `rgba(236,236,237,${0.5 * bk})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * R.r, cy + Math.sin(a) * R.r, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function system(ctx, cx, cy, t, k, withChips) {
  RINGS.forEach((R, _i) => {
    const rk = withChips ? p(t, R.at, 0.7, E.out) : 1;
    ring(ctx, cx, cy, R, t, rk * k);
  });
  for (let i = 0; i < 8; i++) {
    const a = t * 0.45 + (i / 8) * Math.PI * 2;
    const c = ENV_COLORS[i % 4];
    ctx.fillStyle = c;
    ctx.globalAlpha = 0.9 * k * (withChips ? p(t, 1.6, 0.6) : 1);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 500, cy + Math.sin(a) * 500, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  card(ctx, cx, cy, lerp(0.7, 1, sp(t, 0.05, { k: 200, c: 18 })), clamp(sp(t, 0.05, { k: 200, c: 18 }) * 2) * k);
  if (withChips) {
    RINGS.forEach((R, i) => {
      const ck = sp(t, R.at + 0.15, { k: 220, c: 20 });
      if (ck <= 0) return;
      const a = [-2.35, -0.55, 2.55][i] + t * R.speed * 0.5;
      chip(ctx, cx + Math.cos(a) * R.r, cy + Math.sin(a) * R.r, R.label, R.ic, clamp(ck * 2) * k);
    });
  }
}

function miniSprite() {
  return sprite(
    "orbit-mini",
    1100,
    1100,
    (c) => {
      c.translate(550, 550);
      RINGS.forEach((R) => {
        c.strokeStyle = "rgba(236,236,237,0.3)";
        c.lineWidth = R.lw * 1.4;
        c.setLineDash(R.dash.map((d) => d * 1.4));
        c.beginPath();
        c.arc(0, 0, R.r, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        if (R.beads) {
          for (let i = 0; i < R.beads; i++) {
            const a = (i / R.beads) * Math.PI * 2;
            c.fillStyle = "rgba(236,236,237,0.5)";
            c.beginPath();
            c.arc(Math.cos(a) * R.r, Math.sin(a) * R.r, 4.5, 0, Math.PI * 2);
            c.fill();
          }
        }
      });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.fillStyle = ENV_COLORS[i % 4];
        c.beginPath();
        c.arc(Math.cos(a) * 500, Math.sin(a) * 500, 9, 0, Math.PI * 2);
        c.fill();
      }
      box(c, -230, -68, 460, 136, 20, { fill: "#18181a", stroke: "#303034" });
      box(c, -204, -42, 48, 48, 12, { fill: "#1b1b1d" });
      icon(c, "lock", -192, -30, 24, "#ececed");
      c.fillStyle = "#3a3a3f";
      c.beginPath();
      c.roundRect(-138, -34, 260, 18, 9);
      c.fill();
      c.beginPath();
      c.roundRect(-138, -2, 180, 14, 7);
      c.fill();
    },
    0.5,
  );
}

function caption(ctx, t) {
  const a1 = p(t, 0.25, 0.6, E.out) * (1 - p(t, ZOOM_AT + 0.1, 0.35, E.inSoft));
  const a2 = p(t, ZOOM_AT + 0.4, 0.6, E.out);
  if (a1 > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(a1 * 1.6);
    const b = (1 - a1) * 12;
    if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
    text(ctx, "Encrypted with per-project keys.", W / 2, 132 + (1 - a1) * 24, {
      size: 72,
      weight: 500,
      color: th.text,
      align: "center",
      tracking: -0.04,
    });
    ctx.restore();
  }
  if (a2 > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(a2 * 1.6);
    const b = (1 - a2) * 12;
    if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 700);
    g.addColorStop(0, "rgba(9,9,10,0.85)");
    g.addColorStop(1, "rgba(9,9,10,0)");
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(1.4, 0.45);
    ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    text(ctx, "Self-host to hold", W / 2, H / 2 - 18 + (1 - a2) * 24, {
      size: 96,
      weight: 500,
      color: th.text,
      align: "center",
      tracking: -0.045,
    });
    text(ctx, "the keys yourself.", W / 2, H / 2 + 86 + (1 - a2) * 24, {
      size: 96,
      weight: 500,
      color: th.text,
      align: "center",
      tracking: -0.045,
    });
    ctx.restore();
  }
}

export default {
  id: "crypto",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 48, { alpha: 0.35, colors: ["#5b9bff", "#a78bfa", "#ff6b72", "#f5b83d"], spread: 0.8 });
    dotGrid(ctx, t, { alpha: 0.12, gap: 26, color: "#ececed", reveal: 1, max: 1.2 });
    const zk = p(t, ZOOM_AT, 1.0, E.inOut);
    const Z = lerp(1, 0.24, zk) * (1 + p(t, 0, ZOOM_AT, E.inOutSoft) * 0.04);
    const cy = H / 2 + 70 * (1 - zk);
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.scale(Z, Z);
    ctx.rotate(zk * -0.08);
    if (zk > 0) {
      const mini = miniSprite();
      const gap = 1220;
      for (let j = -3; j <= 3; j++) {
        for (let i = -5; i <= 5; i++) {
          if (i === 0 && j === 0) continue;
          const d = Math.hypot(i, j);
          const a = clamp(zk * 3 - d * 0.35);
          if (a <= 0) continue;
          const ox = i * gap + (j % 2 ? gap / 2 : 0);
          const oy = j * gap * 0.86;
          ctx.save();
          ctx.globalAlpha = a * 0.85;
          ctx.translate(ox, oy);
          ctx.rotate(t * (0.2 + ((i * 7 + j * 3 + 20) % 5) * 0.06) * (i % 2 ? 1 : -1));
          drawSprite(ctx, mini, -550, -550, 1100, 1100);
          ctx.restore();
        }
      }
    }
    system(ctx, 0, 0, t, 1, true);
    ctx.restore();
    caption(ctx, t);
  },
  cues() {
    const c = [
      { t: START + 0.05, type: "pop", pan: 0 },
      { t: START + 0.25, type: "word" },
    ];
    RINGS.forEach((R, i) => {
      c.push({ t: START + R.at, type: "ring", v: i });
    });
    c.push({ t: START + ZOOM_AT, type: "whoosh", dur: 1.0 });
    c.push({ t: START + ZOOM_AT + 0.4, type: "word" });
    return c;
  },
};
