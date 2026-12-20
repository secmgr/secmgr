import { H, W } from "./core.mjs";

const D2R = Math.PI / 180;

export function ident() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function mul(a, b) {
  const o = new Array(16);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

export function T(x = 0, y = 0, z = 0) {
  const m = ident();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function S(x = 1, y = x, z = 1) {
  const m = ident();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

export function RX(deg) {
  const a = deg * D2R;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}

export function RY(deg) {
  const a = deg * D2R;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
}

export function RZ(deg) {
  const a = deg * D2R;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function chain(...ms) {
  return ms.reduce((acc, m) => mul(acc, m), ident());
}

export function apply(m, x, y, z = 0) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

export function project([x, y, z], persp = 1800, ox = W / 2, oy = H / 2) {
  const k = persp / (persp - z);
  return [ox + (x - ox) * k, oy + (y - oy) * k, z];
}

export function placeMatrix({ x = W / 2, y = H / 2, z = 0, rx = 0, ry = 0, rz = 0, s = 1, parent }) {
  const local = chain(T(x, y, z), RZ(rz), RY(ry), RX(rx), S(s, s, s));
  return parent ? mul(parent, local) : local;
}

export function quadOf(m, w, h, { ax = 0.5, ay = 0.5, persp = 1800, ox, oy } = {}) {
  const x0 = -w * ax;
  const y0 = -h * ay;
  const pts = [
    [x0, y0],
    [x0 + w, y0],
    [x0 + w, y0 + h],
    [x0, y0 + h],
  ].map(([px, py]) => project(apply(m, px, py, 0), persp, ox, oy));
  const zc = apply(m, x0 + w / 2, y0 + h / 2, 0)[2];
  return { pts, z: zc };
}

export function plane(ctx, m, w, h, fn, opts = {}) {
  const { pts } = quadOf(m, w, h, opts);
  const flat = pts.flat();
  const proj = ctx.createProjection(flat, [0, 0, w, h]);
  const base = ctx.getTransform();
  ctx.save();
  ctx.setTransform(base.multiply(proj));
  fn(ctx);
  ctx.restore();
  return pts;
}

export function facing(pts) {
  const [a, b, , d] = pts;
  return (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
}
