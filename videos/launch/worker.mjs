import { spawn } from "node:child_process";
import { Canvas, FPS, H, W } from "./lib/core.mjs";
import { makeEngine } from "./lib/engine.mjs";
import { CUTS, SCENES } from "./scenes/index.mjs";

const [from, to, file] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const render = makeEngine(SCENES, CUTS);
const canvas = new Canvas(W, H);
const ctx = canvas.getContext("2d");
const ff = spawn(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgba",
    "-s",
    `${W}x${H}`,
    "-r",
    String(FPS),
    "-i",
    "-",
    "-vf",
    "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "14",
    "-tune",
    "film",
    "-threads",
    "2",
    "-x264-params",
    "keyint=120:min-keyint=1",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-color_range",
    "tv",
    file,
  ],
  { stdio: ["pipe", "inherit", "inherit"] },
);
const write = (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once("drain", res)));
for (let f = from; f < to; f++) {
  render(ctx, f / FPS, f);
  await write(canvas.toBufferSync("raw"));
  if (process.send && (f - from) % 30 === 0) process.send({ done: f - from });
}
ff.stdin.end();
await new Promise((res) => ff.on("close", res));
process.send?.({ done: to - from, end: true });
