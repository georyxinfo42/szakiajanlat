import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SubmitButton } from "@/components/ui";
import { LoginForm } from "./login-form";
import { demoLogin } from "../actions";

export const metadata: Metadata = { title: "Belépés" };

export default async function LoginPage({
  searchParams,
}: PageProps<"/belepes">) {
  if (await getCurrentUser()) redirect("/app");
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Belépés</h1>
      <LoginForm />
      <p className="text-center text-base text-ink-700">
        Még nincs fiókod?{" "}
        <Link
          href="/regisztracio"
          className="font-semibold text-brand-700 underline"
        >
          Regisztrálj ingyen
        </Link>
      </p>

      <section
        className={`card space-y-3 ${sp.demo ? "border-brand-500 bg-brand-50/50" : ""}`}
        aria-labelledby="demo-h"
        id="demo"
      >
        <h2 id="demo-h" className="text-lg font-semibold">
          Csak körülnéznél? Próbáld ki a demót
        </h2>
        {sp.demo === "nincs" && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-red-700"
          >
            A demó fiókok nincsenek betöltve. Futtasd:{" "}
            <code>npm run db:seed</code>
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <form action={demoLogin}>
            <input type="hidden" name="account" value="burkolo" />
            <SubmitButton
              className="btn-secondary w-full"
              pendingText="Belépés…"
            >
              Burkoló demó
            </SubmitButton>
          </form>
          <form action={demoLogin}>
            <input type="hidden" name="account" value="autoszerelo" />
            <SubmitButton
              className="btn-secondary w-full"
              pendingText="Belépés…"
            >
              Autószerelő demó
            </SubmitButton>
          </form>
        </div>
        <p className="text-sm text-ink-500">
          Kitalált szereplők és adatok. A demóban bármit kipróbálhatsz.
        </p>
      </section>
    </div>
  );
}
