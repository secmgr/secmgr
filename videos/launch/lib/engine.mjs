import { Canvas, H, W } from "./core.mjs";
import { grain, layer, SCALE, TRANSITIONS } from "./fx.mjs";

const sprites = new Map();

export function sprite(key, w, h, draw, res = 2) {
  let c = sprites.get(key);
  if (c) return c;
  c = new Canvas(Math.ceil(w * res), Math.ceil(h * res));
  const ctx = c.getContext("2d");
  ctx.scale(res, res);
  draw(ctx);
  c.lw = w;
  c.lh = h;
  sprites.set(key, c);
  return c;
}

export function drawSprite(ctx, c, x = 0, y = 0, w = c.lw, h = c.lh) {
  ctx.drawImage(c, x, y, w, h);
}

export function makeEngine(scenes, transitions) {
  const list = [...scenes].sort((a, b) => a.start - b.start);
  function sceneAt(T) {
    let s = list[0];
    for (const sc of list) if (T >= sc.start) s = sc;
    return s;
  }
  function drawScene(ctx, sc, T) {
    ctx.save();
    sc.draw(ctx, T - sc.start, T);
    ctx.restore();
  }
  return function renderFrame(ctx, T, f) {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const tr = transitions.find((x) => T >= x.at - x.dur / 2 && T < x.at + x.dur / 2);
    if (tr) {
      const A = sceneAt(tr.at - 1e-6);
      const B = sceneAt(tr.at + 1e-6);
      const la = layer(0);
      const lb = layer(1);
      drawScene(la.ctx, A, T);
      drawScene(lb.ctx, B, T);
      const k = (T - (tr.at - tr.dur / 2)) / tr.dur;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = tr.bg ?? "#f9f9f8";
      ctx.fillRect(0, 0, W * SCALE, H * SCALE);
      ctx.restore();
      TRANSITIONS[tr.type](ctx, la.c, lb.c, k, tr);
    } else {
      drawScene(ctx, sceneAt(T), T);
    }
    grain(ctx, f, 0.04);
  };
}
