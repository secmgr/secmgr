"use client";

import { Icon, Mark } from "@secmgr/ui";
import type { CSSProperties } from "react";

export type ArtState = "idle" | "typing" | "sending" | "sent" | "error";

const DOTS = "•";

const SECRETS = [
  { key: "DATABASE_URL", value: `postgres://${DOTS.repeat(5)}`, x: 21, y: 22 },
  { key: "STRIPE_SECRET_KEY", value: `sk_live_${DOTS.repeat(6)}`, x: 79, y: 25 },
  { key: "JWT_SIGNING_KEY", value: DOTS.repeat(12), x: 19, y: 89 },
  { key: "OPENAI_API_KEY", value: `sk-proj-${DOTS.repeat(4)}`, x: 81, y: 88 },
];

const ENVS = [
  { name: "development", tone: "blue", x: 50, y: 11, lock: false },
  { name: "staging", tone: "amber", x: 84, y: 66, lock: false },
  { name: "production", tone: "rose", x: 16, y: 66, lock: true },
];

const BEAMS = [
  "M 30 27 C 37 32 40 38 42 44",
  "M 71 30 C 64 34 60 39 58 44",
  "M 27 83 C 34 75 40 65 43 56",
  "M 73 82 C 66 75 60 66 57 56",
  "M 50 15 L 50 41",
  "M 77 66 C 71 63 65 60 61.5 56.5",
  "M 23 66 C 29 63 35 60 38.5 56.5",
];

const DUST = [
  [8, 14, 3.4, 0],
  [18, 52, 2.4, 1.2],
  [30, 8, 2.8, 2.6],
  [44, 30, 2, 0.6],
  [58, 6, 3, 3.2],
  [70, 38, 2.2, 1.8],
  [86, 12, 2.8, 0.4],
  [92, 46, 2.4, 2.2],
  [12, 78, 2.8, 2.9],
  [36, 70, 2, 0.9],
  [52, 62, 2.6, 3.6],
  [66, 88, 3, 1.5],
  [78, 72, 2.2, 2.4],
  [94, 84, 2.6, 0.2],
  [4, 40, 2, 3.1],
  [24, 94, 2.4, 1.1],
];

const CAPTIONS = [
  { title: "Every secret, sealed.", body: "AES-256-GCM under a key of its own for each project." },
  { title: "Drift shows itself.", body: "Development, staging and production side by side, before a deploy does." },
  { title: "Every change has an author.", body: "Reads, reveals and edits are recorded with who, which key and when." },
];

export function GateArt({ state }: { state: ArtState }) {
  return (
    <aside className="gart" data-theme="dark" data-state={state} aria-hidden="true">
      <div className="gart__field" />
      <div className="gart__grid" />
      <div className="gart__dust">
        {DUST.map(([x, y, size, delay]) => (
          <i
            key={`${x}-${y}`}
            style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }}
          />
        ))}
      </div>
      <div className="gart__center">
        <div className="gart__stage">
          <svg className="gart__beams" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <circle className="gart__orbit" cx="50" cy="50" r="38" />
            <circle className="gart__orbit gart__orbit--far" cx="50" cy="50" r="47" />
            {BEAMS.map((d) => (
              <path key={d} className="gart__beam" d={d} />
            ))}
          </svg>
          <div className="gart__glow" />
          <div className="gart__glow gart__glow--ok" />
          <span className="gart__ripple" />
          <Mark className="gart__mark" size={160} stroke={1.6} />
          <span className="gart__ok">
            <Icon name="check" size={20} strokeWidth={2.6} />
          </span>
          {SECRETS.map((chip, i) => (
            <div
              key={chip.key}
              className="gart__chip"
              style={{ left: `${chip.x}%`, top: `${chip.y}%`, "--i": i } as CSSProperties}
            >
              <div className="gart__chip-in">
                <span className="gart__chip-key">
                  <Icon name="key-round" size={12} />
                  {chip.key}
                </span>
                <span className="gart__chip-val">{chip.value}</span>
              </div>
            </div>
          ))}
          {ENVS.map((env, i) => (
            <div
              key={env.name}
              className="gart__env-wrap"
              style={{ left: `${env.x}%`, top: `${env.y}%`, "--i": i + 4 } as CSSProperties}
            >
              <div className="gart__env" style={{ "--_c": `var(--env-${env.tone})` } as CSSProperties}>
                <i />
                {env.name}
                {env.lock && <Icon name="lock" size={12} />}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="gart__caps">
        <div className="gart__lines">
          {CAPTIONS.map((c, i) => (
            <div key={c.title} className="gart__cap" style={{ "--i": i } as CSSProperties}>
              <p className="gart__cap-title">{c.title}</p>
              <p className="gart__cap-body">{c.body}</p>
            </div>
          ))}
        </div>
        <div className="gart__pips">
          {CAPTIONS.map((c, i) => (
            <i key={c.title} style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
      </div>
    </aside>
  );
}
