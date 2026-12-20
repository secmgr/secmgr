import { clamp, E, H, lerp, MONO, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, clipSq, icon, mono, text } from "../lib/draw.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { theme } from "../lib/ui.mjs";

const th = theme(false);
const START = 44;
const TW = 1240;
const TH = 520;
const PROMPT = "~/lumen-api";
const CMD = "secmgr run --env staging -- npm run dev";
const TYPE_AT = 0.2;
const CPS = 1 / 0.028;
const ENTER_AT = TYPE_AT + CMD.length / CPS + 0.18;
const FS = 26;
const LH = 46;

function terminal(ctx, t) {
  box(ctx, 0, 0, TW, TH, 18, { fill: "#0e0e10", stroke: "#26262a", shadow: "xl" });
  ctx.save();
  clipSq(ctx, 0, 0, TW, TH, 18);
  ctx.fillStyle = "#151517";
  ctx.fillRect(0, 0, TW, 52);
  ctx.fillStyle = "#222225";
  ctx.fillRect(0, 52, TW, 1);
  ["#3a3a3f", "#3a3a3f", "#3a3a3f"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(28 + i * 24, 26, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  text(ctx, "lumen-api", TW / 2, 33, { size: 16, weight: 500, color: "#8a8a91", align: "center" });
  const x0 = 40;
  let y = 52 + 58;
  const pw = mono(ctx, PROMPT, x0, y, FS, "#7ee6d7", { weight: 500 });
  mono(ctx, "$", x0 + pw + 16, y, FS, "#56565c", { weight: 500 });
  const cx = x0 + pw + 52;
  const n = clamp(Math.floor((t - TYPE_AT) * CPS), 0, CMD.length);
  const typed = t < TYPE_AT ? "" : CMD.slice(0, n);
  setFont(ctx, FS, 450, MONO);
  const xs = charPositions(ctx, CMD);
  const parts = [
    [0, 6, "#ececed", 600],
    [6, 10, "#ececed", 450],
    [10, 16, "#c9b8ff", 450],
    [16, 24, "#f8cf7a", 500],
    [24, 27, "#56565c", 450],
    [27, CMD.length, "#a1a1a7", 450],
  ];
  for (const [a, b, col, wt] of parts) {
    const s = typed.slice(a, b);
    if (s) mono(ctx, s, cx + xs[a], y, FS, col, { weight: wt });
  }
  const caretX = cx + xs[n] + 2;
  if (t < ENTER_AT + 0.05) {
    const bl = t < ENTER_AT - 0.1 || Math.floor(t * 4) % 2 === 0 ? 1 : 0;
    ctx.fillStyle = `rgba(236,236,237,${bl})`;
    ctx.fillRect(caretX, y - FS * 0.82, FS * 0.58, FS * 1.08);
  }
  const lines = [
    {
      at: ENTER_AT + 0.12,
      draw: (yy) => {
        const k = sp(t, ENTER_AT + 0.12, { k: 300, c: 18 });
        ctx.save();
        ctx.translate(x0 + 14, yy - 9);
        ctx.scale(k, k);
        icon(ctx, "circle-check", -14, -14, 28, "#3fcf7a");
        ctx.restore();
        let xx = x0 + 44;
        xx += text(ctx, "Injected ", xx, yy, { size: FS, weight: 500, color: "#ececed" });
        xx += text(ctx, "24 secrets", xx, yy, { size: FS, weight: 600, color: "#ececed" });
        xx += text(ctx, " from ", xx, yy, { size: FS, weight: 400, color: "#a1a1a7" });
        mono(ctx, "lumen-api/staging", xx, yy, FS - 1, "#f8cf7a", { weight: 500 });
      },
    },
    { at: ENTER_AT + 0.75, draw: (yy) => mono(ctx, "> lumen-api@2.4.0 dev", x0, yy + 14, FS - 2, "#56565c") },
    {
      at: ENTER_AT + 0.95,
      draw: (yy) => {
        const xx = x0 + mono(ctx, "Listening on ", x0, yy + 14, FS - 2, "#a1a1a7");
        mono(ctx, "http://localhost:3000", xx, yy + 14, FS - 2, "#9cc2ff", { weight: 500 });
      },
    },
  ];
  y += LH + 20;
  for (const ln of lines) {
    const k = p(t, ln.at, 0.3, E.out);
    if (k > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(k * 1.6);
      ctx.translate(0, (1 - k) * 12);
      ln.draw(y);
      ctx.restore();
    }
    y += LH;
  }
  ctx.restore();
  return { caretX, caretY: 52 + 58 };
}

export default {
  id: "cli",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 44, { alpha: 0.4, colors: ["#8457f0", "#3b7cf0", "#0f8f84", "#b27800"] });
    const zoomOut = p(t, ENTER_AT - 0.05, 0.8, E.inOut);
    const tx = W / 2 - TW / 2;
    const ty = H / 2 - TH / 2 + 90;
    const n = clamp(Math.floor((t - TYPE_AT) * CPS), 0, CMD.length);
    setFont(ctx, FS, 450, MONO);
    const xs = charPositions(ctx, CMD);
    const promptW = (() => {
      setFont(ctx, FS, 500, MONO);
      return ctx.measureText(PROMPT).width;
    })();
    const caretLocalX = 40 + promptW + 52 + xs[n];
    const caretLocalY = 110;
    const followX = lerp(40 + promptW + 52, caretLocalX, 1);
    const Z = lerp(2.7, 1, zoomOut);
    const view = W / 2.7;
    const fx = tx + Math.max(followX - view * 0.16, view * 0.5 - 10);
    const fy = ty + caretLocalY - 10;
    const camX = lerp(fx, W / 2, zoomOut);
    const camY = lerp(fy, H / 2 + 90, zoomOut);
    const intro = sp(t, 0, { k: 120, c: 20 });
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(Z * lerp(0.9, 1, intro), Z * lerp(0.9, 1, intro));
    ctx.translate(-camX, -camY);
    ctx.translate(tx, ty);
    terminal(ctx, t);
    ctx.restore();
    const ck = p(t, ENTER_AT + 0.35, 0.6, E.out);
    if (ck > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(ck * 1.6);
      const b = (1 - ck) * 12;
      if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
      const w1 = (() => {
        setFont(ctx, 72, 500, SANS, -0.04);
        return ctx.measureText("One command. ").width;
      })();
      const w2 = (() => {
        setFont(ctx, 72, 500, SANS, -0.04);
        return ctx.measureText("Nothing written to disk.").width;
      })();
      const x0 = W / 2 - (w1 + w2) / 2;
      text(ctx, "One command.", x0, 160 + (1 - ck) * 26, { size: 72, weight: 500, color: th.text, tracking: -0.04 });
      const k2 = p(t, ENTER_AT + 0.6, 0.6, E.out);
      ctx.globalAlpha = clamp(k2 * 1.6);
      text(ctx, "Nothing written to disk.", x0 + w1, 160 + (1 - k2) * 26, {
        size: 72,
        weight: 500,
        color: th.text3,
        tracking: -0.04,
      });
      ctx.restore();
    }
  },
  cues() {
    const c = [];
    for (let i = 0; i < CMD.length; i++)
      if (CMD[i] !== " ") c.push({ t: START + TYPE_AT + i / CPS, type: "key", v: i, soft: true });
    c.push({ t: START + ENTER_AT, type: "enter" });
    c.push({ t: START + ENTER_AT, type: "whoosh", dur: 0.8 });
    c.push({ t: START + ENTER_AT + 0.12, type: "success" });
    return c;
  },
};
