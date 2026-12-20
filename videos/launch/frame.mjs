import fs from "node:fs";
import path from "node:path";
import { Canvas, FPS, H, OUT, W } from "./lib/core.mjs";
import { makeEngine } from "./lib/engine.mjs";
import { CUTS, SCENES } from "./scenes/index.mjs";

const render = makeEngine(SCENES, CUTS);
const args = process.argv.slice(2);
const dir = path.join(OUT, "frames");
fs.mkdirSync(dir, { recursive: true });
const canvas = new Canvas(W, H);
const ctx = canvas.getContext("2d");

if (args[0] === "sheet") {
  const [a, b, n = 12, cols = 4] = args.slice(1).map(Number);
  const tw = W / 4;
  const thh = H / 4;
  const rows = Math.ceil(n / cols);
  const sheet = new Canvas(tw * cols, thh * rows);
  const sc = sheet.getContext("2d");
  sc.fillStyle = "#000";
  sc.fillRect(0, 0, sheet.width, sheet.height);
  for (let i = 0; i < n; i++) {
    const T = a + ((b - a) * i) / Math.max(1, n - 1);
    render(ctx, T, Math.round(T * FPS));
    sc.drawImage(canvas, (i % cols) * tw, Math.floor(i / cols) * thh, tw, thh);
    sc.fillStyle = "rgba(0,0,0,0.6)";
    sc.fillRect((i % cols) * tw, Math.floor(i / cols) * thh, 64, 22);
    sc.fillStyle = "#fff";
    sc.font = "500 14px Geist";
    sc.fillText(T.toFixed(2), (i % cols) * tw + 6, Math.floor(i / cols) * thh + 16);
  }
  const f = path.join(dir, `sheet_${a}_${b}.png`);
  await sheet.toFile(f);
} else {
  for (const s of args) {
    const T = Number(s);
    const t0 = performance.now();
    render(ctx, T, Math.round(T * FPS));
    const _ms = (performance.now() - t0).toFixed(0);
    const f = path.join(dir, `f_${T.toFixed(2)}.png`);
    await canvas.toFile(f);
  }
}
