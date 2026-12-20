import "./gate.css";
import type { ReactNode } from "react";
import { appUrl } from "@/lib/app-url";
import { GateShell } from "./gate-shell";

export default function EntryLayout({ children }: { children: ReactNode }) {
  return <GateShell host={appUrl()}>{children}</GateShell>;
}
