import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SubmitButton } from "@/components/ui";
import { emailAvailable } from "@/lib/messaging";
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
      <h1 className="text-3xl">Belépés</h1>
      <LoginForm />
      {emailAvailable() && (
        <p>
          <Link href="/elfelejtett-jelszo" className="font-semibold underline underline-offset-4">
            Elfelejtett jelszó
          </Link>
        </p>
      )}
      <p className="text-base text-ink-700">
        Még nincs fiókod?{" "}
        <Link href="/regisztracio" className="font-semibold text-ink-900 underline underline-offset-4">
          Regisztráció
        </Link>
      </p>

      <section
        className={`space-y-3 border-t pt-5 ${sp.demo ? "border-t-[3px] border-ink-900" : "border-line"}`}
        aria-labelledby="demo-h"
        id="demo"
      >
        <h2 id="demo-h" className="text-xl">
          Demó, kitalált adatokkal
        </h2>
        {sp.demo === "nincs" && (
          <p role="alert" className="status-bad">
            A demó most nem elérhető.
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
      </section>
    </div>
  );
}
