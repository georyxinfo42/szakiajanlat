"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppLogo, Icon, type IconName } from "./panels";

const MORE = ["/app/profil", "/app/kalkulator", "/app/jarmuvek", "/app/elofizetes", "/app/ertesitesek", "/app/osszesito"];

/** The one menu: four places and the "Új ajánlat" button; bottom on phones, left on computers. */
export function BottomNav({ badge }: { badge?: ReactNode }) {
  const path = usePathname();
  const under = (p: string) => path === p || path.startsWith(`${p}/`);
  const tabs: { href: string; label: string; icon: IconName; active: boolean }[] = [
    { href: "/app", label: "Ajánlatok", icon: "doc", active: path === "/app" || under("/app/ajanlatok") || under("/app/erdeklodok") },
    { href: "/app/ugyfelek", label: "Ügyfelek", icon: "us", active: under("/app/ugyfelek") },
    { href: "/app/arlista", label: "Áraim", icon: "tag", active: under("/app/arlista") },
    { href: "/app/profil", label: "Továbbiak", icon: "mo", active: MORE.some(under) },
  ];
  return (
    <nav aria-label="Menü" className="mn">
      <Link href="/app" className="lo" aria-label="SzakiAjánlat, ajánlatok">
        <AppLogo badge={badge} />
      </Link>
      <Link href="/app/ajanlatok/uj" className="b p new">
        <Icon name="plus" />
        Új ajánlat
      </Link>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className="tb" aria-current={t.active ? "page" : undefined}>
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
