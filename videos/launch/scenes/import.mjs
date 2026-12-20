import { clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { blink, box, caret, clipSq, icon, measure, mono, text } from "../lib/draw.mjs";
import { aura, dotGrid, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, S, T } from "../lib/three.mjs";
import { button, checkbox, cursor, dashedBox, dots, envBadge, ripple, tag, theme, toast } from "../lib/ui.mjs";

const th = theme(false);
const START = 22;
const PANEL = 700;
const PW = 760;
const PH = 760;
const ROWS = [
  { st: "invalid", key: "3DS_ENABLED", note: "Line 14: keys cannot start with a digit" },
  { st: "changed", key: "DATABASE_POOL_SIZE" },
  { st: "changed", key: "LOG_LEVEL" },
  { st: "changed", key: "FEATURE_NEW_CHECKOUT" },
  { st: "duplicate", key: "SLACK_WEBHOOK_URL", note: "Also on line 24; the last one wins" },
  { st: "new", key: "TWILIO_ACCOUNT_SID" },
  { st: "new", key: "TWILIO_AUTH_TOKEN" },
  { st: "new", key: "ALGOLIA_APP_ID" },
  { st: "new", key: "ALGOLIA_SEARCH_KEY" },
  { st: "new", key: "MAPBOX_TOKEN" },
];
const DROP_AT = 1.05;
const PREVIEW_AT = 1.3;
const IMPORT_AT = 2.75;

function leftPanel(ctx, t) {
  const slide = E.out(clamp(t / 0.55));
  const w = PANEL * slide;
  ctx.fillStyle = "#0b0b0c";
  ctx.fillRect(0, 0, w, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, H);
  ctx.clip();
  dotGrid(ctx, t, {
    alpha: 0.18,
    gap: 20,
    color: "#ececed",
    reveal: 1,
    max: 1.2,
    ox: 0,
    oy: H,
    mask: (x) => (x < PANEL ? clamp(1 - x / PANEL) : 0),
  });
  const size = 68;
  const x = 84;
  const l1 = "Import a .env.";
  setFont(ctx, size, 500, SANS, -0.035);
  const n1 = clamp(Math.floor((t - 0.35) / 0.045), 0, l1.length);
  ctx.fillStyle = "#fafaf9";
  ctx.fillText(l1.slice(0, n1), x, H / 2 - 12);
  const w1 = ctx.measureText(l1.slice(0, n1)).width;
  const l2 = "Every line checked.";
  const n2 = clamp(Math.floor((t - IMPORT_AT - 0.05) / 0.035), 0, l2.length);
  ctx.fillStyle = "#8a8a91";
  ctx.fillText(l2.slice(0, n2), x, H / 2 + 80);
  const w2 = ctx.measureText(l2.slice(0, n2)).width;
  const onL2 = t > IMPORT_AT;
  const cx = onL2 ? x + w2 + 8 : x + w1 + 8;
  const cy = onL2 ? H / 2 + 80 : H / 2 - 12;
  const done = onL2 ? IMPORT_AT + 0.05 + l2.length * 0.035 : 0.35 + l1.length * 0.045;
  caret(ctx, cx, cy, size, "#5c9bff", blink(t, done) * p(t, 0.25, 0.1));
  ctx.restore();
}

function statusTag(ctx, x, y, st, a = 1) {
  const map = {
    invalid: ["Invalid", null, th.danger],
    changed: ["Changed", "changed"],
    duplicate: ["Duplicate", "changed"],
    new: ["New", "added"],
  };
  const [label, tone, fg] = map[st];
  if (!tone) {
    text(ctx, label, x + 8, y + 5, { size: 14, weight: 500, color: fg, alpha: a });
    return;
  }
  tag(ctx, x, y, label, th, { tone, size: 13.5, alpha: a });
}

function preview(ctx, t) {
  box(ctx, 0, 0, PW, PH, 16, { fill: th.surface, stroke: th.border, shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, PW, PH, 16);
  const x = 28;
  text(ctx, "Import into", x, 46, { size: 17, weight: 600, color: th.text });
  envBadge(ctx, x + 108, 40, "development", th, { size: 15 });
  text(ctx, "25 lines", x + 260, 46, { size: 15, weight: 400, color: th.text3 });
  icon(ctx, "eye", PW - 160, 32, 17, th.text2);
  text(ctx, "Reveal values", PW - 136, 46, { size: 15, weight: 450, color: th.text2 });
  const chips = [
    [12, "new", th.success],
    [3, "changed", th.warning],
    [8, "unchanged", th.text3],
    [1, "invalid", th.danger],
    [1, "duplicate", th.warning],
  ];
  let cx = x;
  chips.forEach(([n, lab, col], i) => {
    const k = sp(t, PREVIEW_AT + 0.1 + i * 0.07, { k: 240, c: 20 });
    const shown = Math.round(n * clamp(p(t, PREVIEW_AT + 0.1 + i * 0.07, 0.6, E.out)));
    const tw = measure(ctx, `${n} ${lab}`, 14.5, 500) + 34;
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    box(ctx, cx, 74, tw, 32, 8, { fill: th.surface, stroke: th.borderStrong });
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx + 14, 90, 3.5, 0, Math.PI * 2);
    ctx.fill();
    const nw = text(ctx, String(shown), cx + 24, 95, { size: 14.5, weight: 600, color: th.text });
    text(ctx, lab, cx + 24 + nw + 5, 95, { size: 14.5, weight: 400, color: th.text2 });
    ctx.restore();
    cx += tw + 8;
  });
  const ca = p(t, PREVIEW_AT + 0.35, 0.4);
  ctx.save();
  ctx.globalAlpha = ca;
  box(ctx, x, 120, PW - 56, 42, 9, { fill: th.dangerSoft });
  icon(ctx, "circle-alert", x + 14, 131, 18, th.danger);
  text(ctx, "1 line could not be parsed. Fix the highlighted line or skip it.", x + 42, 146, {
    size: 14.5,
    weight: 450,
    color: th.danger,
  });
  ctx.restore();
  ctx.fillStyle = th.fill;
  ctx.fillRect(0, 178, PW, 46);
  checkbox(ctx, x, 193, true, th, 17);
  const sel = t > IMPORT_AT + 0.4 ? "All 15 secrets imported" : "All 15 secrets selected";
  text(ctx, sel, x + 32, 207, { size: 14.5, weight: 450, color: th.text2 });
  let y = 224;
  ROWS.forEach((r, i) => {
    const at = PREVIEW_AT + 0.25 + i * 0.075;
    const k = p(t, at, 0.5, E.out);
    const h = 52;
    ctx.save();
    ctx.globalAlpha = clamp(k * 1.6);
    ctx.translate(0, (1 - k) * 22);
    if (r.st === "invalid") {
      ctx.fillStyle = th.dangerSoft;
      ctx.fillRect(0, y, PW, h);
    }
    ctx.fillStyle = th.border;
    ctx.fillRect(0, y + h - 1, PW, 1);
    const cy = y + h / 2;
    const done = t > IMPORT_AT + 0.15 + i * 0.04 && r.st !== "invalid" && r.st !== "duplicate";
    if (r.st !== "invalid" && r.st !== "duplicate") {
      if (done) {
        const dk = sp(t, IMPORT_AT + 0.15 + i * 0.04, { k: 300, c: 20 });
        ctx.save();
        ctx.translate(x + 8.5, cy);
        ctx.scale(dk, dk);
        ctx.fillStyle = th.success;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-4, 0.5);
        ctx.lineTo(-1.2, 3.2);
        ctx.lineTo(4.2, -2.6);
        ctx.stroke();
        ctx.restore();
      } else checkbox(ctx, x, cy - 8.5, true, th, 17);
    }
    statusTag(ctx, x + 38, cy, r.st);
    const kx = x + 160;
    const kc = r.st === "invalid" ? th.danger : r.st === "duplicate" ? th.text3 : th.text;
    const kw = mono(ctx, r.key, kx, cy + 5.5, 15, kc, { weight: 450 });
    if (r.st === "invalid") {
      ctx.strokeStyle = th.danger;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let s = 0; s <= kw; s += 2) ctx.lineTo(kx + s, cy + 10 + Math.sin(s * 0.8) * 1.4);
      ctx.stroke();
    }
    const vx = x + 420;
    if (r.note) {
      if (r.st === "invalid") icon(ctx, "circle-alert", kx + kw + 22, cy - 9, 17, th.danger);
      text(ctx, r.note, r.st === "invalid" ? kx + kw + 46 : vx + 130, cy + 5.5, {
        size: 14,
        weight: 400,
        color: r.st === "invalid" ? th.danger : th.text3,
      });
      if (r.st === "duplicate") dots(ctx, vx, cy + 5.5, 8, th.text3, 14);
    } else if (r.st === "changed") {
      dots(ctx, vx, cy + 5.5, 6, th.text2, 14);
      icon(ctx, "arrow-right", vx + 58, cy - 7.5, 15, th.text3);
      dots(ctx, vx + 82, cy + 5.5, 6, th.text2, 14);
      box(ctx, PW - 170, cy - 17, 142, 34, 8, { fill: th.fill });
      box(ctx, PW - 167, cy - 14, 80, 28, 6, { fill: th.surface, stroke: th.border });
      text(ctx, "Overwrite", PW - 127, cy + 5, { size: 13.5, weight: 500, color: th.text, align: "center" });
      text(ctx, "Skip", PW - 58, cy + 5, { size: 13.5, weight: 450, color: th.text3, align: "center" });
    } else dots(ctx, vx, cy + 5.5, 12, th.text2, 14);
    ctx.restore();
    y += h;
  });
  ctx.restore();
}

function dropZone(ctx, t, a) {
  if (a <= 0) return;
  const hot = p(t, DROP_AT - 0.25, 0.2) * (1 - p(t, DROP_AT + 0.05, 0.2));
  ctx.save();
  ctx.globalAlpha = a;
  box(ctx, 0, 0, PW, 300, 18, { fill: hot > 0 ? `rgba(26,26,25,${0.035 * hot})` : th.surface, shadow: "md" });
  dashedBox(ctx, 16, 16, PW - 32, 268, 12, hot > 0.5 ? th.text : th.borderHover, [7, 6], 1.6);
  const bob = Math.sin(t * 6) * 3 * hot;
  icon(ctx, "upload", PW / 2 - 18, 92 + bob, 36, hot > 0.5 ? th.text : th.text2);
  text(ctx, "Drop a .env file or paste it", PW / 2, 170, { size: 22, weight: 500, color: th.text, align: "center" });
  text(ctx, "Every line is checked before anything is saved", PW / 2, 202, {
    size: 15.5,
    weight: 400,
    color: th.text3,
    align: "center",
  });
  ctx.restore();
}

function fileChip(ctx, x, y, s, a) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.08 * (1 - clamp(s)));
  box(ctx, -110, -34, 220, 68, 14, { fill: th.surface, stroke: th.border, shadow: "lg" });
  box(ctx, -94, -20, 40, 40, 9, { fill: th.fill });
  icon(ctx, "file-text", -84, -10, 20, th.text2);
  mono(ctx, ".env", -42, -2, 17, th.text, { weight: 500 });
  text(ctx, "25 lines · 1.2 KB", -42, 20, { size: 13.5, weight: 400, color: th.text3 });
  ctx.restore();
}

export default {
  id: "import",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 22, { alpha: 0.3, cx: W * 0.68 });
    const rx = (PANEL + W) / 2 + 10;
    const settle = p(t, 0, 4, E.inOutSoft);
    const m = chain(
      T(rx, H / 2 + 20 - lerp(0, 60, p(t, 1.6, 2.2, E.inOutSoft)), 0),
      RY(lerp(-16, -8, settle)),
      RX(lerp(10, 5, settle)),
      S(1.02, 1.02, 1),
    );
    const flat = (pts) => pts.flat();
    const zoneA = clamp(p(t, 0.2, 0.4)) * (1 - p(t, PREVIEW_AT - 0.1, 0.3));
    if (zoneA > 0) {
      const zm = chain(m, T(0, -120, 0));
      const q = quadOf(zm, PW, 300).pts;
      ctx.save();
      ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(flat(q), [0, 0, PW, 300])));
      dropZone(ctx, t, zoneA);
      ctx.restore();
    }
    const pk = sp(t, PREVIEW_AT - 0.05, { k: 150, c: 20 });
    if (t > PREVIEW_AT - 0.1) {
      const pm = chain(m, T(0, lerp(80, 0, pk), lerp(-200, 0, pk)));
      const q = quadOf(pm, PW, PH).pts;
      ctx.save();
      ctx.globalAlpha = clamp(pk * 2);
      ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(flat(q), [0, 0, PW, PH])));
      preview(ctx, t);
      ctx.restore();
      if (t > IMPORT_AT - 0.6) {
        const btnK = sp(t, IMPORT_AT - 0.55, { k: 220, c: 22 });
        const bx = rx + 150;
        const by = H - 150 + (1 - btnK) * 60;
        const press = clamp(1 - Math.abs(t - IMPORT_AT) / 0.08);
        ctx.save();
        ctx.globalAlpha = clamp(btnK * 2) * (1 - p(t, IMPORT_AT + 0.45, 0.25));
        ctx.translate(bx, by);
        ctx.scale(1.5, 1.5);
        button(ctx, -100, -20, "Import 15 secrets", th, { variant: "primary", iconName: "upload", h: 40, press });
        ctx.restore();
        const cin = p(t, IMPORT_AT - 0.5, 0.42, E.outSoft);
        const cx = lerp(W + 40, bx + 40, cin);
        const cy = lerp(H + 40, by + 8, cin);
        cursor(ctx, cx, cy, { scale: 1.4, press, alpha: 1 - p(t, IMPORT_AT + 0.6, 0.2) });
        ripple(ctx, cx, cy, t - IMPORT_AT);
        if (t > IMPORT_AT + 0.35) {
          const ta = sp(t, IMPORT_AT + 0.35, { k: 200, c: 22 });
          ctx.save();
          ctx.translate(rx, H - 110 + (1 - ta) * 70);
          ctx.scale(1.4, 1.4);
          toast(ctx, 0, 0, th, {
            title: "Imported 15 secrets into development",
            body: "1 invalid line and 1 duplicate were skipped.",
            alpha: clamp(ta * 2),
          });
          ctx.restore();
        }
      }
    }
    if (t < DROP_AT + 0.3) {
      const k = p(t, 0.45, DROP_AT - 0.45, E.inOut);
      const fx = lerp(W + 120, rx + 20, k);
      const fy = lerp(-80, H / 2 - 120, k) + Math.sin(k * Math.PI) * -40;
      const drop = p(t, DROP_AT, 0.25, E.in);
      fileChip(ctx, fx, fy, lerp(1.35, 1.1, k) * (1 - drop * 0.6), 1 - drop);
      cursor(ctx, fx + 60, fy + 20, { scale: 1.4, alpha: (1 - drop) * p(t, 0.45, 0.15) });
    }
    leftPanel(ctx, t);
  },
  cues() {
    const c = [];
    const l1 = "Import a .env.";
    for (let i = 0; i < l1.length; i++) if (l1[i] !== " ") c.push({ t: START + 0.35 + i * 0.045, type: "key", v: i });
    c.push({ t: START + 0.0, type: "whoosh", dur: 0.5 });
    c.push({ t: START + 0.5, type: "swish", dur: 0.55 });
    c.push({ t: START + DROP_AT, type: "drop" });
    for (let i = 0; i < 10; i++) c.push({ t: START + PREVIEW_AT + 0.25 + i * 0.075, type: "tick", v: i });
    c.push({ t: START + IMPORT_AT, type: "click" });
    c.push({ t: START + IMPORT_AT + 0.15, type: "success" });
    c.push({ t: START + IMPORT_AT + 0.35, type: "toast" });
    return c;
  },
};
