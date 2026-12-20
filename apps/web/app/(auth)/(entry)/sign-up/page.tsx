import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { githubEnabled } from "@/lib/auth";
import { emailInTerminal } from "@/lib/email";
import { safeNext } from "@/lib/next-path";
import { getSession } from "@/lib/session";
import { SignInForm } from "../sign-in/sign-in-form";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { error, next } = await searchParams;
  const destination = safeNext(next);
  if (await getSession()) redirect(destination);
  return (
    <SignInForm
      mode="sign-up"
      github={githubEnabled}
      emailInTerminal={emailInTerminal}
      error={typeof error === "string" ? error : null}
      next={destination}
    />
  );
}
