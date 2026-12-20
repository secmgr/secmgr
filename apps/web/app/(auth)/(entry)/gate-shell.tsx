"use client";

import { CopyButton, Icon, toast, Wordmark } from "@secmgr/ui";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { type ArtState, GateArt } from "./gate-art";

type Gate = { setArt: (state: ArtState) => void };

const GateContext = createContext<Gate>({ setArt: () => {} });

export function useGate() {
  return useContext(GateContext);
}

const THEME_KEY = "secmgr-home-theme";

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const attr = document.documentElement.getAttribute("data-theme");
    setDark(attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);

  function flip() {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
    try {
      window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      className="gate__theme"
      onClick={flip}
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? "Switch to light" : "Switch to dark"}
    >
      <Icon name={dark ? "sun" : "moon"} size={16} />
    </button>
  );
}

export function GateShell({ host, children }: { host: string; children: ReactNode }) {
  const [art, setArt] = useState<ArtState>("idle");
  const value = useMemo<Gate>(() => ({ setArt }), []);
  const loginCommand = `secmgr login --host ${host}`;

  return (
    <GateContext.Provider value={value}>
      <div className="gate">
        <div className="gate__side">
          <header className="gate__bar">
            <a className="gate__brand" href="/" aria-label="secmgr, back to the homepage">
              <Wordmark size={20} />
            </a>
            <ThemeToggle />
          </header>
          <main className="gate__main">{children}</main>
          <footer className="gate__foot">
            <span className="gate__cmd">
              <span className="gate__cmd-label">From a terminal</span>
              <code>{loginCommand}</code>
              <CopyButton
                size="xs"
                value={loginCommand}
                label="Copy command"
                onCopied={() => toast({ title: "Copied login command" })}
              />
            </span>
            <span className="gate__legal">
              <a href="https://github.com/secmgr/secmgr/blob/main/LICENSE">MIT license</a>
              <a href="https://github.com/secmgr/secmgr/blob/main/SECURITY.md">Security</a>
            </span>
          </footer>
        </div>
        <GateArt state={art} />
      </div>
    </GateContext.Provider>
  );
}
