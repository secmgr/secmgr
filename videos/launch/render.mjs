import { execFileSync, fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DURATION, FPS, OUT } from "./lib/core.mjs";

const mux = process.argv[2] === "mux";
const args = process.argv.slice(mux ? 3 : 2);
const from = Math.round(Number(args[0] ?? 0) * FPS);
const to = Math.round(Number(args[1] ?? DURATION) * FPS);
const jobs = Number(process.env.JOBS ?? Math.max(2, Math.min(8, os.cpus().length - 2)));
const segDir = path.join(OUT, "segments");
if (!mux) {
  fs.rmSync(segDir, { recursive: true, force: true });
  fs.mkdirSync(segDir, { recursive: true });
}
const total = to - from;
const per = Math.ceil(total / jobs);
const t0 = performance.now();
const progress = new Array(jobs).fill(0);
const files = [];
if (!mux)
  await Promise.all(
    Array.from({ length: jobs }, (_, j) => {
      const a = from + j * per;
      const b = Math.min(to, a + per);
      if (a >= b) return Promise.resolve();
      const file = path.join(segDir, `seg_${String(j).padStart(2, "0")}.mp4`);
      files[j] = file;
      return new Promise((res, rej) => {
        const w = fork(path.join(import.meta.dirname, "worker.mjs"), [String(a), String(b), file]);
        w.on("message", (m) => {
          progress[j] = m.done;
          const done = progress.reduce((x, y) => x + y, 0);
          process.stdout.write(`\r${done}/${total} frames  ${((performance.now() - t0) / 1000).toFixed(0)}s   `);
        });
        w.on("exit", (code) => (code === 0 ? res() : rej(new Error(`worker ${j} exited ${code}`))));
      });
    }),
  );
const list = path.join(segDir, "list.txt");
if (!mux) {
  fs.writeFileSync(
    list,
    files
      .filter(Boolean)
      .map((f) => `file '${f}'`)
      .join("\n"),
  );
}
const music = path.join(OUT, "music.wav");
const final = path.join(OUT, args.length ? `preview_${args[0]}_${args[1]}.mp4` : "secmgr-launch.mp4");
const ss = (from / FPS).toFixed(3);
const dur = (total / FPS).toFixed(3);
execFileSync(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    ...(fs.existsSync(music) ? ["-ss", ss, "-t", dur, "-i", music] : []),
    "-map",
    "0:v",
    ...(fs.existsSync(music) ? ["-map", "1:a", "-c:a", "aac", "-b:a", "320k", "-ar", "48000"] : []),
    "-c:v",
    "copy",
    "-movflags",
    "+faststart",
    "-shortest",
    final,
  ],
  { stdio: "inherit" },
);
