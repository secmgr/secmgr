import { clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, clipSq, measure, text } from "../lib/draw.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, S, T } from "../lib/three.mjs";
import { button, checkbox, envBadge, kbd, secretRow, theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 30;
const TW = 1240;
const EDIT1 = 0.5;
const NEW1 = 1.0;
const EDIT2 = 1.5;
const DEL1 = 2.0;
const SAVE_KEY = 2.75;
const SAVE_AT = 3.0;

function headline(ctx, t) {
  const s = "See before you save.";
  setFont(ctx, 84, 500, SANS, -0.04);
  const xs = charPositions(ctx, s);
  const x0 = W / 2 - xs[s.length] / 2;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === " ") continue;
    const k = p(t, 0.02 + i * 0.016, 0.6, E.out);
    const ck = p(t, 0.25 + i * 0.016, 0.5, E.inOut);
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.6);
    const b = (1 - k) * 14;
    if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
    const a = [37, 99, 217];
    const z = [26, 26, 25];
    ctx.fillStyle = `rgb(${a.map((v, j) => Math.round(lerp(v, z[j], ck))).join(",")})`;
    ctx.fillText(s[i], x0 + xs[i], 168 + (1 - k) * 34);
    ctx.restore();
  }
}

function rowsAt(t) {
  const rows = [
    {
      key: "API_BASE_URL",
      value: "https://api.lumen.dev",
      masked: false,
      who: "Jonas",
      when: "Sep 24",
      initials: "JW",
    },
    {
      id: "new",
      key: "FEATURE_NEW_CHECKOUT",
      value: "false",
      masked: false,
      who: "Maya",
      when: "just now",
      initials: "MC",
    },
    { id: "e1", key: "JWT_SIGNING_KEY", who: "Jonas", when: "Feb 28", initials: "JW" },
    { id: "e2", key: "LOG_LEVEL", value: "warn", masked: false, who: "Priya", when: "Sep 12", initials: "PR" },
    { id: "d1", key: "MAX_UPLOAD_MB", value: "25", masked: false, who: "Priya", when: "Sep 12", initials: "PR" },
    { key: "SENTRY_DSN", who: "Jonas", when: "Sep 9", initials: "JW" },
    { key: "STRIPE_SECRET_KEY", who: "Leo", when: "Sep 27", initials: "LM" },
  ];
  return rows.map((r) => {
    const st = { ...r };
    if (r.id === "e1" && t >= EDIT1) {
      const k = sp(t, EDIT1, { k: 320, c: 20 });
      st.mark = "edited";
      st.status = { label: "Edited", tone: "edited", scale: lerp(0.6, 1, k), alpha: clamp(k * 2) };
      st.who = "Maya";
      st.when = "1 min ago";
      st.initials = "MC";
    }
    if (r.id === "e2" && t >= EDIT2 - 0.35) {
      const old = "warn";
      const nu = "info";
      const del = clamp(Math.floor((t - (EDIT2 - 0.35)) / 0.05), 0, 4);
      const add = clamp(Math.floor((t - (EDIT2 - 0.12)) / 0.05), 0, 4);
      st.value = t < EDIT2 - 0.12 ? old.slice(0, 4 - del) : nu.slice(0, add);
      st.caret = t < EDIT2 + 0.15;
      if (t >= EDIT2) {
        const k = sp(t, EDIT2, { k: 320, c: 20 });
        st.mark = "edited";
        st.status = { label: "Edited", tone: "edited", scale: lerp(0.6, 1, k), alpha: clamp(k * 2) };
        st.who = "Maya";
        st.when = "just now";
        st.initials = "MC";
      }
    }
    if (r.id === "d1" && t >= DEL1) {
      st.deleted = true;
      st.mark = "deleted";
      st.undo = p(t, DEL1, 0.3);
    }
    if (r.id === "new" && t >= NEW1) {
      const k = sp(t, NEW1, { k: 320, c: 20 });
      st.mark = "new";
      st.status = { label: "New", tone: "new", scale: lerp(0.6, 1, k), alpha: clamp(k * 2) };
    }
    return st;
  });
}

function table(ctx, t) {
  const rows = rowsAt(t);
  const newH = 54 * sp(t, NEW1 - 0.05, { k: 260, c: 24 });
  const heights = rows.map((r) => (r.id === "new" ? (t >= NEW1 - 0.05 ? newH : 0) : 54));
  const TH = 56 + heights.reduce((a, b) => a + b, 0) + 6;
  box(ctx, 0, 0, TW, TH, 16, { fill: th.surface, stroke: th.border, shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, TW, TH, 16);
  checkbox(ctx, 26, 20, false, th, 17);
  text(ctx, "Key", 62, 34, { size: 15, weight: 450, color: th.text2 });
  text(ctx, "6", 98, 34, { size: 15, weight: 400, color: th.text3 });
  text(ctx, "Value", TW * 0.44, 34, { size: 15, weight: 450, color: th.text2 });
  text(ctx, "Updated", TW * 0.71, 34, { size: 15, weight: 450, color: th.text2 });
  envBadge(ctx, TW - 186, 27, "production", th, { size: 14, lock: true });
  ctx.fillStyle = th.border;
  ctx.fillRect(20, 55, TW - 40, 1);
  let y = 56;
  rows.forEach((r, i) => {
    const h = heights[i];
    if (h < 1) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, TW, h);
    ctx.clip();
    if (r.id === "new") {
      ctx.globalAlpha = clamp(h / 54);
      const hl = 1 - p(t, NEW1 + 0.2, 0.8);
      if (hl > 0) {
        ctx.fillStyle = `rgba(24,121,74,${0.06 * hl})`;
        ctx.fillRect(0, y, TW, h);
      }
    }
    secretRow(ctx, 6, y + (h - 54), TW - 12, r, th, { h: 54, size: 15.5, valueX: TW * 0.44 - 6, metaX: TW * 0.71 - 6 });
    if (r.caret) {
      const vw = measure(ctx, r.value, 15.5, 450, "GeistMono");
      ctx.fillStyle = th.accent;
      ctx.fillRect(TW * 0.44 + vw + 2, y + 16, 2, 22);
    }
    if (r.undo) {
      ctx.save();
      ctx.globalAlpha = r.undo;
      text(ctx, "Undo", TW - 64, y + 33, { size: 15, weight: 500, color: th.text2 });
      ctx.restore();
    }
    ctx.restore();
    y += h;
  });
  ctx.restore();
  return TH;
}

function counter(ctx, x, y, n, t, at, color, label) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y - 14, 3, 18, 1.5);
  ctx.fill();
  const k = p(t, at, 0.3, E.out);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y - 22, 22, 30);
  ctx.clip();
  if (k < 1 && n > 0)
    text(ctx, String(n - 1), x + 12, y + 1 - k * 24, { size: 17, weight: 600, color: th.text, alpha: 1 - k });
  text(ctx, String(n), x + 12, y + 1 + (1 - k) * 24, { size: 17, weight: 600, color: th.text });
  ctx.restore();
  const lw = text(ctx, label, x + 30, y + 1, { size: 17, weight: 400, color: th.text2 });
  return 30 + lw;
}

function changesBar(ctx, t) {
  const edited = (t >= EDIT1 ? 1 : 0) + (t >= EDIT2 ? 1 : 0);
  const added = t >= NEW1 ? 1 : 0;
  const removed = t >= DEL1 ? 1 : 0;
  const total = edited + added + removed;
  const bw = 1010;
  const bh = 70;
  box(ctx, -bw / 2, -bh / 2, bw, bh, 18, { fill: th.surface, stroke: th.border, shadow: "xl" });
  let x = -bw / 2 + 28;
  x += counter(ctx, x, 6, edited, t, edited === 2 ? EDIT2 : EDIT1, th.warning, "edited") + 14;
  text(ctx, "·", x, 7, { size: 17, color: th.text3 });
  x += 18;
  x += counter(ctx, x, 6, added, t, NEW1, th.success, "new") + 14;
  text(ctx, "·", x, 7, { size: 17, color: th.text3 });
  x += 18;
  x += counter(ctx, x, 6, removed, t, DEL1, th.danger, "deleted") + 20;
  ctx.fillStyle = th.border;
  ctx.fillRect(x, -16, 1, 32);
  x += 20;
  x += envBadge(ctx, x, 0, "production", th, { size: 15, lock: true });
  const saveLabel = `Save ${total} ${total === 1 ? "change" : "changes"}`;
  const press = clamp(1 - Math.abs(t - SAVE_AT) / 0.09);
  const sw = measure(ctx, saveLabel, 17, 500) + 17 * 2.1 + 17 * 2 * 1.45 + 8;
  const sx = bw / 2 - 14 - sw;
  button(ctx, sx, -22, saveLabel, th, {
    variant: "primary",
    size: 17,
    h: 44,
    kbdKeys: ["⌘", "S"],
    press,
    glow: p(t, SAVE_KEY, 0.2) * (1 - p(t, SAVE_AT + 0.2, 0.3)),
  });
  const rw = measure(ctx, "Review", 17, 500) + 17 * 2.1;
  button(ctx, sx - 10 - rw, -22, "Review", th, { size: 17, h: 44 });
  text(ctx, "Discard", sx - 10 - rw - 22, 7, { size: 17, weight: 500, color: th.text2, align: "right" });
}

export default {
  id: "changes",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 30, { alpha: 0.3, colors: ["#e0424b", "#b27800", "#23924f", "#3b7cf0"] });
    headline(ctx, t);
    const k = sp(t, 0.05, { k: 120, c: 20 });
    const push = p(t, 0, 4, E.inOutSoft);
    const zoomOut = p(t, SAVE_AT + 0.1, 0.9, E.in);
    const m = chain(
      T(W / 2, lerp(H + 300, 585, k) - push * 20, 0),
      RY(lerp(8, -4, push)),
      RX(lerp(30, 12, k)),
      S(1.02 + push * 0.05, 1.02 + push * 0.05, 1),
    );
    const TH = 520;
    const q = quadOf(m, TW, TH).pts;
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(q.flat(), [0, 0, TW, TH])));
    table(ctx, t);
    ctx.restore();
    if (t > EDIT1 - 0.1) {
      const bk = sp(t, EDIT1 + 0.05, { k: 220, c: 20 });
      ctx.save();
      ctx.translate(W / 2, lerp(H + 120, H - 112, bk));
      const s = 1.12 + zoomOut * 0.15;
      ctx.scale(s, s);
      changesBar(ctx, t);
      ctx.restore();
    }
    if (t > SAVE_KEY - 0.15) {
      const kk = sp(t, SAVE_KEY - 0.12, { k: 260, c: 20 });
      const out = p(t, SAVE_AT + 0.35, 0.25);
      ctx.save();
      ctx.globalAlpha = clamp(kk * 2) * (1 - out);
      ctx.translate(W / 2 + 560, H - 300 - out * 30);
      ctx.scale(lerp(0.6, 1, kk), lerp(0.6, 1, kk));
      const p1 = clamp(1 - Math.abs(t - (SAVE_AT - 0.06)) / 0.12);
      const p2 = clamp(1 - Math.abs(t - SAVE_AT) / 0.1);
      kbd(ctx, -110, 0, "⌘", th, { size: 62, big: true, press: p1 });
      kbd(ctx, 10, 0, "S", th, { size: 62, big: true, press: p2 });
      ctx.restore();
    }
  },
  cues() {
    return [
      { t: START + 0.02, type: "word" },
      { t: START + EDIT1, type: "pop", pan: -0.3 },
      { t: START + EDIT1 + 0.05, type: "swish", dur: 0.35 },
      { t: START + NEW1, type: "pop", pan: -0.2 },
      { t: START + EDIT2 - 0.35, type: "key" },
      { t: START + EDIT2 - 0.3, type: "key" },
      { t: START + EDIT2 - 0.12, type: "key" },
      { t: START + EDIT2 - 0.07, type: "key" },
      { t: START + EDIT2 - 0.02, type: "key" },
      { t: START + EDIT2, type: "pop", pan: 0 },
      { t: START + DEL1, type: "pop", pan: 0.2 },
      { t: START + SAVE_KEY - 0.12, type: "keycap" },
      { t: START + SAVE_AT, type: "keycap" },
      { t: START + SAVE_AT + 0.05, type: "click" },
    ];
  },
};
