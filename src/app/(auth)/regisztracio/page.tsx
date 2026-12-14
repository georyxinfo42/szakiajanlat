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
      <div>
        <h1 className="text-2xl font-bold">Ingyenes regisztráció</h1>
        <p className="mt-1 text-base text-ink-700">
          A béta alatt ingyenes, bankkártya nélkül.
        </p>
      </div>
      <RegisterForm />
      <p className="text-center text-base text-ink-700">
        Van már fiókod?{" "}
        <Link
          href="/belepes"
          className="font-semibold text-brand-700 underline"
        >
          Lépj be
        </Link>
      </p>
    </div>
  );
}
