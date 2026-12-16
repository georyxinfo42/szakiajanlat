import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SubmitButton } from "@/components/ui";
import { Mark } from "@/components/panels";
import { emailAvailable } from "@/lib/messaging";
import { LoginForm } from "./login-form";
import { demoLogin } from "../actions";
import { AuthTabs } from "../auth-tabs";

export const metadata: Metadata = { title: "Belépés" };

export default async function LoginPage({ searchParams }: PageProps<"/belepes">) {
  if (await getCurrentUser()) redirect("/app");
  const sp = await searchParams;
  return (
    <>
      <AuthTabs current="be" />
      <h1>Üdv újra!</h1>
      <p className="m">Lépj be a folytatáshoz.</p>
      <LoginForm />
      {emailAvailable() && (
        <p className="mt-3 text-center">
          <Link href="/elfelejtett-jelszo" className="lk">
            Elfelejtett jelszó
          </Link>
        </p>
      )}

      <section aria-labelledby="demo-h" id="demo" className={sp.demo ? "rounded-[18px] ring-[3px] ring-[#0b6b4b] ring-offset-4" : ""}>
        <h2 id="demo-h" className="or">
          Vagy nézd meg belépés nélkül
        </h2>
        {sp.demo === "nincs" && (
          <p role="alert" className="status-bad mb-3">
            A demó most nem elérhető.
          </p>
        )}
        <div className="dt">
          <form action={demoLogin}>
            <input type="hidden" name="account" value="burkolo" />
            <SubmitButton className="" pendingText="Belépés…">
              <Mark icon="grid" hue={165} />
              Burkoló demó
            </SubmitButton>
          </form>
          <form action={demoLogin}>
            <input type="hidden" name="account" value="autoszerelo" />
            <SubmitButton className="" pendingText="Belépés…">
              <Mark icon="car" hue={255} />
              Autószerelő demó
            </SubmitButton>
          </form>
        </div>
      </section>
    </>
  );
}
