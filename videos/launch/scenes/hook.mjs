import { clamp, E, H, lerp, MONO, noise1, p, SANS, scratch, setFont, sp, W } from "../lib/core.mjs";
import { blink, box, caret, charPositions, icon, measure, mono, text } from "../lib/draw.mjs";
import { drawSprite, sprite } from "../lib/engine.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { placeMatrix, plane, quadOf } from "../lib/three.mjs";
import { avatar, theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 0;
const LEAD = "Your secrets are ";
const TYPE_AT = 0.3;
const CPS = 1 / 0.055;
const SLOTS = [
  { at: 1.5, word: "in .env files." },
  { at: 2.5, word: "in Slack DMs." },
  { at: 3.5, word: "on old laptops." },
  { at: 4.5, word: "everywhere." },
];
const SIZE = 96;
const BASE_Y = 572;

function envCard(name, lines) {
  const w = 420;
  const h = 70 + lines.length * 30;
  return sprite(`env:${name}`, w + 80, h + 80, (c) => {
    box(c, 40, 40, w, h, 14, { fill: th.surface, stroke: th.border, shadow: "lg" });
    icon(c, "file-text", 62, 58, 18, th.text2);
    mono(c, name, 90, 73, 15, th.text, { weight: 500 });
    c.fillStyle = th.border;
    c.fillRect(40, 96, w, 1);
    lines.forEach((ln, i) => {
      const [k, v] = ln.split("=");
      const y = 128 + i * 30;
      const kw = mono(c, k, 62, y, 14.5, th.text, { weight: 450 });
      mono(c, "=", 62 + kw, y, 14.5, th.text3);
      const cw = c.measureText("=").width;
      mono(c, v, 62 + kw + cw, y, 14.5, th.teal, { weight: 450 });
    });
  });
}

function chatCard(key, who, initials, msg, time) {
  const w = 470;
  const h = 96;
  return sprite(`chat:${key}`, w + 80, h + 80, (c) => {
    box(c, 40, 40, w, h, 16, { fill: th.surface, stroke: th.border, shadow: "lg" });
    avatar(c, 60, 60, initials, th, 34);
    text(c, who, 108, 76, { size: 15, weight: 600, color: th.text });
    text(c, time, 108 + c.measureText(who).width + 52, 76, { size: 13, weight: 400, color: th.text3 });
    text(c, msg, 108, 104, { size: 15.5, weight: 400, color: th.text });
  });
}

function noteCard(key, title, lines) {
  const w = 360;
  const h = 64 + lines.length * 28;
  return sprite(`note:${key}`, w + 80, h + 80, (c) => {
    box(c, 40, 40, w, h, 14, { fill: "#fdf6e3", stroke: "#efe2bf", shadow: "lg" });
    text(c, title, 62, 76, { size: 16, weight: 600, color: "#5a4210" });
    lines.forEach((ln, i) => {
      text(c, ln, 62, 108 + i * 28, { size: 15, weight: 400, color: "#6b5216" });
    });
  });
}

function pathCard(key, pth) {
  const w = 66 + measure(scratch, pth, 14.5, 450, MONO) + 22;
  const h = 54;
  return sprite(`path:${key}`, w + 80, h + 80, (c) => {
    box(c, 40, 40, w, h, 12, { fill: th.surface, stroke: th.border, shadow: "md" });
    icon(c, "folder-git-2", 58, 55, 18, th.text2);
    mono(c, pth, 86, 72, 14.5, th.text2, { weight: 450 });
  });
}

const CARDS = [
  {
    at: 1.5,
    mk: () =>
      envCard(".env", [
        "DATABASE_URL=postgres://lumen:8fk2@db",
        "STRIPE_SECRET_KEY=sk_live_51Nq8x",
        "JWT_SIGNING_KEY=c29tZS1zZWNyZXQ",
      ]),
    x: 470,
    y: 250,
    z: -60,
    rx: 14,
    ry: 22,
    rz: -7,
  },
  {
    at: 1.62,
    mk: () => envCard(".env.local", ["REDIS_URL=redis://:p4ss@cache:6379", "OPENAI_API_KEY=sk-proj-Hd82kQ"]),
    x: 1470,
    y: 850,
    z: -20,
    rx: -12,
    ry: -20,
    rz: 6,
  },
  {
    at: 1.74,
    mk: () =>
      envCard(".env.production.bak", ["AWS_SECRET_ACCESS_KEY=wJalrXUtnF", "SENTRY_DSN=https://4f1a@o12.ingest"]),
    x: 1500,
    y: 220,
    z: -180,
    rx: 18,
    ry: -26,
    rz: 5,
  },
  {
    at: 2.5,
    mk: () => chatCard("a", "Leo Martins", "LM", "can someone DM me the prod database password?", "10:42"),
    x: 520,
    y: 860,
    z: 0,
    rx: -16,
    ry: 18,
    rz: -4,
  },
  {
    at: 2.62,
    mk: () => chatCard("b", "Priya Raman", "PR", "sent. please delete it after you copy it", "10:43"),
    x: 1360,
    y: 130,
    z: -120,
    rx: 20,
    ry: -14,
    rz: 3,
  },
  {
    at: 3.5,
    mk: () =>
      noteCard("a", "prod creds (do not lose)", ["db: admin / hunter2", "stripe: sk_live_51Nq8x", "aws: ask Jonas"]),
    x: 300,
    y: 560,
    z: -260,
    rx: 4,
    ry: 34,
    rz: -8,
  },
  { at: 3.62, mk: () => pathCard("a", "~/old-mbp/backup/.env.prod"), x: 1640, y: 560, z: -240, rx: 4, ry: -34, rz: 6 },
  {
    at: 3.74,
    mk: () => pathCard("b", "~/Downloads/keys-final-v2.txt"),
    x: 820,
    y: 130,
    z: -300,
    rx: 22,
    ry: 10,
    rz: -3,
  },
  {
    at: 4.5,
    mk: () => envCard(".env.staging", ["STRIPE_WEBHOOK_SECRET=whsec_9a1b", "DATABASE_POOL_SIZE=20"]),
    x: 1100,
    y: 940,
    z: -200,
    rx: -20,
    ry: -8,
    rz: 4,
  },
  {
    at: 4.56,
    mk: () => chatCard("c", "Jonas Weber", "JW", "which .env is the real one?", "11:02"),
    x: 160,
    y: 300,
    z: -340,
    rx: 8,
    ry: 30,
    rz: -5,
  },
  {
    at: 4.62,
    mk: () => noteCard("b", "keys", ["RESEND_API_KEY re_8f2", "POSTHOG_KEY phc_31x"]),
    x: 1780,
    y: 380,
    z: -380,
    rx: 10,
    ry: -30,
    rz: 7,
  },
  { at: 4.68, mk: () => pathCard("c", "~/Desktop/env-copy (3).txt"), x: 260, y: 980, z: -300, rx: -18, ry: 22, rz: -4 },
  {
    at: 4.74,
    mk: () => envCard(".env.old", ["MAPBOX_TOKEN=pk.eyJ1Ijoi", "TWILIO_AUTH_TOKEN=8a0f1c"]),
    x: 900,
    y: 1010,
    z: -420,
    rx: -24,
    ry: 6,
    rz: 2,
  },
  {
    at: 4.8,
    mk: () => chatCard("d", "Aiko Tanaka", "AT", "rotated it. old one still works though", "11:20"),
    x: 1720,
    y: 1000,
    z: -360,
    rx: -16,
    ry: -24,
    rz: 5,
  },
];

function slotState(t) {
  let idx = -1;
  for (let i = 0; i < SLOTS.length; i++) if (t >= SLOTS[i].at) idx = i;
  return idx;
}

function drawHeadline(ctx, t) {
  setFont(ctx, SIZE, 500, SANS, -0.04);
  const leadN = clamp(Math.floor((t - TYPE_AT) * CPS), 0, LEAD.length);
  const lead = LEAD.slice(0, leadN);
  const leadW = ctx.measureText(LEAD).width;
  const idx = slotState(t);
  const widths = SLOTS.map((s) => ctx.measureText(s.word).width);
  let slotW = 0;
  if (idx >= 0) {
    const prevW = idx > 0 ? widths[idx - 1] : 0;
    const k = sp(t, SLOTS[idx].at, { k: 220, c: 28 });
    slotW = lerp(prevW, widths[idx], k);
  }
  const typedLeadW = ctx.measureText(lead).width;
  const lineW = idx >= 0 ? leadW + slotW : typedLeadW;
  const shift = idx >= 0 ? 0 : 0;
  const x0 = W / 2 - lineW / 2 + shift;
  const xs = charPositions(ctx, LEAD);
  for (let i = 0; i < leadN; i++) {
    const ch = LEAD[i];
    if (ch === " ") continue;
    const at = TYPE_AT + i / CPS;
    const k = p(t, at, 0.22, E.out);
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    ctx.fillStyle = th.text;
    ctx.fillText(ch, x0 + xs[i], BASE_Y + (1 - k) * 10);
    ctx.restore();
  }
  let caretX = x0 + typedLeadW;
  if (idx >= 0) {
    const sx = x0 + leadW;
    for (let j = Math.max(0, idx - 1); j <= idx; j++) {
      const s = SLOTS[j];
      const out = j < idx;
      const cxs = charPositions(ctx, s.word);
      for (let i = 0; i < s.word.length; i++) {
        const ch = s.word[i];
        if (ch === " ") continue;
        let a;
        let dy;
        let blur;
        let col = th.text;
        if (out) {
          const k = p(t, SLOTS[idx].at + i * 0.012, 0.3, E.inSoft);
          a = 1 - k;
          dy = -k * 46;
          blur = k * 16;
        } else {
          const k = p(t, s.at + 0.03 + i * 0.022, 0.42, E.out);
          a = clamp(k * 1.8);
          dy = (1 - k) * 52;
          blur = (1 - k) * 18;
          const ck = p(t, s.at + 0.25 + i * 0.022, 0.5, E.inOut);
          col = j === SLOTS.length - 1 ? th.text : mixHex(th.accent, th.text, ck);
        }
        if (a <= 0.001) continue;
        ctx.save();
        ctx.globalAlpha = a;
        if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(1)}px)`;
        ctx.fillStyle = col;
        ctx.fillText(ch, sx + cxs[i], BASE_Y + dy);
        ctx.restore();
      }
    }
    caretX = sx + slotW + 6;
  }
  const typingDone = idx >= 0 ? SLOTS[idx].at + 0.3 : TYPE_AT + LEAD.length / CPS;
  const ca = t < TYPE_AT ? blink(t, 0) : blink(t, typingDone);
  const fadeCaret = 1 - p(t, 5.3, 0.3);
  caret(ctx, caretX + 4, BASE_Y, SIZE, th.accent, ca * fadeCaret);
}

function mixHex(a, b, k) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",")})`;
}

function drawCards(ctx, t) {
  const live = [];
  for (let i = 0; i < CARDS.length; i++) {
    const cd = CARDS[i];
    if (t < cd.at - 0.05) continue;
    const c = cd.mk();
    const k = sp(t, cd.at, { k: 120, c: 17 });
    const fl = t * 0.6 + i * 1.7;
    const chaos = p(t, 4.5, 1.2, E.inOut);
    const collapse = p(t, 5.3, 0.62, E.inSoft);
    const swirl = chaos * 10;
    const x = cd.x + noise1(fl) * 18 + Math.sin(fl * 1.3) * swirl;
    const y = cd.y + noise1(fl + 30) * 14 + Math.cos(fl * 1.1) * swirl;
    let z = lerp(-900, cd.z, k) + chaos * 60 * Math.sin(fl);
    z = lerp(z, 1500, collapse);
    const rx = cd.rx * (1 + chaos * 0.6) + Math.sin(fl * 0.7) * 4 * (1 + chaos * 2);
    const ry = cd.ry * (1 + chaos * 0.4) + Math.cos(fl * 0.6) * 5 * (1 + chaos * 2);
    const rz = cd.rz + lerp(30 * Math.sign(cd.rz || 1), 0, k) + chaos * Math.sin(fl * 0.9) * 8;
    const alpha = clamp(k * 1.4) * (1 - p(t, 5.8, 0.18));
    const m = placeMatrix({ x, y, z, rx, ry, rz, s: 0.92 });
    const { z: zc } = quadOf(m, c.lw, c.lh);
    live.push({ c, m, zc, alpha, blur: clamp(-zc / 420) * 7 + (1 - k) * 10 + collapse * 26 });
  }
  live.sort((a, b) => a.zc - b.zc);
  for (const it of live) {
    if (it.alpha <= 0.002) continue;
    ctx.save();
    ctx.globalAlpha = it.alpha;
    if (it.blur > 0.4) ctx.filter = `blur(${it.blur.toFixed(1)}px)`;
    plane(ctx, it.m, it.c.lw, it.c.lh, (g) => drawSprite(g, it.c));
    ctx.restore();
  }
}

export default {
  id: "hook",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t, { alpha: 0.55 + 0.45 * p(t, 0, 2), spread: 1.05 });
    const shake = p(t, 4.5, 1, E.inOut) * (1 - p(t, 5.4, 0.4));
    const sx = noise1(t * 9) * 5 * shake;
    const sy = noise1(t * 9 + 40) * 4 * shake;
    const zoom = 1 + p(t, 0, 6, E.inOutSoft) * 0.05 + p(t, 5.3, 0.7, E.in) * 0.12;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2 + sx, -H / 2 + sy);
    drawCards(ctx, t);
    const glow = ctx.createRadialGradient(W / 2, BASE_Y - 30, 0, W / 2, BASE_Y - 30, 760);
    glow.addColorStop(0, "rgba(249,249,248,0.92)");
    glow.addColorStop(0.45, "rgba(249,249,248,0.6)");
    glow.addColorStop(1, "rgba(249,249,248,0)");
    ctx.save();
    ctx.translate(W / 2, BASE_Y - 30);
    ctx.scale(1, 0.32);
    ctx.translate(-W / 2, -(BASE_Y - 30));
    ctx.fillStyle = glow;
    ctx.globalAlpha = p(t, 1.4, 0.8);
    ctx.fillRect(0, 0, W, H * 2);
    ctx.restore();
    const hk = p(t, 5.45, 0.5, E.in);
    ctx.save();
    ctx.globalAlpha = 1 - hk;
    if (hk > 0.01) ctx.filter = `blur(${(hk * 20).toFixed(1)}px)`;
    drawHeadline(ctx, t);
    ctx.restore();
    ctx.restore();
  },
  cues() {
    const c = [];
    for (let i = 0; i < LEAD.length; i++)
      if (LEAD[i] !== " ") c.push({ t: START + TYPE_AT + i / CPS, type: "key", v: i });
    for (const s of SLOTS) c.push({ t: START + s.at, type: "swap" });
    for (const cd of CARDS) c.push({ t: START + cd.at, type: "pop", pan: (cd.x - W / 2) / (W / 2) });
    c.push({ t: START + 5.35, type: "suck" });
    return c;
  },
};
