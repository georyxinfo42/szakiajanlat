import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { db } from "@/lib/db";
import { BackLink } from "@/components/back-link";
import { tradeLabel } from "@/lib/trades";
import { vatLabel } from "@/lib/calc";
import { subscriptionState } from "@/lib/subscription";
import { LEGAL_PAGES } from "@/lib/legal";

export const metadata: Metadata = { title: "Beállítások" };

const rowCls = "hover-row flex items-center justify-between gap-3";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mx-1 mt-6 mb-2 text-[15px] font-semibold tracking-normal text-ink-500 [font-stretch:100%]">{title}</h2>
      <ul className="hover-list">{children}</ul>
    </section>
  );
}

function Row({ href, label, value }: { href: string; label: string; value?: ReactNode }) {
  return (
    <li>
      <Link href={href} className={rowCls}>
        <b className="font-semibold">{label}</b>
        {value != null && <span className="min-w-0 truncate text-right text-[15px] text-ink-500">{value}</span>}
      </Link>
    </li>
  );
}

const SUB_LABEL: Record<string, string> = {
  BETA: "Béta, 0 Ft",
  TRIAL: "Próbaidő",
  ACTIVE: "Aktív",
  EXPIRED: "Lejárt",
};

export default async function SettingsPage() {
  const user = await requireUser();
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;
  const sub = subscriptionState(user);
  return (
    <div>
      <BackLink href="/app" label="Kezdőlap" />
      <h1 className="page-title">Beállítások</h1>

      <Group title="Céged">
        <Row href="/app/profil/cegadatok" label="Név és cégadatok" value={user.companyName || user.name || "Nincs megadva"} />
        <Row href="/app/profil/cegadatok#logo" label="Logó" value={user.logoKey ? "Feltöltve" : "Nincs"} />
        <Row href="/app/profil/cegadatok#trade" label="Szakma" value={tradeLabel(user.trade)} />
        <Row href="/app/profil/cegadatok" label="ÁFA" value={vatLabel(user.vatMode, user.vatRate)} />
      </Group>

      <Group title="Munka">
        <Row href="/app/arlista" label="Árlista" />
        <Row href="/app/kalkulator" label="Árkalkulátor" />
        <Row href="/app/ugyfelek" label="Ügyfelek" />
        {showVehicles && <Row href="/app/jarmuvek" label="Járművek" />}
        <Row href="/app/ertesitesek" label="Értesítések" />
      </Group>

      <Group title="Fiók">
        <Row href="/app/elofizetes" label="Előfizetés" value={SUB_LABEL[sub.status] ?? ""} />
        <li className="flex min-h-[60px] items-center px-4 text-[15px] text-ink-500">Belépési e-mail: {user.email}</li>
        <li>
          <form action={logout}>
            <button type="submit" className={`${rowCls} w-full text-left font-semibold text-bad`}>
              Kijelentkezés
            </button>
          </form>
        </li>
      </Group>

      <Group title="Jogi tudnivalók">
        {LEGAL_PAGES.map((p) => (
          <Row key={p.href} href={p.href} label={p.label} />
        ))}
      </Group>
    </div>
  );
}
