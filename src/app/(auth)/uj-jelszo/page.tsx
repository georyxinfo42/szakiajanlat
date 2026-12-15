import type { Metadata } from "next";
import Link from "next/link";
import { resetTokenValid } from "@/lib/password-reset";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "Új jelszó", referrer: "no-referrer", robots: { index: false, follow: false } };

export default async function NewPasswordPage({ searchParams }: PageProps<"/uj-jelszo">) {
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const valid = await resetTokenValid(token);
  return (
    <div className="space-y-6">
      <h1 className="page-title">Új jelszó</h1>
      {valid ? (
        <NewPasswordForm token={token} />
      ) : (
        <div className="space-y-3">
          <p className="status-bad">Ez a link már nem érvényes.</p>
          <Link href="/elfelejtett-jelszo" className="btn-primary w-full">
            Új link kérése
          </Link>
        </div>
      )}
    </div>
  );
}
