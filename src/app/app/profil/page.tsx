import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { db } from "@/lib/db";
import { GroupHeading, Icon, LinkRow, PageHeader } from "@/components/panels";
import { vatLabel } from "@/lib/calc";
import { subscriptionState } from "@/lib/subscription";
import { LEGAL_PAGES } from "@/lib/legal";

export const metadata: Metadata = { title: "Továbbiak" };

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <GroupHeading>{title}</GroupHeading>
      <section className="card">{children}</section>
    </>
  );
}

const SUB_LABEL: Record<string, string> = {
  BETA: "Béta, 0 Ft",
  TRIAL: "Próbaidő",
  ACTIVE: "Aktív",
  EXPIRED: "Lejárt",
};

/** Everything that is not a quote, a customer or a price: one list. */
export default async function MorePage() {
  const user = await requireUser();
  const [vehicleCount, calc, unread] = await Promise.all([
    db.vehicle.count({ where: { userId: user.id } }),
    db.calculator.findFirst({ where: { userId: user.id, enabled: true }, select: { id: true } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;
  const sub = subscriptionState(user);
  return (
    <>
      <PageHeader title="Továbbiak" />

      <Group title="Ügyfélszerzés">
        <LinkRow href="/app/kalkulator" label="Árkalkulátor" value={calc ? "Bekapcsolva" : "Kikapcsolva"} />
        <LinkRow href="/app/erdeklodok" label="Érdeklődők" />
      </Group>

      {showVehicles && (
        <Group title="Munka">
          <LinkRow href="/app/jarmuvek" label="Járművek" value={vehicleCount ? `${vehicleCount} jármű` : undefined} />
        </Group>
      )}

      <Group title="Céged">
        <LinkRow href="/app/profil/cegadatok" label="Cégadatok" value={user.companyName || user.name || "Nincs megadva"} />
        <LinkRow href="/app/profil/cegadatok#logo" label="Logó" value={user.logoKey ? "Feltöltve" : "Nincs"} />
        <LinkRow href="/app/profil/cegadatok#afa" label="ÁFA" value={vatLabel(user.vatMode, user.vatRate)} />
      </Group>

      <Group title="Fiók">
        <LinkRow href="/app/ertesitesek" label="Értesítések" value={unread ? `${unread} új` : undefined} />
        <LinkRow href="/app/osszesito" label="Havi összesítő" />
        <LinkRow href="/app/elofizetes" label="Előfizetés" value={SUB_LABEL[sub.status] ?? ""} />
        <form action={logout}>
          <button type="submit" className="ln">
            <span className="g">
              <b className="bad">Kijelentkezés</b>
              <small>{user.email}</small>
            </span>
            <Icon name="ch" className="ch" />
          </button>
        </form>
      </Group>

      <Group title="Jogi tudnivalók">
        {LEGAL_PAGES.map((p) => (
          <LinkRow key={p.href} href={p.href} label={p.label} />
        ))}
      </Group>
    </>
  );
}
