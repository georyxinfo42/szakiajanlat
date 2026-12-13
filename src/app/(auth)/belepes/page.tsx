import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Belépés" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Belépés</h1>
      <LoginForm />
      <p className="text-center text-base text-ink-700">
        Még nincs fiókod?{" "}
        <Link href="/regisztracio" className="font-semibold text-brand-700 underline">
          Regisztrálj ingyen
        </Link>
      </p>
    </div>
  );
}
