import "./auth.css";
import { Toaster } from "@secmgr/ui";
import type { ReactNode } from "react";
import { ThemeBoot } from "@/home/ThemeBoot.jsx";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ThemeBoot />
      {children}
      <Toaster />
    </>
  );
}
