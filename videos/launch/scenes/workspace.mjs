import { BEAT, clamp, E, H, lerp, p, SANS, setFont, sp, W } from "../lib/core.mjs";
import { box, charPositions, icon, measure, mono, scrambleText, text } from "../lib/draw.mjs";
import { drawSprite, sprite } from "../lib/engine.mjs";
import { aura, paper } from "../lib/fx.mjs";
import { chain, quadOf, RX, RY, RZ, S, T } from "../lib/three.mjs";
import { appShell, cursor, envBadge, envLabel, kbd, ripple, theme, toast } from "../lib/ui.mjs";

const th = theme(false);
const START = 14;
const CW = 460;
const CH = 270;
const PROJECTS = [
  [
    "docs-site",
    "lumen-labs/docs",
    [
      ["development", 4],
      ["production", 4, true],
    ],
    "ok",
    "Maya created the project",
    "Sep 12",
  ],
  [
    "mobile-app",
    "lumen-labs/mobile",
    [
      ["development", 9],
      ["staging", 9],
      ["production", 8, true],
    ],
    "ok",
    "ci-deploy read 9 secrets",
    "2h ago",
  ],
  [
    "search-indexer",
    "lumen-labs/search",
    [
      ["development", 7],
      ["production", 7, true],
    ],
    "ok",
    "Aiko rotated ALGOLIA_ADMIN_KEY",
    "Sep 20",
  ],
  [
    "lumen-web",
    "lumen-labs/lumen-web",
    [
      ["development", 16],
      ["preview", 14],
      ["production", 16, true],
    ],
    "ok",
    "Leo added NEXT_PUBLIC_API_URL",
    "18:32",
  ],
  [
    "lumen-api",
    "lumen-labs/lumen-api",
    [
      ["development", 24],
      ["staging", 24],
      ["production", 23, true],
      ["preview", 18],
    ],
    "warn",
    "Priya changed 3 secrets",
    "4 min ago",
  ],
  [
    "billing-worker",
    "lumen-labs/billing-worker",
    [
      ["development", 11],
      ["staging", 11],
      ["production", 11, true],
    ],
    "warn",
    "Jonas rotated STRIPE_WEBHOOK_SECRET",
    "Sep 26",
  ],
  [
    "auth-service",
    "lumen-labs/auth",
    [
      ["development", 12],
      ["staging", 12],
      ["production", 12, true],
    ],
    "ok",
    "Maya protected production",
    "3h ago",
  ],
  [
    "data-pipeline",
    "lumen-labs/pipeline",
    [
      ["development", 19],
      ["production", 18, true],
    ],
    "ok",
    "ci-nightly read 18 secrets",
    "1h ago",
  ],
  [
    "marketing-site",
    "lumen-labs/www",
    [
      ["development", 6],
      ["preview", 6],
      ["production", 6, true],
    ],
    "ok",
    "Leo created preview",
    "Sep 29",
  ],
];
const HERO = 4;
const SHELL_W = 1280;
const SHELL_H = 760;
const SHELL_S = 1.3;
const ENVS = ["development", "staging", "production", "preview"];

function projectCard(i) {
  const [name, repo, envs, health, last, when] = PROJECTS[i];
  return sprite(`proj:${i}`, CW + 60, CH + 60, (c) => {
    box(c, 30, 30, CW, CH, 14, { fill: th.surface, stroke: th.border, shadow: "md" });
    const x = 30 + 26;
    text(c, name, x, 30 + 46, { size: 19, weight: 600, color: th.text });
    icon(c, "ellipsis", 30 + CW - 44, 30 + 30, 18, th.text3);
    if (i === HERO) icon(c, "star", 30 + CW - 76, 30 + 30, 17, th.text, { filled: true });
    icon(c, "folder-git-2", x, 30 + 64, 16, th.text3);
    mono(c, repo, x + 24, 30 + 78, 14, th.text3);
    let ex = x;
    let ey = 30 + 116;
    for (const [env, n, lock] of envs) {
      const wv = measure(c, env, 15, 500) + 16 + (lock ? 22 : 0) + measure(c, String(n), 15, 400) + 8;
      if (ex + wv > 30 + CW - 26) {
        ex = x;
        ey += 30;
      }
      envLabel(c, ex, ey, env, th, { size: 15, count: n, lock, active: true });
      ex += wv + 18;
    }
    c.fillStyle = th.border;
    c.fillRect(x, 30 + 192, CW - 52, 1);
    if (health === "warn") {
      icon(c, "triangle-alert", x, 30 + 207, 17, th.warning);
      text(c, i === HERO ? "3 issues" : "2 issues", x + 26, 30 + 221, { size: 15, weight: 500, color: th.warning });
    } else {
      icon(c, "circle-check", x, 30 + 207, 17, th.success);
      text(c, "Healthy", x + 26, 30 + 221, { size: 15, weight: 500, color: th.success });
    }
    text(c, `${last} · ${when}`, x, 30 + 248, { size: 14, weight: 400, color: th.text3 });
  });
}

function planeMatrix(t) {
  const drift = t * 26;
  return chain(T(W / 2 + 40 - drift * 0.6, H / 2 + 30 - drift * 0.35, -120), RX(52), RZ(-32), S(1, 1, 1));
}

function cardLocal(i) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return [(col - 1) * (CW + 34), (row - 1) * (CH + 34)];
}

function heroQuad(t) {
  const m = planeMatrix(t);
  const [lx, ly] = cardLocal(HERO);
  const mm = chain(m, T(lx, ly, 0));
  return quadOf(mm, CW, CH).pts;
}

function mapPt(ctx, q, w, h, x, y) {
  const proj = ctx.createProjection(q.flat(), [0, 0, w, h]);
  const r = proj.transformPoint({ x, y, z: 0, w: 1 });
  return [r.x / r.w, r.y / r.w];
}

function shellQuad(t) {
  const settle = p(t, 3.5, 2.5, E.inOutSoft);
  const rx = lerp(9, 3, settle);
  const ry = lerp(-11, -3, settle);
  const push = p(t, 4.6, 3.4, E.inOutSoft);
  const s = SHELL_S * 0.78 * lerp(1, 1.28, push);
  const cx = W / 2 + lerp(0, -40, push);
  const cy = H / 2 + 6 + lerp(0, -175, push);
  const m = chain(T(cx, cy, 0), RY(ry), RX(rx), S(s, s, 1));
  return quadOf(m, SHELL_W, SHELL_H, { persp: 2200 }).pts;
}

function _bilerp(q, u, v) {
  const top = [lerp(q[0][0], q[1][0], u), lerp(q[0][1], q[1][1], u)];
  const bot = [lerp(q[3][0], q[2][0], u), lerp(q[3][1], q[2][1], u)];
  return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)];
}

function drawInQuad(ctx, q, w, h, fn) {
  const flat = q.flat();
  const proj = ctx.createProjection(flat, [0, 0, w, h]);
  ctx.save();
  ctx.setTransform(ctx.getTransform().multiply(proj));
  fn(ctx);
  ctx.restore();
}

function headline(ctx, t) {
  const exit = p(t, 2.45, 0.45, E.inSoft);
  if (exit >= 1) return;
  const lines = [
    { s: "Every project.", at: 0.1, y: H / 2 - 40 },
    { s: "Every environment.", at: 1.0, y: H / 2 + 62 },
  ];
  ctx.save();
  ctx.globalAlpha = 1 - exit;
  if (exit > 0.01) ctx.filter = `blur(${(exit * 18).toFixed(1)}px)`;
  const g = ctx.createRadialGradient(W / 2, H / 2 + 30, 0, W / 2, H / 2 + 30, 640);
  g.addColorStop(0, "rgba(249,249,248,0.97)");
  g.addColorStop(0.55, "rgba(249,249,248,0.8)");
  g.addColorStop(1, "rgba(249,249,248,0)");
  ctx.save();
  ctx.translate(W / 2, H / 2 + 30);
  ctx.scale(1.25, 0.62);
  ctx.translate(-W / 2, -(H / 2 + 30));
  ctx.globalAlpha *= p(t, 0, 0.5);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  for (const ln of lines) {
    setFont(ctx, 92, 500, SANS, -0.04);
    const xs = charPositions(ctx, ln.s);
    const x0 = W / 2 - xs[ln.s.length] / 2;
    for (let i = 0; i < ln.s.length; i++) {
      if (ln.s[i] === " ") continue;
      const k = p(t, ln.at + i * 0.02, 0.6, E.out);
      ctx.save();
      ctx.globalAlpha *= clamp(k * 1.6);
      const b = (1 - k) * 14;
      if (b > 0.3) ctx.filter = `blur(${b.toFixed(1)}px)`;
      ctx.fillStyle = th.text;
      ctx.fillText(ln.s[i], x0 + xs[i], ln.y + (1 - k) * 36);
      ctx.restore();
    }
  }
  ctx.restore();
}

function badgeRow(ctx, t, tabTargets) {
  const size = 28;
  const widths = ENVS.map((e) => measure(ctx, e, size, 500) + size * 0.62 * 2 + size * 0.6 + size * 0.42);
  const gap = 18;
  const total = widths.reduce((a, b) => a + b, 0) + gap * 3;
  let x = W / 2 - total / 2;
  const fly = p(t, 2.55, 0.95, E.inOut);
  for (let i = 0; i < ENVS.length; i++) {
    const at = 1.5 + i * (BEAT / 2);
    const k = sp(t, at, { k: 260, c: 18 });
    if (t < at - 0.02) {
      x += widths[i] + gap;
      continue;
    }
    const sx = x;
    const sy = H / 2 + 168;
    const target = tabTargets?.[i];
    const fx = target ? lerp(sx + widths[i] / 2, target[0], fly) - widths[i] / 2 : sx;
    const fy = target ? lerp(sy, target[1], fly) : sy;
    const fs = target ? lerp(1, target[2], fly) : 1;
    ctx.save();
    ctx.globalAlpha = clamp(k * 2) * (1 - p(t, 3.3, 0.2));
    ctx.translate(fx + widths[i] / 2, fy);
    const sc = lerp(0.4, 1, k) * fs;
    ctx.scale(sc, sc);
    ctx.translate(-widths[i] / 2, 0);
    envBadge(ctx, 0, 0, ENVS[i], th, { size });
    ctx.restore();
    x += widths[i] + gap;
  }
}

export default {
  id: "workspace",
  start: START,
  draw(ctx, t) {
    paper(ctx, th.bg);
    aura(ctx, t + 14, { alpha: 0.45, spread: 1.1 });
    const dive = p(t, 2.5, 1.0, E.inOut);
    const m = planeMatrix(t);
    const zoomIn = p(t, 2.5, 1.0, E.in);
    if (dive < 1) {
      const order = PROJECTS.map((_, i) => i).filter((i) => i !== HERO);
      for (const i of order) {
        const [lx, ly] = cardLocal(i);
        const c = projectCard(i);
        const enter = sp(t, -0.2 + i * 0.05, { k: 120, c: 18 });
        const mm = chain(m, T(lx, ly, lerp(-300, 0, enter) - zoomIn * 200));
        const q = quadOf(mm, c.lw, c.lh).pts;
        ctx.save();
        ctx.globalAlpha = clamp(enter * 1.5) * (1 - dive);
        if (dive > 0.02) ctx.filter = `blur(${(dive * 16).toFixed(1)}px)`;
        drawInQuad(ctx, q, c.lw, c.lh, (g) => drawSprite(g, c));
        ctx.restore();
      }
    }
    const hq = heroQuad(t);
    const hc = projectCard(HERO);
    const sq2 = shellQuad(t);
    const q = hq.map((pt, i) => [lerp(pt[0], sq2[i][0], dive), lerp(pt[1], sq2[i][1], dive)]);
    const shellAlpha = p(t, 2.75, 0.45, E.inOut);
    if (shellAlpha < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - shellAlpha;
      drawInQuad(ctx, q, CW, CH, (g) => drawSprite(g, hc, -30, -30));
      ctx.restore();
    }
    let tabTargets = null;
    const tabFromK = p(t, 3.75, 0.5, E.inOut);
    const revealK = p(t, 5.5, 0.5, E.linear);
    const copyAt = 6.25;
    const rowState = (_i, r) => {
      const st = { ...r };
      if (r.key === "STRIPE_SECRET_KEY") {
        st.highlight = p(t, 5.05, 0.25) * (1 - p(t, 7.6, 0.3));
        if (t >= 5.5) {
          st.reveal = 1;
          st.revealText = scrambleText(r.revealText, revealK, 3, "abcdef0123456789_kstNqLx");
        }
        if (t >= copyAt)
          st.status = {
            label: "Copied",
            tone: "added",
            icon: "check",
            alpha: p(t, copyAt, 0.2),
            scale: lerp(0.7, 1, sp(t, copyAt, { k: 300, c: 18 })),
          };
      }
      return st;
    };
    if (shellAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = shellAlpha;
      let geo;
      drawInQuad(ctx, q, SHELL_W, SHELL_H, (g) => {
        geo = appShell(g, 0, 0, SHELL_W, SHELL_H, th, {
          env: "staging",
          tabFrom: t < 3.75 ? 0 : 0,
          tabK: tabFromK,
          rowAlpha: (i) => clamp(p(t, 3.55 + i * 0.06, 0.5) * 1.5),
          rowDy: (i) => (1 - p(t, 3.55 + i * 0.06, 0.6, E.out)) * 18,
          rowState,
        });
      });
      ctx.restore();
      if (geo) {
        const tabScale = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / SHELL_W;
        tabTargets = geo.tabPos.map(([tx, tw]) => {
          const pt = mapPt(ctx, q, SHELL_W, SHELL_H, tx + tw / 2, 205);
          return [pt[0], pt[1], (14.5 / 28) * tabScale];
        });
        const row = geo.rowPos[8];
        const _rowPt = mapPt(ctx, q, SHELL_W, SHELL_H, row[0] + 330, row[1] + 23);
        const valPt = mapPt(ctx, q, SHELL_W, SHELL_H, row[0] + row[2] * 0.42 + 90, row[1] + 30);
        const enter = p(t, 4.45, 0.75, E.outSoft);
        const start = [W + 80, H + 60];
        const cpos = [lerp(start[0], valPt[0], enter), lerp(start[1], valPt[1], enter)];
        const press1 = clamp(1 - Math.abs(t - 5.45) / 0.08);
        const press2 = clamp(1 - Math.abs(t - 6.2) / 0.08);
        cursor(ctx, cpos[0], cpos[1], {
          scale: 1.35,
          press: Math.max(press1, press2),
          alpha: p(t, 4.45, 0.2) * (1 - p(t, 7.5, 0.3)),
        });
        ripple(ctx, cpos[0], cpos[1], t - 5.45);
        ripple(ctx, cpos[0], cpos[1], t - 6.2);
        const keys = [
          ["R", 5.45, "Reveal"],
          ["C", 6.2, "Copy"],
        ];
        keys.forEach(([k, at, lab], _j) => {
          const a = sp(t, at - 0.12, { k: 260, c: 20 });
          const out = p(t, at + 0.62, 0.25, E.inSoft);
          if (t < at - 0.14 || out >= 1) return;
          ctx.save();
          ctx.globalAlpha = clamp(a * 2) * (1 - out);
          const kx = valPt[0] + 70;
          const ky = valPt[1] - 150 - out * 24;
          ctx.translate(kx, ky);
          const sc = lerp(0.6, 1, a);
          ctx.scale(sc, sc);
          const prs = clamp(1 - Math.abs(t - at) / 0.1);
          kbd(ctx, -50, 0, k, th, { size: 62, big: true, press: prs });
          const lw = measure(ctx, lab, 24, 500) + 36;
          box(ctx, 76, -22, lw, 44, 22, { fill: th.primary });
          text(ctx, lab, 76 + lw / 2, 8.5, { size: 24, weight: 500, color: th.onPrimary, align: "center" });
          ctx.restore();
        });
        const ta = sp(t, copyAt + 0.05, { k: 200, c: 22 });
        if (t > copyAt) {
          ctx.save();
          ctx.translate(W / 2, H - 120 + (1 - ta) * 80);
          const sc = 1.45;
          ctx.scale(sc, sc);
          toast(ctx, 0, 0, th, {
            title: "Copied STRIPE_SECRET_KEY",
            body: "Clipboard clears in 30s.",
            iconName: "check",
            alpha: clamp(ta * 2) * (1 - p(t, 7.7, 0.3)),
          });
          ctx.restore();
        }
      }
    }
    headline(ctx, t);
    badgeRow(ctx, t, tabTargets);
  },
  cues() {
    const c = [];
    c.push({ t: START + 0.1, type: "word" });
    c.push({ t: START + 1.0, type: "word" });
    for (let i = 0; i < 4; i++) c.push({ t: START + 1.5 + i * (BEAT / 2), type: "pop", pan: (i - 1.5) / 3, v: i });
    c.push({ t: START + 2.5, type: "whoosh", dur: 1.0 });
    c.push({ t: START + 3.75, type: "tick" });
    c.push({ t: START + 5.45, type: "keycap" });
    c.push({ t: START + 5.5, type: "scramble", dur: 0.5 });
    c.push({ t: START + 6.2, type: "keycap" });
    c.push({ t: START + 6.3, type: "toast" });
    return c;
  },
};
