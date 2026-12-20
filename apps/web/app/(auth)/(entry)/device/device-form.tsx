"use client";

import { Button, Field, Input } from "@secmgr/ui";
import { type FormEvent, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useGate } from "../gate-shell";

type Step = "enter" | "confirm" | "approved" | "denied";

// The CLI shows codes as ABCD-EFGH; the server stores them without the dash.
const normalize = (code: string) => code.replace(/[\s-]+/g, "").toUpperCase();
const pretty = (code: string) => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

export function DeviceForm({ initialCode, email }: { initialCode: string; email: string }) {
  const [step, setStep] = useState<Step>("enter");
  const [code, setCode] = useState(initialCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setArt } = useGate();

  const art = busy ? "sending" : error ? "error" : code.length > 0 ? "typing" : "idle";

  useEffect(() => {
    setArt(art);
  }, [art, setArt]);

  useEffect(() => () => setArt("idle"), [setArt]);

  async function check(event?: FormEvent) {
    event?.preventDefault();
    const clean = normalize(code);
    if (clean.length < 8) {
      setError("Enter the 8 character code your terminal shows.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await authClient.device({ query: { user_code: clean } });
    setBusy(false);
    if (result.error || result.data?.status !== "pending") {
      setError(
        /expired/i.test(result.error?.error_description ?? "")
          ? "This code expired. Run secmgr login again for a new one."
          : result.data && result.data.status !== "pending"
            ? "This code was already used. Run secmgr login again for a new one."
            : "That code did not match. Check your terminal and try again.",
      );
      return;
    }
    setCode(clean);
    setStep("confirm");
  }

  // Check a code that arrived in the link right away, so the user only has to confirm.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once for the code in the URL
  useEffect(() => {
    if (initialCode) void check();
  }, []);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const result = approve
      ? await authClient.device.approve({ userCode: code })
      : await authClient.device.deny({ userCode: code });
    setBusy(false);
    if (result.error) {
      setError("This code is no longer valid. Run secmgr login again for a new one.");
      setStep("enter");
      return;
    }
    setStep(approve ? "approved" : "denied");
  }

  if (step === "approved" || step === "denied") {
    return (
      <div className="gate__card">
        <div className="gate__head">
          <h1 className="gate__title">{step === "approved" ? "CLI signed in" : "Sign in denied"}</h1>
          <p className="gate__lede">
            {step === "approved"
              ? "Go back to your terminal. You can close this tab."
              : "The CLI was not signed in. If you did not run secmgr login, you can ignore this."}
          </p>
        </div>
      </div>
    );
  }

  if (step === "confirm") {
    return (
      <div className="gate__card">
        <div className="gate__head">
          <h1 className="gate__title">Sign in to the CLI?</h1>
          <p className="gate__lede">
            The secmgr CLI is asking to sign in as <code className="gate__email">{email}</code>. Only approve if the
            code below matches your terminal.
          </p>
        </div>
        <div className="gate__stack">
          <code className="gate__email">{pretty(code)}</code>
          <Button variant="primary" size="lg" fullWidth loading={busy} onClick={() => decide(true)}>
            Approve
          </Button>
          <Button variant="secondary" size="lg" fullWidth disabled={busy} onClick={() => decide(false)}>
            Deny
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="gate__card">
      <div className="gate__head">
        <h1 className="gate__title">Sign in to the CLI</h1>
        <p className="gate__lede">Enter the code shown in your terminal after running secmgr login.</p>
      </div>
      <form className="gate__form" onSubmit={check} noValidate>
        <Field label="Code" error={error}>
          <Input
            size="lg"
            mono
            autoFocus
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="ABCD-EFGH"
            value={code}
            onValueChange={(v: string) => {
              setCode(v);
              if (error) setError(null);
            }}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>
          Continue
        </Button>
      </form>
    </div>
  );
}
