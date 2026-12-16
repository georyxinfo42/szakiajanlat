import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isTradeId } from "@/lib/trades";
import { RegisterForm } from "./register-form";
import { AuthTabs } from "../auth-tabs";

export const metadata: Metadata = { title: "Regisztráció" };

/** ?szakma=burkolo (from the landing page's trade tiles) chooses the trade in advance. */
export default async function RegisterPage({ searchParams }: PageProps<"/regisztracio">) {
  if (await getCurrentUser()) redirect("/app");
  const sp = await searchParams;
  const trade = typeof sp.szakma === "string" && isTradeId(sp.szakma) ? sp.szakma : "";
  return (
    <>
      <AuthTabs current="re" trade={trade} />
      <h1>Kezdjük el</h1>
      <p className="m">Ingyenes a béta végéig.</p>
      <RegisterForm trade={trade} />
    </>
  );
}
