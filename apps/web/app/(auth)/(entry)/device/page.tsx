import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import { DeviceForm } from "./device-form";

export const metadata: Metadata = { title: "Sign in to the CLI" };

export default async function DevicePage({ searchParams }: PageProps<"/device">) {
  const { user_code } = await searchParams;
  const code = typeof user_code === "string" ? user_code : "";
  const session = await requireSession(code ? `/device?user_code=${encodeURIComponent(code)}` : "/device");
  return <DeviceForm initialCode={code} email={session.user.email} />;
}
