import { clamp, DARK, E, ENV, LIGHT, lerp, MONO, mix, Path2D, p, rgba, SANS, setFont } from "./core.mjs";
import { box, clipSq, icon, mark, measure, mono, text } from "./draw.mjs";

export function theme(dark) {
  return dark ? { ...DARK, env: ENV.dark, dark: true } : { ...LIGHT, env: ENV.light, dark: false };
}

export function envDot(ctx, x, y, color, r = 4) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function envBadge(ctx, x, y, name, th, { size = 13, lock = false, pill = true, alpha = 1, label } = {}) {
  const e = th.env[name] ?? th.env.gray;
  const s = label ?? name;
  const tw = measure(ctx, s, size, 500);
  const h = size * 1.7;
  const padX = size * 0.62;
  const dot = size * 0.3;
  const lockW = lock ? size * 1.15 : 0;
  const w = padX + dot * 2 + size * 0.42 + tw + lockW + padX;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (pill) box(ctx, x, y - h / 2, w, h, size * 0.42, { fill: e.soft });
  envDot(ctx, x + padX + dot, y, e.c, dot);
  text(ctx, s, x + padX + dot * 2 + size * 0.42, y + size * 0.36, { size, weight: 500, color: e.text });
  if (lock) icon(ctx, "lock", x + w - padX - size * 0.98, y - size * 0.5, size, e.text, { stroke: 2 });
  ctx.restore();
  return w;
}

export function envLabel(ctx, x, y, name, th, { size = 14, count, lock = false, active = false, weight = 500 } = {}) {
  const e = th.env[name] ?? th.env.gray;
  envDot(ctx, x + size * 0.3, y - size * 0.32, e.c, size * 0.28);
  const tx = x + size * 1.05;
  const w1 = text(ctx, name, tx, y, { size, weight, color: active ? th.text : th.text2 });
  let cx = tx + w1;
  if (lock) {
    icon(ctx, "lock", cx + size * 0.35, y - size * 0.86, size * 0.92, th.text3, { stroke: 2 });
    cx += size * 1.3;
  }
  if (count != null)
    cx += size * 0.4 + text(ctx, String(count), cx + size * 0.4, y, { size, weight: 400, color: th.text3 });
  return cx - x;
}

const TONES = {
  edited: (th) => ({ fg: th.warning, bg: th.surface, border: th.dark ? "#5a4416" : "#e8d6b4" }),
  new: (th) => ({ fg: th.success, bg: th.surface, border: th.dark ? "#1d5134" : "#bfdfcb" }),
  deleted: (th) => ({ fg: th.danger, bg: th.surface, border: th.dark ? "#5a2320" : "#f0c4c4" }),
  changed: (th) => ({ fg: th.warning, bg: th.warningSoft }),
  added: (th) => ({ fg: th.success, bg: th.successSoft }),
  danger: (th) => ({ fg: th.danger, bg: th.dangerSoft }),
  rotation: (th) => ({ fg: th.warning, bg: th.warningSoft }),
  neutral: (th) => ({ fg: th.text2, bg: th.surface, border: th.borderStrong }),
  soft: (th) => ({ fg: th.text2, bg: th.fill }),
};

export function tag(ctx, x, y, label, th, { tone = "neutral", size = 12.5, iconName, alpha = 1, scale = 1 } = {}) {
  const t = TONES[tone](th);
  const tw = measure(ctx, label, size, 500);
  const h = size * 1.75;
  const padX = size * 0.55;
  const iw = iconName ? size * 1.25 : 0;
  const w = padX * 2 + tw + iw;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (scale !== 1) {
    ctx.translate(x + w / 2, y);
    ctx.scale(scale, scale);
    ctx.translate(-(x + w / 2), -y);
  }
  box(ctx, x, y - h / 2, w, h, size * 0.42, { fill: t.bg, stroke: t.border });
  if (iconName) icon(ctx, iconName, x + padX - size * 0.05, y - size * 0.52, size * 1.04, t.fg, { stroke: 2 });
  text(ctx, label, x + padX + iw, y + size * 0.36, { size, weight: 500, color: t.fg });
  ctx.restore();
  return w;
}

export function kbd(ctx, x, y, label, th, { size = 12, alpha = 1, press = 0, big = false } = {}) {
  const fam = label.length === 1 && /[A-Z]/.test(label) ? SANS : SANS;
  const tw = measure(ctx, label, size, 500, fam);
  const h = size * 1.6;
  const w = Math.max(h, tw + size * 0.9);
  ctx.save();
  ctx.globalAlpha *= alpha;
  const dy = press * size * 0.12;
  if (big) {
    box(ctx, x, y - h / 2 + size * 0.14, w, h, size * 0.32, {
      fill: th.dark ? "#000" : th.borderStrong,
      shadow: [[0, size * 0.3, size * 0.7, -size * 0.1, th.dark ? 0.5 : 0.16]],
      shadowRGB: th.shadow,
    });
  }
  box(ctx, x, y - h / 2 + dy, w, h, size * 0.32, { fill: th.surface, stroke: th.borderStrong });
  text(ctx, label, x + w / 2, y + size * 0.36 + dy, {
    size,
    weight: 500,
    color: th.text2,
    align: "center",
    family: fam,
  });
  ctx.restore();
  return w;
}

export function button(
  ctx,
  x,
  y,
  label,
  th,
  {
    variant = "secondary",
    iconName,
    size = 14,
    h = 36,
    press = 0,
    alpha = 1,
    kbdKeys,
    disabled = false,
    glow = 0,
  } = {},
) {
  const tw = measure(ctx, label, size, 500);
  const iw = iconName ? size * 1.5 : 0;
  const kw = kbdKeys ? kbdKeys.length * size * 1.45 + size * 0.5 : 0;
  const padX = size * 1.05;
  const w = padX * 2 + tw + iw + kw;
  let fill = th.surface;
  let fg = th.text;
  let stroke = th.borderStrong;
  if (variant === "primary") {
    fill = th.primary;
    fg = th.onPrimary;
    stroke = undefined;
  } else if (variant === "danger") {
    fill = th.dark ? "#ff6b61" : th.danger;
    fg = th.dark ? "#1a0605" : "#fff";
    stroke = undefined;
  } else if (variant === "ghost") {
    fill = null;
    stroke = undefined;
    fg = th.text2;
  }
  if (disabled) {
    fill = th.fill;
    fg = th.textOff;
    stroke = undefined;
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  const sc = 1 - press * 0.04;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(sc, sc);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha *= glow;
    box(ctx, x - 4, y - 4, w + 8, h + 8, 12, {
      fill: null,
      stroke: rgba(variant === "danger" ? "#e0424b" : th.text, 0.25),
      strokeWidth: 3,
    });
    ctx.restore();
  }
  box(ctx, x, y, w, h, 8, { fill, stroke, shadow: variant === "secondary" ? "xs" : undefined });
  let cx = x + padX;
  if (iconName) {
    icon(ctx, iconName, cx - size * 0.1, y + h / 2 - size * 0.57, size * 1.14, fg);
    cx += iw;
  }
  text(ctx, label, cx, y + h / 2 + size * 0.36, { size, weight: 500, color: fg });
  if (kbdKeys) {
    let kx = cx + tw + size * 0.6;
    for (const k of kbdKeys) {
      const kh = size * 1.3;
      box(ctx, kx, y + h / 2 - kh / 2, kh, kh, 4, {
        fill: null,
        stroke: rgba(fg === th.onPrimary ? th.onPrimary : th.text, 0.35),
      });
      text(ctx, k, kx + kh / 2, y + h / 2 + size * 0.3, { size: size * 0.82, weight: 500, color: fg, align: "center" });
      kx += kh + size * 0.18;
    }
  }
  ctx.restore();
  return w;
}

const AVATAR = {
  PR: "preview",
  JW: "staging",
  MC: "teal",
  LM: "development",
  AT: "green",
};

export function avatar(ctx, x, y, initials, th, size = 22) {
  const e = th.env[AVATAR[initials] ?? "gray"];
  ctx.fillStyle = e.soft;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, initials, x + size / 2, y + size / 2 + size * 0.16, {
    size: size * 0.42,
    weight: 600,
    color: e.text,
    align: "center",
  });
}

export function checkbox(ctx, x, y, checked, th, size = 16) {
  if (checked) {
    box(ctx, x, y, size, size, 4, { fill: th.primary });
    ctx.save();
    ctx.strokeStyle = th.onPrimary;
    ctx.lineWidth = size * 0.14;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x + size * 0.27, y + size * 0.52);
    ctx.lineTo(x + size * 0.43, y + size * 0.68);
    ctx.lineTo(x + size * 0.74, y + size * 0.34);
    ctx.stroke();
    ctx.restore();
  } else {
    box(ctx, x, y, size, size, 4, { fill: th.surface, stroke: th.borderHover, strokeWidth: 1.25 });
  }
}

export function dots(ctx, x, y, n, color, size = 13, gap) {
  const g = gap ?? size * 0.62;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(x + i * g + size * 0.2, y - size * 0.32, size * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  return n * g;
}

export function avatarMeta(ctx, x, y, initials, who, when, th, size = 13) {
  avatar(ctx, x, y - size * 1.2, initials, th, size * 1.65);
  const tx = x + size * 2.2;
  const w = text(ctx, `${who} · ${when}`, tx, y, { size, weight: 400, color: th.text3 });
  return tx + w - x;
}

export function secretRow(ctx, x, y, w, row, th, opts = {}) {
  const h = opts.h ?? 46;
  const size = opts.size ?? 14;
  const cy = y + h / 2 + size * 0.36;
  const {
    key,
    value,
    masked = true,
    reveal = 0,
    who,
    when,
    initials,
    status,
    mark: bar,
    deleted = false,
    selected = false,
    highlight = 0,
    checkbox: cb = true,
    revealText,
  } = row;
  if (highlight > 0) {
    ctx.save();
    ctx.globalAlpha *= highlight;
    box(ctx, x + 4, y + 3, w - 8, h - 6, 8, { fill: th.fill });
    ctx.restore();
  }
  if (bar) {
    const bc = { edited: th.warning, new: th.success, deleted: th.danger }[bar] ?? bar;
    ctx.fillStyle = bc;
    ctx.beginPath();
    ctx.roundRect(x - 1, y + 9, 3, h - 18, 1.5);
    ctx.fill();
  }
  let cx = x + 22;
  if (cb) {
    checkbox(ctx, cx, y + h / 2 - 8, selected, th, 16);
    cx += 36;
  }
  const kw = mono(ctx, key, cx, cy, size, deleted ? th.textOff : th.text, { weight: 450 });
  if (deleted) {
    ctx.fillStyle = th.danger;
    ctx.fillRect(cx, cy - size * 0.32, kw, 1.5);
  }
  if (status) {
    tag(ctx, cx + kw + 10, y + h / 2, status.label, th, {
      tone: status.tone,
      iconName: status.icon,
      size: size * 0.9,
      alpha: status.alpha ?? 1,
      scale: status.scale ?? 1,
    });
  }
  const vx = x + (opts.valueX ?? w * 0.42);
  if (masked && reveal <= 0) dots(ctx, vx, cy, 12, deleted ? th.textOff : th.text2, size);
  else if (reveal > 0 && revealText) mono(ctx, revealText, vx, cy, size, th.text, { weight: 450 });
  else mono(ctx, value ?? "", vx, cy, size, deleted ? th.textOff : th.text, { weight: 450 });
  if (who && opts.showMeta !== false)
    avatarMeta(ctx, x + (opts.metaX ?? w * 0.72), cy, initials, who, when, th, size * 0.93);
  if (opts.divider !== false) {
    ctx.fillStyle = th.border;
    ctx.fillRect(x + 20, y + h - 1, w - 40, 1);
  }
  return h;
}

export function panelFrame(ctx, x, y, w, h, th, { r = 14, shadow = "lg", fill } = {}) {
  box(ctx, x, y, w, h, r, { fill: fill ?? th.surface, stroke: th.border, shadow, dark: th.dark, shadowRGB: th.shadow });
}

export function sidebar(ctx, x, y, w, h, th, { activeEnv = "staging", size = 14 } = {}) {
  ctx.fillStyle = th.bgSubtle;
  ctx.fillRect(x, y, w, h);
  const tile = 24;
  box(ctx, x + 18, y + 18, tile, tile, 7, { fill: th.primary });
  mark(ctx, x + 18 + tile / 2, y + 18 + tile / 2, tile * 0.75, th.onPrimary);
  text(ctx, "Lumen Labs", x + 52, y + 35, { size: size + 1, weight: 500, color: th.text });
  icon(ctx, "chevrons-up-down", x + w - 82, y + 22, 16, th.text3);
  icon(ctx, "search", x + w - 56, y + 22, 16, th.text2);
  icon(ctx, "square-pen", x + w - 30, y + 22, 16, th.text2);
  const nav = [
    ["search", "Search"],
    ["folder-git-2", "Projects"],
    ["history", "Activity"],
    ["activity", "Health"],
    ["key-round", "Tokens"],
    ["settings", "Settings"],
  ];
  let ny = y + 74;
  for (const [ic, label] of nav) {
    icon(ctx, ic, x + 20, ny - 13, 17, th.text2);
    text(ctx, label, x + 48, ny, { size, weight: 450, color: th.text });
    if (label === "Health") {
      box(ctx, x + w - 42, ny - 15, 22, 20, 6, { fill: th.warningSoft });
      text(ctx, "3", x + w - 31, ny, { size: 12, weight: 600, color: th.warning, align: "center" });
    }
    ny += 34;
  }
  ny += 18;
  text(ctx, "PROJECTS", x + 20, ny, { size: 11.5, weight: 500, color: th.text3, tracking: 0.06 });
  ny += 32;
  icon(ctx, "folder-git-2", x + 20, ny - 13, 17, th.text2);
  text(ctx, "lumen-api", x + 48, ny, { size, weight: 450, color: th.text });
  ny += 12;
  const envs = [
    ["development", 24],
    ["staging", 24],
    ["production", 23, true],
    ["preview", 18],
  ];
  for (const [name, n, lock] of envs) {
    ny += 34;
    if (name === activeEnv) box(ctx, x + 12, ny - 22, w - 24, 32, 8, { fill: th.fillActive });
    envDot(ctx, x + 52, ny - 5, th.env[name].c, 4);
    text(ctx, name, x + 66, ny, { size, weight: name === activeEnv ? 500 : 450, color: th.text });
    if (lock) icon(ctx, "lock", x + w - 64, ny - 12, 14, th.text3);
    text(ctx, String(n), x + w - 24, ny, { size: 13, weight: 400, color: th.text3, align: "right" });
  }
  ny += 34;
  icon(ctx, "folder-git-2", x + 20, ny - 13, 17, th.text2);
  text(ctx, "lumen-web", x + 48, ny, { size, weight: 450, color: th.text });
  ny += 34;
  icon(ctx, "folder-git-2", x + 20, ny - 13, 17, th.text2);
  text(ctx, "billing-worker", x + 48, ny, { size, weight: 450, color: th.text });
  avatar(ctx, x + 18, y + h - 50, "MC", th, 30);
  text(ctx, "Maya Chen", x + 58, y + h - 36, { size: 13.5, weight: 500, color: th.text });
  text(ctx, "maya@lumen.dev", x + 58, y + h - 18, { size: 12.5, weight: 400, color: th.text3 });
}

export const STAGING_ROWS = [
  {
    key: "API_BASE_URL",
    value: "https://staging-api.lumen.dev",
    masked: false,
    who: "Jonas",
    when: "Sep 24",
    initials: "JW",
  },
  { key: "AWS_ACCESS_KEY_ID", who: "Maya", when: "Sep 12", initials: "MC" },
  { key: "AWS_REGION", value: "eu-west-1", masked: false, who: "Maya", when: "Sep 12", initials: "MC" },
  { key: "DATABASE_URL", who: "Priya", when: "4 min ago", initials: "PR" },
  {
    key: "JWT_SIGNING_KEY",
    who: "Jonas",
    when: "Feb 28",
    initials: "JW",
    status: { label: "Rotation due", tone: "rotation", icon: "history" },
  },
  { key: "LOG_LEVEL", value: "debug", masked: false, who: "Priya", when: "1 min ago", initials: "PR" },
  { key: "REDIS_URL", who: "Leo", when: "yesterday", initials: "LM" },
  { key: "SENTRY_DSN", who: "Jonas", when: "Sep 9", initials: "JW" },
  { key: "STRIPE_SECRET_KEY", who: "Priya", when: "4 min ago", initials: "PR", revealText: "sk_test_51Nq8xLumenK2fa9" },
  { key: "STRIPE_WEBHOOK_SECRET", who: "Leo", when: "Sep 27", initials: "LM" },
];

export function appShell(ctx, x, y, w, h, th, s = {}) {
  const sideW = s.sideW ?? 250;
  const env = s.env ?? "staging";
  panelFrame(ctx, x, y, w, h, th, { r: 16, shadow: s.shadow ?? "xl", fill: th.bgSubtle });
  ctx.save();
  clipSq(ctx, x, y, w, h, 16);
  sidebar(ctx, x, y, sideW, h, th, { activeEnv: env });
  const px = x + sideW;
  const pw = w - sideW - 10;
  const py = y + 10;
  const ph = h - 20;
  box(ctx, px, py, pw, ph, 12, { fill: th.surface, stroke: th.border });
  ctx.save();
  clipSq(ctx, px, py, pw, ph, 12);
  icon(ctx, "panel-left", px + 22, py + 21, 17, th.text2);
  ctx.fillStyle = th.border;
  ctx.fillRect(px + 54, py + 20, 1, 20);
  const tile = 20;
  box(ctx, px + 70, py + 20, tile, tile, 6, { fill: th.primary });
  mark(ctx, px + 70 + tile / 2, py + 20 + tile / 2, tile * 0.75, th.onPrimary);
  let bx = px + 98;
  bx += text(ctx, "Lumen Labs", bx, py + 35, { size: 14, weight: 450, color: th.text }) + 14;
  bx += text(ctx, "/", bx, py + 35, { size: 14, weight: 300, color: th.textOff }) + 14;
  bx += mono(ctx, "lumen-api", bx, py + 35, 13.5, th.text, { weight: 450 }) + 14;
  bx += text(ctx, "/", bx, py + 35, { size: 14, weight: 300, color: th.textOff }) + 14;
  envDot(ctx, bx + 4, py + 30, th.env[env].c, 4);
  mono(ctx, env, bx + 14, py + 35, 13.5, th.text, { weight: 450 });
  icon(ctx, "git-compare-arrows", px + pw - 136, py + 21, 16, th.text2);
  text(ctx, "Compare", px + pw - 114, py + 35, { size: 14, weight: 450, color: th.text2 });
  icon(ctx, "ellipsis", px + pw - 40, py + 21, 17, th.text2);
  ctx.fillStyle = th.border;
  ctx.fillRect(px, py + 60, pw, 1);
  const cx = px + 44;
  const tw = text(ctx, "Secrets", cx, py + 122, { size: 30, weight: 600, color: th.text, tracking: -0.02 });
  envBadge(ctx, cx + tw + 14, py + 112, env, th, { size: 14 });
  text(ctx, `24 secrets in lumen-api/${env}. Updated 4 min ago by Priya Raman.`, cx, py + 152, {
    size: 14,
    weight: 400,
    color: th.text2,
  });
  const b2 = measure(ctx, "Add secret", 14, 500) + 14 * 2.1 + 21;
  button(ctx, px + pw - 44 - b2, py + 96, "Add secret", th, { variant: "primary", iconName: "plus" });
  const b1 = measure(ctx, "Import .env", 14, 500) + 14 * 2.1 + 21;
  button(ctx, px + pw - 44 - b2 - 10 - b1, py + 96, "Import .env", th, { iconName: "upload" });
  const tabs = ["development", "staging", "production", "preview"];
  const counts = [24, 24, 23, 18];
  let tx = cx;
  const tabY = py + 200;
  const tabPos = [];
  for (let i = 0; i < tabs.length; i++) {
    const wv = envLabel(ctx, tx, tabY, tabs[i], th, { size: 14.5, count: counts[i], active: tabs[i] === env });
    tabPos.push([tx, wv]);
    tx += wv + 30;
  }
  const ai = s.tabFrom != null ? s.tabFrom : tabs.indexOf(env);
  const bi = tabs.indexOf(env);
  const k = s.tabK ?? 1;
  const ux = lerp(tabPos[ai][0], tabPos[bi][0], k);
  const uw = lerp(tabPos[ai][1], tabPos[bi][1], k);
  ctx.fillStyle = th.border;
  ctx.fillRect(px, tabY + 18, pw, 1);
  ctx.fillStyle = th.text;
  ctx.fillRect(ux - 8, tabY + 16, uw + 16, 2.5);
  const ty = tabY + 44;
  const tableX = cx;
  const tableW = pw - 88;
  box(ctx, tableX, ty, tableW, ph - (ty - py) + 40, 10, { fill: th.surface, stroke: th.border });
  ctx.fillStyle = th.fill;
  ctx.save();
  clipSq(ctx, tableX, ty, tableW, 40, 10);
  ctx.fillRect(tableX, ty, tableW, 40);
  ctx.restore();
  ctx.fillRect(tableX, ty + 30, tableW, 10);
  ctx.fillStyle = th.border;
  ctx.fillRect(tableX, ty + 40, tableW, 1);
  checkbox(ctx, tableX + 22, ty + 12, false, th, 16);
  text(ctx, "Key", tableX + 58, ty + 25, { size: 13.5, weight: 450, color: th.text2 });
  text(ctx, "24", tableX + 90, ty + 25, { size: 13.5, weight: 400, color: th.text3 });
  text(ctx, "Value", tableX + tableW * 0.42, ty + 25, { size: 13.5, weight: 450, color: th.text2 });
  text(ctx, "Updated", tableX + tableW * 0.72, ty + 25, { size: 13.5, weight: 450, color: th.text2 });
  let ry = ty + 41;
  const rows = s.rows ?? STAGING_ROWS;
  const rowPos = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const a = s.rowAlpha ? s.rowAlpha(i) : 1;
    if (a > 0.001) {
      ctx.save();
      ctx.globalAlpha *= a;
      const dy = s.rowDy ? s.rowDy(i) : 0;
      secretRow(ctx, tableX, ry + dy, tableW, s.rowState ? s.rowState(i, r) : r, th, { h: 46 });
      ctx.restore();
    }
    rowPos.push([tableX, ry, tableW, 46]);
    ry += 46;
  }
  ctx.restore();
  ctx.restore();
  return { rowPos, tabPos, panel: [px, py, pw, ph] };
}

export function cursor(ctx, x, y, { scale = 1, press = 0, alpha = 1, dark = false } = {}) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const sc = scale * (1 - press * 0.12);
  ctx.scale(sc, sc);
  const pth = new Path2DCursor();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = dark ? "#fff" : "#fff";
  ctx.fill(pth.outer);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#0b0b0c";
  ctx.fill(pth.inner);
  ctx.restore();
}

class Path2DCursor {
  constructor() {
    if (!Path2DCursor.o) {
      Path2DCursor.o = new Path2D("M0 0 L0 23.5 L5.6 18.2 L9.4 27 L13.6 25.2 L9.9 16.6 L17.4 16.4 Z");
      Path2DCursor.i = new Path2D("M1.8 4.3 L1.8 19.4 L5.9 15.6 L10.2 25 L11.6 24.4 L7.4 15 L13.2 14.8 Z");
    }
    this.outer = Path2DCursor.o;
    this.inner = Path2DCursor.i;
  }
}

export function ripple(ctx, x, y, t, color = "#1a1a19") {
  if (t < 0 || t > 0.6) return;
  const k = E.out(t / 0.6);
  ctx.save();
  ctx.strokeStyle = rgba(color, 0.35 * (1 - k));
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 6 + k * 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function toast(ctx, x, y, th, { title, body, iconName = "check", alpha = 1, w } = {}) {
  const size = 14;
  const tw = Math.max(measure(ctx, title, size, 500), body ? measure(ctx, body, 13, 400) : 0);
  const ww = w ?? tw + 80;
  const hh = body ? 66 : 48;
  ctx.save();
  ctx.globalAlpha *= alpha;
  box(ctx, x - ww / 2, y - hh / 2, ww, hh, 12, {
    fill: th.dark ? th.surfaceRaised : th.surface,
    stroke: th.border,
    shadow: "lg",
    dark: th.dark,
    shadowRGB: th.shadow,
  });
  const ic = { check: th.success, copy: th.text2 }[iconName] ?? th.success;
  const iy = body ? y - hh / 2 + 15 : y - 9;
  icon(ctx, iconName === "check" ? "circle-check" : iconName, x - ww / 2 + 18, iy, 18, ic);
  text(ctx, title, x - ww / 2 + 48, body ? y - 4 : y + 5, { size, weight: 500, color: th.text });
  if (body) text(ctx, body, x - ww / 2 + 48, y + 16, { size: 13, weight: 400, color: th.text2 });
  ctx.restore();
  return ww;
}

export function hexDigest(seed) {
  const h = "0123456789abcdef";
  let s = "";
  let v = seed * 9301 + 49297;
  for (let i = 0; i < 4; i++) {
    v = (v * 9301 + 49297) % 233280;
    s += h[Math.floor((v / 233280) * 16)];
  }
  return s;
}

export function neq(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.11;
  ctx.lineCap = "round";
  const w = size * 0.62;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.42);
  ctx.lineTo(x + w, y - size * 0.42);
  ctx.moveTo(x, y - size * 0.16);
  ctx.lineTo(x + w, y - size * 0.16);
  ctx.moveTo(x + w * 0.72, y - size * 0.7);
  ctx.lineTo(x + w * 0.28, y + size * 0.12);
  ctx.stroke();
  ctx.restore();
  return w;
}

export function checkMark(ctx, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.3);
  ctx.lineTo(x + size * 0.22, y - size * 0.08);
  ctx.lineTo(x + size * 0.62, y - size * 0.55);
  ctx.stroke();
  ctx.restore();
  return size * 0.62;
}

export function dashedBox(ctx, x, y, w, h, r, color, dash = [4, 3], lw = 1.2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

export function spinner(ctx, x, y, r, t, color) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ph = (i / 8 - t * 1.2) % 1;
    const al = 0.2 + 0.8 * ((ph + 1) % 1);
    ctx.save();
    ctx.strokeStyle = rgba(color, al);
    ctx.lineWidth = r * 0.22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
    ctx.restore();
  }
}

export { clamp, MONO, mix, p, SANS, setFont };
