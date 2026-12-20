import { clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, clipSq, icon, mono, text } from "../lib/draw.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, S, T } from "../lib/three.mjs";
import { avatar, envBadge, theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 38;
const FW = 900;
const IH = 70;
const BASE = [
  {
    ic: "pencil",
    who: "Priya Raman",
    ini: "PR",
    verb: "updated",
    obj: "STRIPE_SECRET_KEY",
    prep: "in",
    env: "staging",
    when: "4 min ago",
  },
  {
    ic: "plus",
    who: "Leo Martins",
    ini: "LM",
    verb: "added",
    obj: "FEATURE_NEW_CHECKOUT",
    prep: "to",
    env: "staging",
    when: "18:32",
  },
  {
    ic: "eye",
    who: "Aiko Tanaka",
    ini: "AT",
    verb: "revealed",
    obj: "LOG_LEVEL",
    prep: "in",
    env: "staging",
    when: "11:20",
  },
  {
    ic: "refresh-cw",
    who: "Jonas Weber",
    ini: "JW",
    verb: "rotated",
    obj: "RESEND_API_KEY",
    prep: "in",
    env: "production",
    when: "Sep 28",
  },
  {
    ic: "trash",
    who: "Maya Chen",
    ini: "MC",
    verb: "deleted",
    obj: "LEGACY_SMTP_PASSWORD",
    prep: "from",
    env: "production",
    when: "Sep 28",
    danger: true,
  },
];
const NEW = [
  {
    at: 0.5,
    ic: "upload",
    who: "Priya Raman",
    ini: "PR",
    verb: "imported",
    obj: "15 secrets",
    plain: true,
    prep: "into",
    env: "development",
    when: "just now",
  },
  {
    at: 1.0,
    ic: "eye",
    who: "Jonas Weber",
    ini: "JW",
    verb: "revealed",
    obj: "DATABASE_URL",
    prep: "in",
    env: "production",
    when: "just now",
  },
  {
    at: 1.5,
    ic: "key-round",
    who: "ci-deploy",
    bot: true,
    verb: "read",
    obj: "23 secrets",
    plain: true,
    prep: "from",
    env: "production",
    when: "just now",
  },
  {
    at: 2.0,
    ic: "pencil",
    who: "Maya Chen",
    ini: "MC",
    verb: "saved",
    obj: "4 changes",
    plain: true,
    prep: "to",
    env: "production",
    when: "just now",
  },
];

function item(ctx, x, y, it, _t, fresh) {
  const cy = y + IH / 2;
  ctx.fillStyle = th.fill;
  ctx.beginPath();
  ctx.arc(x + 22, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  icon(ctx, it.ic === "trash" ? "trash-2" : it.ic, x + 12, cy - 10, 20, it.danger ? th.danger : th.text2);
  let tx = x + 66;
  if (it.bot) {
    box(ctx, tx, cy - 14, 28, 28, 7, { fill: th.surface, stroke: th.borderStrong });
    icon(ctx, "bot", tx + 5, cy - 9, 18, th.text2);
  } else avatar(ctx, tx, cy - 14, it.ini, th, 28);
  tx += 40;
  const by = cy + 7;
  if (it.bot) tx += mono(ctx, it.who, tx, by, 18, th.text, { weight: 500 }) + 8;
  else tx += text(ctx, it.who, tx, by, { size: 19, weight: 500, color: th.text }) + 7;
  tx += text(ctx, it.verb, tx, by, { size: 19, weight: 400, color: th.text2 }) + 7;
  if (it.plain) tx += text(ctx, it.obj, tx, by, { size: 19, weight: 500, color: th.text }) + 7;
  else tx += mono(ctx, it.obj, tx, by, 18, th.text, { weight: 450 }) + 8;
  tx += text(ctx, it.prep, tx, by, { size: 19, weight: 400, color: th.text2 }) + 9;
  envBadge(ctx, tx, cy, it.env, th, { size: 16, lock: it.env === "production" });
  const ww = text(ctx, it.when, x + FW - 70, by, {
    size: 17,
    weight: 400,
    color: fresh ? th.success : th.text3,
    align: "right",
  });
  icon(ctx, "chevron-right", x + FW - 58, cy - 9, 18, th.text3);
  return ww;
}

function feed(ctx, t) {
  const FH = 760;
  box(ctx, 0, 0, FW + 40, FH, 18, { fill: th.surface, stroke: th.border, shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, FW + 40, FH, 18);
  text(ctx, "TODAY", 108, 52, { size: 14, weight: 500, color: th.text3, tracking: 0.08 });
  const live = NEW.filter((n) => t >= n.at - 0.02);
  const rows = [
    ...live
      .slice()
      .reverse()
      .map((n) => ({ ...n, fresh: true })),
    ...BASE.map((b) => ({ ...b })),
  ];
  const y = 72;
  ctx.strokeStyle = th.border;
  ctx.lineWidth = 2;
  rows.forEach((r, i) => {
    let off = 0;
    for (const n of live) {
      const idx = rows.indexOf(r);
      const nIdx = rows.findIndex((z) => z.at === n.at && z.fresh);
      if (nIdx < idx) off += (1 - sp(t, n.at, { k: 210, c: 24 })) * -IH;
    }
    const yy = y + i * IH + off;
    if (r.fresh) {
      const k = sp(t, r.at, { k: 210, c: 22 });
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.8);
      const hl = 1 - p(t, r.at + 0.1, 1.1);
      if (hl > 0) {
        ctx.fillStyle = `rgba(24,121,74,${0.07 * hl})`;
        ctx.beginPath();
        ctx.roundRect(14, yy + 4, FW + 12, IH - 8, 12);
        ctx.fill();
      }
      ctx.translate(0, (1 - k) * -26);
      item(ctx, 20, yy, r, t, true);
      ctx.restore();
    } else item(ctx, 20, yy, r, t, false);
    if (i < rows.length - 1) {
      ctx.fillStyle = th.border;
      ctx.fillRect(41, yy + IH / 2 + 20, 2, IH - 40);
    }
  });
  ctx.restore();
}

function caption(ctx, t) {
  const lines = [
    { s: "Every change", at: 0.05, y: H / 2 - 50 },
    { s: "has an author.", at: 0.45, y: H / 2 + 50 },
  ];
  for (const ln of lines) {
    setFont(ctx, 92, 500, SANS, -0.04);
    const xs = charPositions(ctx, ln.s);
    for (let i = 0; i < ln.s.length; i++) {
      if (ln.s[i] === " ") continue;
      const k = p(t, ln.at + i * 0.018, 0.6, E.out);
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.6);
      const b = (1 - k) * 14;
      if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
      ctx.fillStyle = th.text;
      ctx.fillText(ln.s[i], 120 + xs[i], ln.y + (1 - k) * 34);
      ctx.restore();
    }
  }
  const sub = "Every edit, reveal and CLI read";
  const sub2 = "is in the audit log.";
  const k = p(t, 2.4, 0.7, E.out);
  ctx.save();
  ctx.globalAlpha = k;
  text(ctx, sub, 122, H / 2 + 140 + (1 - k) * 16, { size: 30, weight: 400, color: th.text2, tracking: -0.01 });
  text(ctx, sub2, 122, H / 2 + 182 + (1 - k) * 16, { size: 30, weight: 400, color: th.text2, tracking: -0.01 });
  ctx.restore();
}

export default {
  id: "activity",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 38, { alpha: 0.35, cx: W * 0.7, colors: ["#3b7cf0", "#23924f", "#8457f0", "#b27800"] });
    const k = sp(t, 0, { k: 110, c: 20 });
    const drift = p(t, 0, 4, E.inOutSoft);
    const m = chain(
      T(lerp(W + 400, 1290, k) - drift * 30, H / 2 + 40, 0),
      RY(lerp(-34, -16, k) + drift * 4),
      RX(4),
      S(0.98, 0.98, 1),
    );
    const q = quadOf(m, FW + 40, 760).pts;
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    ctx.setTransform(ctx.getTransform().multiply(ctx.createProjection(q.flat(), [0, 0, FW + 40, 760])));
    feed(ctx, t);
    ctx.restore();
    caption(ctx, t);
  },
  cues() {
    const c = [
      { t: START + 0.05, type: "word" },
      { t: START + 0.45, type: "word" },
      { t: START, type: "whoosh", dur: 0.5 },
    ];
    NEW.forEach((n, i) => {
      c.push({ t: START + n.at, type: "pop", pan: 0.5, v: i });
    });
    return c;
  },
};
