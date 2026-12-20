import { clamp, E, H, lerp, MONO, p, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, clipSq, icon, mono, text } from "../lib/draw.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, S, T } from "../lib/three.mjs";
import { envDot, kbd, theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 42;
const PRESS1 = 0.3;
const PRESS2 = 0.425;
const MENU_AT = 0.55;
const TYPE_AT = 0.78;
const Q = "strpe";
const ENTER_AT = 1.55;
const MW = 980;
const MH = 560;

function keycap(ctx, x, y, label, size, press, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = size * 1.6;
  const h = size * 1.6;
  const depth = size * 0.16 * (1 - press * 0.7);
  box(ctx, x - w / 2, y - h / 2 + size * 0.16, w, h, size * 0.3, {
    fill: th.borderStrong,
    shadow: [[0, size * 0.35, size * 0.9, -size * 0.12, 0.22]],
  });
  box(ctx, x - w / 2, y - h / 2 + size * 0.16 - depth, w, h, size * 0.3, { fill: th.surface, stroke: th.border });
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(1, "rgba(240,240,238,0.9)");
  box(
    ctx,
    x - w / 2 + size * 0.12,
    y - h / 2 + size * 0.16 - depth + size * 0.1,
    w - size * 0.24,
    h - size * 0.32,
    size * 0.22,
    { fill: g },
  );
  text(ctx, label, x, y + size * 0.36 + size * 0.16 - depth, { size, weight: 500, color: th.text2, align: "center" });
  ctx.restore();
}

const RECENT = [
  { ic: "key-round", k: "DATABASE_URL", sub: "lumen-api/production", mono: true },
  { ic: "git-compare-arrows", k: "Compare staging and production", sub: "lumen-api" },
  { ic: "folder-git-2", k: "billing-worker", sub: "11 secrets", mono: true },
  { ic: "folder-git-2", k: "lumen-web", sub: "lumen-labs/lumen-web, Next.js", mono: true },
  { env: "staging", k: "staging", sub: "lumen-api, 24 secrets", mono: true },
  { env: "production", k: "production", sub: "lumen-api, 23 secrets, protected", mono: true },
];
const HITS = [
  { ic: "key-round", k: "STRIPE_SECRET_KEY", sub: "lumen-api/staging", mono: true, m: [0, 1, 2, 4, 5] },
  { ic: "key-round", k: "STRIPE_SECRET_KEY", sub: "lumen-api/production", mono: true, m: [0, 1, 2, 4, 5] },
  { ic: "key-round", k: "STRIPE_WEBHOOK_SECRET", sub: "lumen-api/staging", mono: true, m: [0, 1, 2, 4, 5] },
  { ic: "refresh-cw", k: "Rotate STRIPE_SECRET_KEY", sub: "lumen-api/staging" },
  { ic: "key-round", k: "STRIPE_WEBHOOK_URL", sub: "billing-worker/production", mono: true, m: [0, 1, 2, 4, 5] },
];

function menu(ctx, t) {
  box(ctx, 0, 0, MW, MH, 20, { fill: th.surface, stroke: th.border, shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, MW, MH, 20);
  icon(ctx, "search", 28, 28, 22, th.text3);
  const n = clamp(Math.floor((t - TYPE_AT) / 0.06) + 1, 0, Q.length);
  const typed = t < TYPE_AT ? "" : Q.slice(0, n);
  if (!typed) text(ctx, "Search projects, secrets and actions", 66, 47, { size: 20, weight: 400, color: th.textOff });
  const tw = text(ctx, typed, 66, 47, { size: 20, weight: 450, color: th.text });
  if (Math.floor(t * 3.5) % 2 === 0 || t < TYPE_AT + 0.4) {
    ctx.fillStyle = th.text;
    ctx.fillRect(68 + tw, 28, 2, 26);
  }
  ctx.fillStyle = th.border;
  ctx.fillRect(0, 76, MW, 1);
  const showHits = typed.length >= 3;
  const list = showHits ? HITS : RECENT;
  const head = showHits ? "Secrets" : "Recent";
  text(ctx, head, 28, 112, { size: 15, weight: 500, color: th.text3 });
  const sel = t > ENTER_AT - 0.35 ? 0 : 0;
  let y = 128;
  list.forEach((it, i) => {
    const at = showHits ? TYPE_AT + 0.18 + i * 0.03 : MENU_AT + 0.05 + i * 0.03;
    const k = p(t, at, 0.3, E.out);
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.5);
    ctx.translate(0, (1 - k) * 10);
    if (i === sel && showHits) {
      const press = clamp(1 - Math.abs(t - ENTER_AT) / 0.12);
      box(ctx, 12, y, MW - 24, 58, 12, { fill: press > 0 ? th.fillActive : th.fill });
    }
    if (it.env) envDot(ctx, 40, y + 29, th.env[it.env].c, 6);
    else icon(ctx, it.ic, 28, y + 18, 22, th.text2);
    let x = 70;
    if (it.mono) {
      if (it.m && showHits) {
        setFont(ctx, 19, 450, MONO);
        const xs = charPositions(ctx, it.k);
        for (let c = 0; c < it.k.length; c++) {
          const hit = it.m.includes(c);
          mono(ctx, it.k[c], x + xs[c], y + 36, 19, hit ? th.text : th.text2, { weight: hit ? 650 : 450 });
        }
        x += xs[it.k.length];
      } else x += mono(ctx, it.k, x, y + 36, 19, th.text, { weight: 450 });
    } else x += text(ctx, it.k, x, y + 36, { size: 19.5, weight: 450, color: th.text });
    x += 14;
    const sw = text(ctx, it.sub, x, y + 36, { size: 17, weight: 400, color: th.text3 });
    if (it.sub.includes("production")) icon(ctx, "lock", x + sw + 8, y + 21, 16, th.text3);
    if (i === sel && showHits) {
      kbd(ctx, MW - 70, y + 29, "↵", th, { size: 15 });
    }
    ctx.restore();
    y += 60;
  });
  ctx.fillStyle = th.bgSubtle;
  ctx.fillRect(0, MH - 54, MW, 54);
  ctx.fillStyle = th.border;
  ctx.fillRect(0, MH - 54, MW, 1);
  let fx = 26;
  fx += kbd(ctx, fx, MH - 27, "↑", th, { size: 14 }) + 4;
  fx += kbd(ctx, fx, MH - 27, "↓", th, { size: 14 }) + 10;
  fx += text(ctx, "to navigate", fx, MH - 21, { size: 15.5, weight: 400, color: th.text3 }) + 26;
  fx += kbd(ctx, fx, MH - 27, "↵", th, { size: 14 }) + 10;
  fx += text(ctx, "to select", fx, MH - 21, { size: 15.5, weight: 400, color: th.text3 }) + 26;
  fx += kbd(ctx, fx, MH - 27, "Esc", th, { size: 14 }) + 10;
  text(ctx, "to close", fx, MH - 21, { size: 15.5, weight: 400, color: th.text3 });
  ctx.restore();
}

export default {
  id: "cmdk",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 42, { alpha: 0.4 });
    dotGrid(ctx, t, { alpha: 0.18, gap: 22, color: th.text, reveal: p(t, 0, 1.2), max: 1.5, wave: 0.6 });
    const menuK = sp(t, MENU_AT, { k: 190, c: 20 });
    const keysOut = p(t, MENU_AT, 0.35, E.inOut);
    const k1 = sp(t, 0.0, { k: 260, c: 18 });
    const k2 = sp(t, 0.12, { k: 260, c: 18 });
    const press1 = t > PRESS1 - 0.05 && t < MENU_AT + 0.1 ? clamp((t - PRESS1 + 0.05) / 0.06) : 0;
    const press2 = clamp(1 - Math.abs(t - PRESS2) / 0.07);
    const ky = H / 2 + 20;
    keycap(
      ctx,
      W / 2 - 160 - keysOut * 300,
      lerp(-200, ky, k1) - keysOut * 60,
      "⌘",
      150 * (1 - keysOut * 0.3),
      press1,
      clamp(k1 * 2) * (1 - keysOut),
    );
    keycap(
      ctx,
      W / 2 + 160 + keysOut * 300,
      lerp(-200, ky, k2) - keysOut * 60,
      "K",
      150 * (1 - keysOut * 0.3),
      press2,
      clamp(k2 * 2) * (1 - keysOut),
    );
    if (t > MENU_AT - 0.05) {
      const s = lerp(0.55, 1.18, menuK) * (1 + p(t, MENU_AT, 1.6, E.inOutSoft) * 0.04);
      const m = chain(
        T(W / 2, H / 2 + 70, lerp(-300, 0, menuK)),
        RX(lerp(22, 4, menuK)),
        RY(lerp(0, -3, menuK)),
        S(s, s, 1),
      );
      const q = quadOf(m, MW, MH).pts;
      ctx.save();
      ctx.globalAlpha = clamp(menuK * 2);
      ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(q.flat(), [0, 0, MW, MH])));
      menu(ctx, t);
      ctx.restore();
    }
    const ck = p(t, MENU_AT + 0.1, 0.6, E.out);
    if (ck > 0) {
      const s = "The value is one keystroke away.";
      ctx.save();
      ctx.globalAlpha = clamp(ck * 1.6);
      const b = (1 - ck) * 12;
      if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
      text(ctx, s, W / 2, 118 + (1 - ck) * 26, {
        size: 60,
        weight: 500,
        color: th.text,
        align: "center",
        tracking: -0.035,
      });
      ctx.restore();
    }
  },
  cues() {
    const c = [
      { t: START + 0.0, type: "keydrop", pan: -0.3 },
      { t: START + 0.12, type: "keydrop", pan: 0.3 },
      { t: START + PRESS1, type: "keycap" },
      { t: START + PRESS2, type: "keycap" },
      { t: START + MENU_AT, type: "swish", dur: 0.4 },
    ];
    for (let i = 0; i < Q.length; i++) c.push({ t: START + TYPE_AT + i * 0.06, type: "key", v: i });
    c.push({ t: START + ENTER_AT, type: "click" });
    return c;
  },
};
