import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Regisztráció" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="space-y-6">
      <h1 className="page-title">Regisztráció</h1>
      <RegisterForm />
      <p className="text-base text-ink-700">
        Van már fiókod?{" "}
        <Link href="/belepes" className="font-semibold text-ink-900 underline underline-offset-4">
          Belépés
        </Link>
      </p>
    </div>
  );
}
