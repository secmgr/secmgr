import activity from "./activity.mjs";
import changes from "./changes.mjs";
import cli from "./cli.mjs";
import cmdk from "./cmdk.mjs";
import compare from "./compare.mjs";
import crypto from "./crypto.mjs";
import finale from "./finale.mjs";
import hook from "./hook.mjs";
import importEnv from "./import.mjs";
import intro from "./intro.mjs";
import production from "./production.mjs";
import workspace from "./workspace.mjs";

export const SCENES = [
  hook,
  intro,
  workspace,
  importEnv,
  compare,
  changes,
  production,
  activity,
  cmdk,
  cli,
  crypto,
  finale,
];

export const CUTS = [
  { at: 14, dur: 0.5, type: "whipUp" },
  { at: 22, dur: 0.36, type: "zoom" },
  { at: 26, dur: 0.5, type: "whipLeft" },
  { at: 30, dur: 0.36, type: "zoomOut" },
  { at: 34, dur: 0.4, type: "zoom", bg: "#09090a" },
  { at: 38, dur: 0.5, type: "whipUp" },
  { at: 42, dur: 0.4, type: "zoom" },
  { at: 44, dur: 0.4, type: "zoom" },
  { at: 48, dur: 0.4, type: "zoom", bg: "#09090a" },
  { at: 52, dur: 0.3, type: "zoom" },
];
