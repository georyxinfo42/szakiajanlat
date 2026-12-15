import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { emailAvailable } from "@/lib/messaging";
import { turnstileSiteKey } from "@/lib/turnstile";
import { ResetRequestForm } from "./reset-request-form";

export const metadata: Metadata = { title: "Elfelejtett jelszó" };

export default function ForgotPasswordPage() {
  // without an e-mail provider in production we cannot send the link, so the page does not exist
  if (!emailAvailable()) redirect("/belepes");
  return (
    <div className="space-y-6">
      <h1 className="page-title">Elfelejtett jelszó</h1>
      <ResetRequestForm turnstileSiteKey={turnstileSiteKey()} />
      <p>
        <Link href="/belepes" className="font-semibold underline underline-offset-4">
          Vissza a belépéshez
        </Link>
      </p>
    </div>
  );
}
