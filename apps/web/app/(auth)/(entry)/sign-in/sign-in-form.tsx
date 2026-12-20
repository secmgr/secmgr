"use client";

import { Button, Callout, Field, Input, toast } from "@secmgr/ui";
import type { Route } from "next";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useGate } from "../gate-shell";
import { GitHubMark } from "../github-mark";

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const LINK_ERRORS = new Set(["INVALID_TOKEN", "EXPIRED_TOKEN", "invalid_token", "expired_token"]);
const COOLDOWN = 30;

type Mode = "sign-in" | "sign-up";

const COPY = {
  "sign-in": {
    title: "Welcome back",
    lede: "Sign in to your secmgr workspace.",
    swap: "New to secmgr?",
    swapLink: "Create an account",
    swapHref: "/sign-up",
  },
  "sign-up": {
    title: "Create your account",
    lede: "Start with a workspace, a project and your first .env.",
    swap: "Already have an account?",
    swapLink: "Sign in",
    swapHref: "/sign-in",
  },
} as const;

function describe(error: string) {
  if (LINK_ERRORS.has(error)) return "That sign in link expired or was already used. Ask for a new one.";
  if (error === "access_denied") return "GitHub sign in was cancelled.";
  if (error === "two_factor") return "The two factor step timed out. Sign in again.";
  return "Sign in did not finish. Try again.";
}

function validate(value: string) {
  const t = value.trim();
  if (!t) return "Enter the email you use at work.";
  if (!t.includes("@")) return `${t} is missing an @.`;
  if (!EMAIL.test(t)) return `${t} is not a complete email address. Check the part after the @.`;
  return null;
}

type Props = { mode: Mode; github: boolean; emailInTerminal: boolean; error: string | null; next: string };

function Letter() {
  return (
    <span className="gate__mail" aria-hidden="true">
      <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true" focusable="false">
        <rect className="gate__mail-card" x="16" y="10" width="40" height="34" rx="5" />
        <path className="gate__mail-lines" d="M24 20h24M24 28h16" />
        <rect className="gate__mail-body" x="8" y="26" width="56" height="36" rx="7" />
        <path className="gate__mail-flap" d="M10 32l26 18 26-18" />
        <circle className="gate__mail-badge" cx="58" cy="54" r="11" />
        <path className="gate__mail-check" d="M52.5 54l4 4 7-8" />
      </svg>
    </span>
  );
}

export function SignInForm({ mode, github, emailInTerminal, error, next }: Props) {
  const copy = COPY[mode];
  const { setArt } = useGate();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [problem, setProblem] = useState(error ? describe(error) : null);
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const query = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;
  const swapHref = `${copy.swapHref}${query}` as Route;

  const art = sent
    ? "sent"
    : sending || leaving
      ? "sending"
      : problem || fieldError
        ? "error"
        : email.length > 0
          ? "typing"
          : "idle";

  useEffect(() => {
    setArt(art);
  }, [art, setArt]);

  useEffect(() => () => setArt("idle"), [setArt]);

  useEffect(() => {
    if (sent) headingRef.current?.focus();
  }, [sent]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendLink(address: string) {
    const result = await authClient.signIn.magicLink({
      email: address,
      callbackURL: next,
      errorCallbackURL: "/sign-in",
    });
    if (result.error) {
      setProblem(
        result.error.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : "The sign in link could not be sent. Try again.",
      );
      return false;
    }
    return true;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problemText = validate(email);
    setFieldError(problemText);
    if (problemText) {
      inputRef.current?.focus();
      return;
    }
    const address = email.trim().toLowerCase();
    setSending(true);
    setProblem(null);
    const ok = await sendLink(address);
    setSending(false);
    if (ok) {
      setSent(address);
      setCooldown(COOLDOWN);
    }
  }

  async function resend() {
    if (!sent || cooldown > 0) return;
    setProblem(null);
    if (await sendLink(sent)) {
      setCooldown(COOLDOWN);
      toast({ tone: "success", title: `Sent a new link to ${sent}`, description: "The earlier link no longer works." });
    }
  }

  async function continueWithGitHub() {
    setLeaving(true);
    setProblem(null);
    const result = await authClient.signIn.social({
      provider: "github",
      callbackURL: next,
      errorCallbackURL: "/sign-in",
    });
    if (result.error) {
      setLeaving(false);
      setProblem("GitHub sign in could not start. Try again.");
    }
  }

  if (sent) {
    return (
      <div className="gate__card" aria-live="polite">
        <Letter />
        <div className="gate__head">
          <h1 className="gate__title" tabIndex={-1} ref={headingRef}>
            Check your inbox
          </h1>
          <p className="gate__lede">
            We sent a sign in link to <code className="gate__email">{sent}</code>. It works once and expires in 5
            minutes.
          </p>
        </div>
        {emailInTerminal && (
          <Callout tone="neutral" icon="terminal">
            Email is not set up on this server, so the link is printed in the terminal running <code>pnpm dev</code>.
          </Callout>
        )}
        {problem && (
          <Callout tone="danger" icon="circle-alert">
            {problem}
          </Callout>
        )}
        <div className="gate__stack">
          <Button variant="secondary" size="lg" fullWidth disabled={cooldown > 0} onClick={resend}>
            {cooldown > 0 ? `Send it again in ${cooldown}s` : "Send the link again"}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            fullWidth
            onClick={() => {
              setSent(null);
              setProblem(null);
              setCooldown(0);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
          >
            Use a different email
          </Button>
        </div>
        <p className="gate__alt">No email after a minute? Check your spam folder.</p>
      </div>
    );
  }

  return (
    <div className="gate__card">
      <div className="gate__head">
        <h1 className="gate__title">{copy.title}</h1>
        <p className="gate__lede">{copy.lede}</p>
      </div>
      {problem && (
        <Callout tone="danger" icon="circle-alert">
          {problem}
        </Callout>
      )}
      {github && (
        <>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            loading={leaving}
            disabled={sending}
            onClick={continueWithGitHub}
          >
            <GitHubMark />
            Continue with GitHub
          </Button>
          <div className="gate__or" aria-hidden="true">
            <span>or</span>
          </div>
        </>
      )}
      <form className="gate__form" onSubmit={submit} noValidate>
        <Field label="Work email" error={fieldError} hint="No password. We email you a one-time link.">
          <Input
            ref={inputRef}
            size="lg"
            type="email"
            icon="mail"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onValueChange={(v: string) => {
              setEmail(v);
              if (fieldError) setFieldError(null);
            }}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={sending}
          disabled={leaving}
          iconRight="arrow-right"
        >
          {sending ? "Sending link" : "Continue with email"}
        </Button>
      </form>
      <p className="gate__alt">
        {copy.swap}{" "}
        <Link className="gate__link" href={swapHref}>
          {copy.swapLink}
        </Link>
      </p>
    </div>
  );
}
